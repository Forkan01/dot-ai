import { createHmac } from "node:crypto";
import { assertByokPrincipal } from "./byokOwnerBinding";

/**
 * R4B-4: atomic, shared, fail-closed BYOK abuse gate (OFFLINE CONTRACT).
 *
 * Requires an independently verified network reference from a trusted host
 * adapter. It never reads forwarded headers, cookies, request body, or IP
 * addresses itself. No Next.js API routes use this adapter yet.
 */
export type ByokAbuseAction = "connect" | "status" | "disconnect";

export type ByokAbuseLimits = Readonly<{
  windowMs:number;
  account:number;
  network:number;
  global:number;
}>;

/** Conservative initial per-window limits; adjust using load testing. */
export const BYOK_ABUSE_LIMITS:Readonly<Record<ByokAbuseAction,ByokAbuseLimits>> = Object.freeze({
  connect:Object.freeze({windowMs:15*60_000,account:5,network:20,global:500}),
  status:Object.freeze({windowMs:60_000,account:60,network:240,global:3000}),
  disconnect:Object.freeze({windowMs:15*60_000,account:15,network:60,global:1000}),
});

export const BYOK_ATOMIC_LIMIT_SCRIPT=`
-- All three counters are checked before any are incremented.
-- EVAL on one Redis instance prevents concurrent admission races.
local account=tonumber(redis.call("GET",KEYS[1]) or "0")
local network=tonumber(redis.call("GET",KEYS[2]) or "0")
local globalCount=tonumber(redis.call("GET",KEYS[3]) or "0")
if account>=tonumber(ARGV[1]) or
   network>=tonumber(ARGV[2]) or
   globalCount>=tonumber(ARGV[3]) then return 0 end
for i=1,3 do
  local n=redis.call("INCR",KEYS[i])
  if n==1 then redis.call("PEXPIRE",KEYS[i],tonumber(ARGV[4])) end
end
return 1
`;

const NETWORK_REF=/^net_[A-Za-z0-9_-]{16,128}$/;
const REST_TOKEN=/^[^\s]{12,2048}$/;
const MAX_REPLY=1024;

export function assertTrustedNetworkRef(value:unknown):asserts value is string {
  if(typeof value!=="string" || !NETWORK_REF.test(value)) {
    throw new RangeError("BYOK trusted network reference unavailable");
  }
}

function originUrl(raw:string):string {
  let url:URL;
  try {url=new URL(raw);} catch {throw new RangeError("BYOK invalid abuse store URL");}
  if(url.protocol!=="https:" || url.username || url.password || url.port ||
    url.pathname!=="/" || url.search || url.hash ||
    !/^[a-z0-9-]+\.upstash\.io$/.test(url.hostname) ||
    url.origin!==raw.replace(/\/$/,"")) {
    throw new RangeError("BYOK requires trusted HTTPS Upstash origin");
  }
  return url.origin;
}
function digest(key:Uint8Array,domain:string,value:string):string {
  return createHmac("sha256",key).update(domain).update("\u0000").update(value).digest("hex");
}

export interface ByokSharedAbuseGateConfig {
  readonly restUrl:string;
  readonly restToken:string;
  /** Independent secret, never the AES or owner-binding key. */
  readonly fingerprintKey:Uint8Array;
  readonly request?:typeof fetch;
}

export class ByokSharedAbuseGate {
  private readonly endpoint:string;
  private readonly token:string;
  private readonly key:Buffer;
  private readonly request:typeof fetch;
  constructor(config:ByokSharedAbuseGateConfig) {
    this.endpoint=originUrl(config.restUrl);
    if(typeof config.restToken!=="string" || !REST_TOKEN.test(config.restToken)) {
      throw new RangeError("BYOK invalid abuse store token");
    }
    if(!(config.fingerprintKey instanceof Uint8Array) ||
      config.fingerprintKey.byteLength!==32) {
      throw new RangeError("BYOK invalid abuse fingerprint secret");
    }
    this.token=config.restToken;
    this.key=Buffer.from(config.fingerprintKey);
    this.request=config.request??fetch;
  }

  async consume(
    action:ByokAbuseAction,principal:string,networkRef:string,nowMs:number,
  ):Promise<boolean> {
    assertByokPrincipal(principal);
    assertTrustedNetworkRef(networkRef);
    if(!Object.hasOwn(BYOK_ABUSE_LIMITS,action) ||
       !Number.isSafeInteger(nowMs) || nowMs<0) {
      throw new RangeError("BYOK invalid abuse request");
    }
    const policy=BYOK_ABUSE_LIMITS[action];
    const slot=Math.floor(nowMs/policy.windowMs);
    const keyPrefix="dot:byok:abuse:v1:"+action+":"+slot+":";
    const accountKey=keyPrefix+"a:"+digest(this.key,"account",principal);
    const networkKey=keyPrefix+"n:"+digest(this.key,"network",networkRef);
    const globalKey=keyPrefix+"g";
    try {
      const response=await this.request(this.endpoint,{
        method:"POST",
        redirect:"error",
        cache:"no-store",
        headers:{
          Authorization:"Bearer "+this.token,
          "Content-Type":"application/json",
        },
        body:JSON.stringify([
          "EVAL",BYOK_ATOMIC_LIMIT_SCRIPT,3,
          accountKey,networkKey,globalKey,
          policy.account,policy.network,policy.global,policy.windowMs+5000,
        ]),
        signal:AbortSignal.timeout(6000),
      });
      if(!response.ok)throw new Error("Redis rejected");
      const body=await response.text();
      if(body.length>MAX_REPLY)throw new Error("Oversized Redis response");
      const payload:unknown=JSON.parse(body);
      if(!payload || typeof payload!=="object" || Array.isArray(payload) ||
        Object.hasOwn(payload,"error") || !Object.hasOwn(payload,"result")) {
        throw new Error("Invalid Redis response");
      }
      const result=(payload as Record<string,unknown>).result;
      if(result===1)return true;
      if(result===0)return false;
      throw new Error("Unexpected Redis reply");
    } catch {
      // Never surface Redis tokens, URLs, HMACs, raw network IDs or principals.
      throw new Error("BYOK abuse limiter unavailable");
    }
  }
}

/**
 * Adapter for ByokHttpDependencies.rateLimit. Network identities MUST come
 * from verified host-side connection metadata; never an arbitrary forwarded
 * header or a value supplied by the browser. Any outage denies the request.
 */
export function makeByokRateLimitGate(
  limiter:Pick<ByokSharedAbuseGate,"consume">,
  resolveTrustedNetwork:(request:Request)=>Promise<string|null>,
  now:()=>number=Date.now,
): (request:Request,action:ByokAbuseAction,principal:string)=>Promise<boolean> {
  return async(request,action,principal)=>{
    try {
      const networkRef=await resolveTrustedNetwork(request);
      assertTrustedNetworkRef(networkRef);
      return await limiter.consume(action,principal,networkRef,now());
    } catch {return false;}
  };
}

/** No production host/Redis credentials or BYOK routes are configured yet. */
export const BYOK_ABUSE_GATE_LIVE=false as const;
