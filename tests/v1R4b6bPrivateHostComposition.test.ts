import {randomBytes} from "node:crypto";
import {describe,expect,it,vi} from "vitest";
import {
  BYOK_PRIVATE_HOST_COMPOSITION_LIVE,composeByokPrivateHost,
  type ByokPrivateHostCompositionConfig,
} from "../lib/byokPrivateHostComposition";
import {
  handleByokConnect,handleByokDisconnect,handleByokStatus,
} from "../lib/byokHttpContract";
import type {ByokEncryptedSessionRecord} from "../lib/byokSessionCrypto";
import type {ByokEncryptedSessionStore} from "../lib/byokStoreContract";
import type {ByokVerifiedHostSession} from "../lib/byokTrustedAuth";

const ORIGIN="https://dot.example";
const ISSUER="https://accounts.example";
const TEST_KEY="AIzaSyntheticTestOnly_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const NOW=1_900_000_000_000;
const networkRef="net_verified_host_000001";
const key=()=>randomBytes(32);

function makeRequest(
  action:"connect"|"status"|"disconnect",
  cookie?:string,
):Request {
  const method=action==="status"?"GET":"POST";
  const headers=new Headers({
    Host:"dot.example","Sec-Fetch-Site":"same-origin",
  });
  if(method==="POST")headers.set("Origin",ORIGIN);
  if(cookie)headers.set("Cookie",cookie);
  if(action==="connect")headers.set("Content-Type","application/json");
  return new Request(ORIGIN+"/api/byok/"+action,{
    method,headers,
    body:action==="connect"?JSON.stringify({
      provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:TEST_KEY,
    }):undefined,
  });
}
function fixture(){
  let principal="user_0000001";
  let accepted=true,verifiedNetwork=networkRef,now=NOW,redisOutcome:unknown=1;
  const records=new Map<string,ByokEncryptedSessionRecord>();
  const store={
    create:vi.fn(async(record:ByokEncryptedSessionRecord,ttl:number)=>{
      if(records.has(record.sessionHash))return false;
      expect(ttl).toBeGreaterThan(0);
      records.set(record.sessionHash,record);
      return true;
    }),
    read:vi.fn(async(hash:string)=>records.get(hash)??null),
    revoke:vi.fn(async(hash:string)=>{records.delete(hash);}),
    reserveGeneration:vi.fn(async()=>({status:"missing" as const})),
    finishGeneration:vi.fn(async()=>{}),
  } satisfies ByokEncryptedSessionStore;
  const verifyHostSession=vi.fn(async(_request:Request):Promise<ByokVerifiedHostSession|null>=>{
    if(!accepted)return null;
    return {
      authenticated:true,subject:principal,issuer:ISSUER,
      audience:"dot-byok",issuedAtMs:NOW-1000,
      expiresAtMs:NOW+3600000,
    };
  });
  const resolveTrustedNetwork=vi.fn(async(_request:Request)=>verifiedNetwork);
  const redisRequest=vi.fn(async()=>{
    return new Response(JSON.stringify({result:redisOutcome}),{
      status:200,headers:{"Content-Type":"application/json"},
    });
  });
  const config:ByokPrivateHostCompositionConfig={
    enabled:true,trustedOrigin:ORIGIN,expectedIssuer:ISSUER,
    masterKey:key(),ownerBindingKey:key(),abuseFingerprintKey:key(),
    store,verifyHostSession,resolveTrustedNetwork,
    redisRestUrl:"https://byok-private-123.upstash.io",
    redisRestToken:"SYNTHETIC_REDIS_TOKEN_NOT_REAL_123456",
    redisRequest,clock:()=>now,
  };
  const setIdentity=(value:string)=>{principal=value;};
  const setAuthenticated=(value:boolean)=>{accepted=value;};
  const setNetwork=(value:string)=>{verifiedNetwork=value;};
  const setRedisResult=(value:unknown)=>{redisOutcome=value;};
  const advance=(milliseconds:number)=>{now+=milliseconds;};
  return {
    config,records,store,verifyHostSession,resolveTrustedNetwork,
    redisRequest,setIdentity,setAuthenticated,setNetwork,setRedisResult,advance,
  };
}
function cookie(response:Response):string {
  const raw=response.headers.get("set-cookie")??"";
  const token=raw.match(/__Host-dot-byok=([A-Za-z0-9_-]{43})/);
  if(!token)throw Error("No synthetic session token");
  return "__Host-dot-byok="+token[1];
}

describe("R4B6B private host identity + shared abuse + BYOK HTTP composition",()=>{
  it("does not activate real routes, real sign-in or Gemini",()=>{
    expect(BYOK_PRIVATE_HOST_COMPOSITION_LIVE).toBe(false);
    const f=fixture();
    const deps=composeByokPrivateHost(f.config);
    expect(deps.enabled).toBe(true);
    expect(f.verifyHostSession).not.toHaveBeenCalled();
    expect(f.redisRequest).not.toHaveBeenCalled();
  });
  it("rejects no host verifier or missing network attestation",()=>{
    const f=fixture();
    expect(()=>composeByokPrivateHost({
      ...f.config,verifyHostSession:undefined as never,
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,resolveTrustedNetwork:undefined as never,
    })).toThrow();
  });
  it("rejects invalid HTTPS origins and identity issuers",()=>{
    const f=fixture();
    expect(()=>composeByokPrivateHost({
      ...f.config,trustedOrigin:"http://dot.example",
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,expectedIssuer:"http://accounts.example",
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,redisRestUrl:"https://evil.invalid",
    })).toThrow();
  });
  it("requires three independent 32-byte server secrets",()=>{
    const f=fixture();
    expect(()=>composeByokPrivateHost({
      ...f.config,ownerBindingKey:f.config.masterKey,
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,abuseFingerprintKey:f.config.masterKey,
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,abuseFingerprintKey:f.config.ownerBindingKey,
    })).toThrow();
    expect(()=>composeByokPrivateHost({
      ...f.config,abuseFingerprintKey:new Uint8Array(1),
    })).toThrow();
  });
  it("rejects unauthenticated requests before Redis or session storage",async()=>{
    const f=fixture();
    f.setAuthenticated(false);
    const deps=composeByokPrivateHost(f.config);
    expect((await handleByokConnect(makeRequest("connect"),deps)).status).toBe(403);
    expect(f.redisRequest).not.toHaveBeenCalled();
    expect(f.store.create).not.toHaveBeenCalled();
  });
  it("fails closed when trusted network attribution cannot be established",async()=>{
    const f=fixture();
    f.setNetwork("1.1.1.1");
    const deps=composeByokPrivateHost(f.config);
    expect((await handleByokConnect(makeRequest("connect"),deps)).status).toBe(429);
    expect(f.redisRequest).not.toHaveBeenCalled();
    expect(f.store.create).not.toHaveBeenCalled();
  });
  it("fails closed when shared abuse storage denies request",async()=>{
    const f=fixture();
    f.setRedisResult(0);
    const deps=composeByokPrivateHost(f.config);
    expect((await handleByokConnect(makeRequest("connect"),deps)).status).toBe(429);
    expect(f.redisRequest).toHaveBeenCalledTimes(1);
    expect(f.store.create).not.toHaveBeenCalled();
  });
  it("composes the complete synthetic connect/status/disconnect lifecycle",async()=>{
    const f=fixture();
    const deps=composeByokPrivateHost(f.config);
    const create=await handleByokConnect(makeRequest("connect"),deps);
    expect(create.status).toBe(201);
    const token=cookie(create);
    expect(f.records.size).toBe(1);
    expect(JSON.stringify([...f.records.values()])).not.toContain(TEST_KEY);
    const status=await handleByokStatus(makeRequest("status",token),deps);
    expect(status.status).toBe(200);
    expect((await status.json()).connected).toBe(true);
    const revoke=await handleByokDisconnect(makeRequest("disconnect",token),deps);
    expect(revoke.status).toBe(200);
    expect(f.records.size).toBe(0);
    expect(revoke.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(f.redisRequest).toHaveBeenCalledTimes(3);
  });
  it("isolates account B from account A even if B copies A cookie",async()=>{
    const f=fixture(),deps=composeByokPrivateHost(f.config);
    const create=await handleByokConnect(makeRequest("connect"),deps);
    const token=cookie(create);
    f.setIdentity("user_0000002");
    const b=await handleByokStatus(makeRequest("status",token),deps);
    expect(await b.json()).toEqual({connected:false});
    const revokeB=await handleByokDisconnect(makeRequest("disconnect",token),deps);
    expect(revokeB.status).toBe(200);
    expect(f.records.size).toBe(1);
    f.setIdentity("user_0000001");
    const a=await handleByokStatus(makeRequest("status",token),deps);
    expect((await a.json()).connected).toBe(true);
  });
  it("rejects expired host identity proofs before consuming abuse quota",async()=>{
    const f=fixture(),deps=composeByokPrivateHost(f.config);
    f.advance(3600001);
    expect((await handleByokConnect(makeRequest("connect"),deps)).status).toBe(403);
    expect(f.redisRequest).not.toHaveBeenCalled();
  });
  it("does not grant public access merely because HTTPS host is configured",async()=>{
    const f=fixture();
    f.setAuthenticated(false);
    const deps=composeByokPrivateHost(f.config);
    for(const action of ["connect","status","disconnect"] as const){
      const result=await ({
        connect:handleByokConnect,
        status:handleByokStatus,
        disconnect:handleByokDisconnect,
      }[action])(makeRequest(action),deps);
      expect(result.status).toBe(403);
    }
  });
  it("rejects disabled production configuration at composition time",()=>{
    const f=fixture();
    expect(()=>composeByokPrivateHost({
      ...f.config,enabled:false as never,
    })).toThrow();
  });
});
