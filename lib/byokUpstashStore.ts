import { randomUUID } from "node:crypto";
import { BYOK_POLICY, byokSessionState } from "./byokPolicy";
import type { ByokEncryptedSessionRecord } from "./byokSessionCrypto";
import type {
  ByokEncryptedSessionStore, ByokGenerationReservation,
} from "./byokStoreContract";

/**
 * R4B-1: encrypted BYOK session store over the Upstash Redis REST API.
 *
 * Not connected to a Next.js route. No environment reads, credential intake,
 * cookies, Gemini SDK or provider dispatch. The caller must later supply a
 * trusted server-only endpoint and token using a secret manager.
 *
 * Lua EVAL is used for atomic read/expire/quota/concurrency operations across
 * serverless instances. DO NOT replace this with non-atomic REST pipelines.
 */
export interface ByokUpstashConfiguration {
  readonly restUrl: string;
  readonly restToken: string;
  /** Tests inject a fake, networkless command transport. */
  readonly request?: typeof fetch;
}

const KEY_PREFIX = "dot:byok:v1:";
const HASH = /^[a-f0-9]{64}$/;
const MAX_RESPONSE_CHARS = 32_768;
const MAX_LEASE_MS = 60_000;
export const BYOK_GENERATION_LEASE_MS = 45_000;

function assertHash(hash:string):void {
  if(typeof hash!=="string" || !HASH.test(hash))
    throw new RangeError("BYOK invalid session verifier");
}
function keyFor(hash:string):string {
  assertHash(hash);
  return KEY_PREFIX+hash;
}
function validInteger(value:number,min:number,max:number):boolean {
  return Number.isSafeInteger(value) && value>=min && value<=max;
}
function safeRecord(record:ByokEncryptedSessionRecord):void {
  if(record===null || typeof record!=="object" || Array.isArray(record) ||
    Object.keys(record).sort().join(",")!==
      "createdAtMs,credential,generationsUsed,lastUsedAtMs,model,provider,sessionHash,version" ||
    record.version!==1 ||
    record.provider!=="gemini" || record.model!=="gemini-3.5-flash-lite" ||
    !validInteger(record.createdAtMs,0,Number.MAX_SAFE_INTEGER) ||
    record.lastUsedAtMs!==record.createdAtMs ||
    record.generationsUsed!==0 || !record.credential ||
    typeof record.credential!=="object" ||
    Object.keys(record.credential).sort().join(",")!==
      "ciphertext,iv,tag,version" ||
    record.credential.version!==1 ||
    !/^[A-Za-z0-9_-]{16}$/.test(record.credential.iv) ||
    !/^[A-Za-z0-9_-]{22}$/.test(record.credential.tag) ||
    !/^[A-Za-z0-9_-]{20,400}$/.test(record.credential.ciphertext)) {
    throw new RangeError("BYOK invalid encrypted storage record");
  }
  assertHash(record.sessionHash);
}

/** Atomic read: server deletes records that expired by idle or absolute time. */
export const BYOK_REDIS_READ_SCRIPT = `
local raw=redis.call("GET",KEYS[1])
if not raw then return nil end
local ok,rec=pcall(cjson.decode,raw)
if not ok or type(rec)~="table" then
  redis.call("DEL",KEYS[1])
  return nil
end
local now=tonumber(ARGV[1])
local ttl=redis.call("PTTL",KEYS[1])
if ttl<=0 or ttl>tonumber(ARGV[2]) then
  redis.call("DEL",KEYS[1])
  return nil
end
if not rec.createdAtMs or not rec.lastUsedAtMs or
   rec.createdAtMs>now or rec.lastUsedAtMs>now or
   now-rec.createdAtMs>=tonumber(ARGV[2]) or
   now-rec.lastUsedAtMs>=tonumber(ARGV[3]) then
  redis.call("DEL",KEYS[1])
  return nil
end
return raw
`;

/**
 * Claim one generation atomically.
 * A failed provider request still costs one session allowance.
 * All leases keep the same absolute storage TTL. A crash will eventually
 * free the lease after its short deadline without resetting usage.
 */
export const BYOK_REDIS_RESERVE_SCRIPT = `
local raw=redis.call("GET",KEYS[1])
if not raw then return "missing" end
local ok,rec=pcall(cjson.decode,raw)
if not ok or type(rec)~="table" then
  redis.call("DEL",KEYS[1])
  return "missing"
end
local now=tonumber(ARGV[1])
local absolute=tonumber(ARGV[2])
local idle=tonumber(ARGV[3])
local quota=tonumber(ARGV[4])
local leaseMs=tonumber(ARGV[5])
local leaseId=ARGV[6]
if not rec.createdAtMs or not rec.lastUsedAtMs or
   rec.createdAtMs>now or rec.lastUsedAtMs>now or
   now-rec.createdAtMs>=absolute or
   now-rec.lastUsedAtMs>=idle then
  redis.call("DEL",KEYS[1])
  return "expired"
end
local ttl=redis.call("PTTL",KEYS[1])
if ttl<=0 or ttl>absolute then
  redis.call("DEL",KEYS[1])
  return "expired"
end
if rec.lease and rec.lease.untilMs and rec.lease.untilMs>now then
  return "busy"
end
if type(rec.generationsUsed)~="number" or
   rec.generationsUsed<0 or rec.generationsUsed>=quota then
  return "exhausted"
end
rec.generationsUsed=rec.generationsUsed+1
rec.lastUsedAtMs=now
rec.lease={id=leaseId,untilMs=now+leaseMs}
local remain=math.min(idle,absolute-(now-rec.createdAtMs))
if remain<=0 then
  redis.call("DEL",KEYS[1])
  return "expired"
end
redis.call("PSETEX",KEYS[1],math.floor(remain),cjson.encode(rec))
return "reserved"
`;

/** A mismatched lease ID cannot release another request's reservation. */
export const BYOK_REDIS_FINISH_SCRIPT = `
local raw=redis.call("GET",KEYS[1])
if not raw then return 0 end
local ok,rec=pcall(cjson.decode,raw)
if not ok or type(rec)~="table" then
  redis.call("DEL",KEYS[1])
  return 0
end
if not rec.lease or rec.lease.id~=ARGV[1] then return 0 end
local ttl=redis.call("PTTL",KEYS[1])
if ttl<=0 or ttl>tonumber(ARGV[2]) then
  redis.call("DEL",KEYS[1])
  return 0
end
rec.lease=nil
redis.call("PSETEX",KEYS[1],ttl,cjson.encode(rec))
return 1
`;

function validateRestOrigin(raw:string):string {
  if(typeof raw!=="string") throw new RangeError("BYOK invalid storage configuration");
  let url:URL;
  try {url=new URL(raw);} catch {throw new RangeError("BYOK invalid storage configuration");}
  if(url.protocol!=="https:" || url.username || url.password ||
    url.port || url.pathname!=="/" || url.search || url.hash ||
    !/^[a-z0-9-]+\.upstash\.io$/.test(url.hostname) ||
    url.origin!==raw.replace(/\/$/,"")) {
    throw new RangeError("BYOK storage must use a trusted Upstash HTTPS origin");
  }
  return url.origin;
}

function deserializeStoredRecord(value:unknown,hash:string,nowMs:number):ByokEncryptedSessionRecord|null {
  if(value===null) return null;
  if(typeof value!=="string" || value.length>12_000)
    throw new RangeError("BYOK invalid stored response");
  let parsed:unknown;
  try {parsed=JSON.parse(value);} catch {throw new RangeError("BYOK invalid stored response");}
  if(parsed===null || typeof parsed!=="object" || Array.isArray(parsed))
    throw new RangeError("BYOK invalid stored response");
  const r=parsed as Record<string,unknown>;
  const allowed=[
    "version","provider","model","sessionHash","createdAtMs",
    "lastUsedAtMs","generationsUsed","credential","lease",
  ];
  const required=allowed.filter(k=>k!=="lease");
  if(Object.keys(r).some(k=>!allowed.includes(k)) ||
    required.some(k=>!Object.hasOwn(r,k)) ||
    r.version!==1 || r.sessionHash!==hash ||
    r.provider!=="gemini" || r.model!=="gemini-3.5-flash-lite" ||
    !validInteger(r.createdAtMs as number,0,Number.MAX_SAFE_INTEGER) ||
    !validInteger(r.lastUsedAtMs as number,r.createdAtMs as number,nowMs) ||
    !validInteger(r.generationsUsed as number,0,BYOK_POLICY.maxGenerationsPerSession) ||
    r.credential===null || typeof r.credential!=="object" || Array.isArray(r.credential)) {
    throw new RangeError("BYOK invalid stored response");
  }
  if(Object.hasOwn(r,"lease")) {
    const lease=r.lease;
    if(lease===null || typeof lease!=="object" || Array.isArray(lease)) {
      throw new RangeError("BYOK invalid stored response");
    }
    const state=lease as Record<string,unknown>;
    if(Object.keys(state).sort().join(",")!=="id,untilMs" ||
      typeof state.id!=="string" ||
      !/^[0-9a-f-]{36}$/.test(state.id) ||
      !validInteger(state.untilMs as number,0,Number.MAX_SAFE_INTEGER)) {
      throw new RangeError("BYOK invalid stored response");
    }
  }
  const blob=r.credential as Record<string,unknown>;
  if(Object.keys(blob).sort().join(",")!=="ciphertext,iv,tag,version" ||
    blob.version!==1 || typeof blob.iv!=="string" ||
    typeof blob.tag!=="string" || typeof blob.ciphertext!=="string" ||
    !/^[A-Za-z0-9_-]{16}$/.test(blob.iv) ||
    !/^[A-Za-z0-9_-]{22}$/.test(blob.tag) ||
    !/^[A-Za-z0-9_-]{20,400}$/.test(blob.ciphertext)) {
    throw new RangeError("BYOK invalid stored response");
  }
  // Rebuild a minimal view. Never return internal lease metadata or extras.
  const result:ByokEncryptedSessionRecord={
    version:1,provider:"gemini",model:"gemini-3.5-flash-lite",
    sessionHash:hash,createdAtMs:r.createdAtMs as number,
    lastUsedAtMs:r.lastUsedAtMs as number,
    generationsUsed:r.generationsUsed as number,
    credential:{
      version:1,iv:blob.iv as string,tag:blob.tag as string,
      ciphertext:blob.ciphertext as string,
    },
  };
  const state=byokSessionState(result,nowMs);
  if(state==="idle-expired" || state==="absolute-expired") return null;
  return result;
}

export class ByokUpstashStore implements ByokEncryptedSessionStore {
  private readonly base:string;
  private readonly token:string;
  private readonly request:typeof fetch;

  constructor(config:ByokUpstashConfiguration) {
    this.base=validateRestOrigin(config.restUrl);
    if(typeof config.restToken!=="string" ||
      config.restToken.length<12 || config.restToken.length>2048 ||
      /\s/.test(config.restToken)) {
      throw new RangeError("BYOK invalid storage configuration");
    }
    this.token=config.restToken;
    this.request=config.request??fetch;
  }

  private async command(args:readonly (string|number)[]):Promise<unknown> {
    try {
      const response=await this.request(this.base,{
        method:"POST",
        redirect:"error",
        cache:"no-store",
        headers:{
          Authorization:"Bearer "+this.token,
          "Content-Type":"application/json",
        },
        body:JSON.stringify(args),
        signal:AbortSignal.timeout(6000),
      });
      if(!response.ok) throw new Error("Storage HTTP rejected request");
      const body=await response.text();
      if(body.length>MAX_RESPONSE_CHARS) throw new Error("Storage response too large");
      const parsed:unknown=JSON.parse(body);
      if(parsed===null || typeof parsed!=="object" || Array.isArray(parsed) ||
        !Object.hasOwn(parsed,"result") || Object.hasOwn(parsed,"error")) {
        throw new Error("Storage command rejected");
      }
      return (parsed as {result:unknown}).result;
    } catch {
      // Provider token, Redis keys, scripts, data and network details NEVER
      // appear in public errors or logs.
      throw new Error("BYOK session storage unavailable");
    }
  }

  async create(record:ByokEncryptedSessionRecord,absoluteTtlSeconds:number):Promise<boolean> {
    safeRecord(record);
    if(!validInteger(absoluteTtlSeconds,1,1800))
      throw new RangeError("BYOK invalid session TTL");
    const result=await this.command([
      "SET",keyFor(record.sessionHash),JSON.stringify(record),
      "NX","EX",Math.min(absoluteTtlSeconds,BYOK_POLICY.idleLifetimeMs/1000),
    ]);
    if(result!==null && result!=="OK")
      throw new Error("BYOK session storage unavailable");
    return result==="OK";
  }

  async read(sessionHash:string,nowMs:number):Promise<ByokEncryptedSessionRecord|null> {
    const k=keyFor(sessionHash);
    if(!validInteger(nowMs,0,Number.MAX_SAFE_INTEGER))
      throw new RangeError("BYOK invalid clock");
    const result=await this.command([
      "EVAL",BYOK_REDIS_READ_SCRIPT,1,k,nowMs,
      BYOK_POLICY.absoluteLifetimeMs,BYOK_POLICY.idleLifetimeMs,
    ]);
    return deserializeStoredRecord(result,sessionHash,nowMs);
  }

  async reserveGeneration(
    sessionHash:string,nowMs:number,leaseMs:number,
  ):Promise<ByokGenerationReservation> {
    const k=keyFor(sessionHash);
    if(!validInteger(nowMs,0,Number.MAX_SAFE_INTEGER) ||
      !validInteger(leaseMs,1000,MAX_LEASE_MS)) {
      throw new RangeError("BYOK invalid generation lease");
    }
    const leaseId=randomUUID();
    const status=await this.command([
      "EVAL",BYOK_REDIS_RESERVE_SCRIPT,1,k,nowMs,
      BYOK_POLICY.absoluteLifetimeMs,BYOK_POLICY.idleLifetimeMs,
      BYOK_POLICY.maxGenerationsPerSession,leaseMs,leaseId,
    ]);
    if(status==="reserved") return {status,reservationId:leaseId};
    if(status==="missing" || status==="expired" ||
      status==="busy" || status==="exhausted") return {status};
    throw new Error("BYOK session storage unavailable");
  }

  async finishGeneration(sessionHash:string,reservationId:string):Promise<void> {
    const k=keyFor(sessionHash);
    if(typeof reservationId!=="string" || !/^[0-9a-f-]{36}$/.test(reservationId))
      throw new RangeError("BYOK invalid reservation");
    const status=await this.command([
      "EVAL",BYOK_REDIS_FINISH_SCRIPT,1,k,reservationId,
      BYOK_POLICY.absoluteLifetimeMs,
    ]);
    if(status!==0 && status!==1)
      throw new Error("BYOK session storage unavailable");
  }

  async revoke(sessionHash:string):Promise<void> {
    const status=await this.command(["DEL",keyFor(sessionHash)]);
    if(typeof status!=="number" || !Number.isSafeInteger(status) || status<0)
      throw new Error("BYOK session storage unavailable");
  }
}

/** No live credential route, no global singleton, no Redis calls at import. */
export const BYOK_UPSTASH_ROUTE_ENABLED = false as const;
