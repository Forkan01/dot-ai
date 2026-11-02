import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it,vi } from "vitest";
import {
  DOT_AUTHENTICATED_BYOK_GEMINI_DISPATCH_LIVE,
  DOT_AUTHENTICATED_BYOK_ROUTES_LIVE,
  composeDotByokAuthenticatedHost,
  type DotByokAuthenticatedHostConfig,
} from "../lib/dotByokAuthenticatedHost";
import {
  handleByokConnect,handleByokDisconnect,handleByokStatus,
} from "../lib/byokHttpContract";
import { BYOK_HTTP_ROUTES_INSTALLED } from "../lib/byokHttpContract";
import { BYOK_PRIVATE_HOST_COMPOSITION_LIVE } from "../lib/byokPrivateHostComposition";

const NOW=1_900_000_000_000;
const ORIGIN="https://dot.example";
const ISSUER="https://dot-auth.internal.invalid";
const TEST_API_KEY="AIzaSyntheticTestOnly_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const key=()=>randomBytes(32);
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

function request(
  action:"connect"|"status"|"disconnect",
  login:"a"|"b"|"none"="a",
  byokCookie?:string,
  extraHeaders:Record<string,string>={},
):Request {
  const method=action==="status"?"GET":"POST";
  const headers=new Headers({
    Host:"dot.example",
    "Sec-Fetch-Site":"same-origin",
    Cookie:"synthetic-login="+login+(byokCookie?"; "+byokCookie:""),
    ...extraHeaders,
  });
  if(method==="POST")headers.set("Origin",ORIGIN);
  if(action==="connect")headers.set("Content-Type","application/json");
  return new Request(ORIGIN+"/api/byok/"+action,{
    method,headers,
    body:action==="connect"?JSON.stringify({
      provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:TEST_API_KEY,
    }):undefined,
  });
}

function issuedCookie(response:Response):string {
  const match=(response.headers.get("set-cookie")??"")
    .match(/__Host-dot-byok=([A-Za-z0-9_-]{43})/);
  if(!match)throw Error("Synthetic BYOK cookie missing");
  return "__Host-dot-byok="+match[1];
}

function fixture() {
  const records=new Map<string,string>();
  let revokedA=false,authOutage=false;
  const getDatabaseSession=vi.fn(async(headers:Headers)=>{
    if(authOutage)throw Error("SYNTHETIC_DATABASE_SECRET_SHOULD_NOT_LEAK");
    const cookie=headers.get("cookie")??"";
    const match=cookie.match(/(?:^|;\s*)synthetic-login=(a|b)(?:;|$)/);
    const login=match?.[1];
    if(!login || (login==="a" && revokedA))return null;
    const userId=login==="a"?"user_R4B6C7_A_0001":"user_R4B6C7_B_0002";
    return {
      user:{id:userId,email:"private-test@example.invalid"},
      session:{
        id:"session_R4B6C7_"+login+"_123",
        userId,createdAt:new Date(NOW-1000),
        expiresAt:new Date(NOW+12*60*60_000),
      },
    };
  });
  const resolveTrustedNetwork=vi.fn(async(_request:Request)=>{
    void _request;
    return "net_trusted_host_000123";
  });
  const sessionRedisRequest=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
    void _input;
    if(init?.method!=="POST" || typeof init.body!=="string")throw Error("Invalid fake command");
    const parts=JSON.parse(init.body) as Array<string|number>;
    const cmd=parts[0];
    let result:unknown;
    if(cmd==="SET"){
      const id=String(parts[1]);
      if(records.has(id))result=null;
      else {records.set(id,String(parts[2]));result="OK";}
    }else if(cmd==="EVAL"){
      result=records.get(String(parts[3]))??null;
    }else if(cmd==="DEL"){
      result=records.delete(String(parts[1]))?1:0;
    }else{
      throw Error("Unsupported synthetic Redis operation");
    }
    return new Response(JSON.stringify({result}),{
      status:200,headers:{"Content-Type":"application/json"},
    });
  });
  const abuseRedisRequest=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
    void _input;
    if(init?.method!=="POST")throw Error("Invalid synthetic limiter command");
    return new Response(JSON.stringify({result:1}),{
      status:200,headers:{"Content-Type":"application/json"},
    });
  });
  const config:DotByokAuthenticatedHostConfig={
    enabled:true,trustedOrigin:ORIGIN,expectedIssuer:ISSUER,
    masterKey:key(),ownerBindingKey:key(),
    abuseFingerprintKey:key(),principalKey:key(),
    getDatabaseSession,resolveTrustedNetwork,
    sessionRedisRestUrl:"https://session-store-987.upstash.io",
    sessionRedisRestToken:"SYNTHETIC_SESSION_REDIS_TOKEN_NOT_REAL_1234",
    abuseRedisRestUrl:"https://abuse-store-456.upstash.io",
    abuseRedisRestToken:"SYNTHETIC_ABUSE_REDIS_TOKEN_NOT_REAL_1234",
    sessionRedisRequest,abuseRedisRequest,
    clock:()=>NOW,
  };
  return {
    config,records,getDatabaseSession,resolveTrustedNetwork,
    sessionRedisRequest,abuseRedisRequest,
    revokeA:()=>{revokedA=true;},
    outage:()=>{authOutage=true;},
  };
}

describe("R4B6C7 server-only authenticated encrypted BYOK composition",()=>{
  it("does not install public BYOK routes or Gemini provider dispatch",()=>{
    expect(DOT_AUTHENTICATED_BYOK_ROUTES_LIVE).toBe(false);
    expect(DOT_AUTHENTICATED_BYOK_GEMINI_DISPATCH_LIVE).toBe(false);
    expect(BYOK_HTTP_ROUTES_INSTALLED).toBe(false);
    expect(BYOK_PRIVATE_HOST_COMPOSITION_LIVE).toBe(false);
    expect(source("lib/dotByokAuthenticatedHost.ts")).not.toContain("process.env");
    expect(source("lib/dotByokAuthenticatedHost.ts")).not.toContain("NEXT_PUBLIC_");
    expect(source("lib/dotByokAuthenticatedHost.ts")).not.toContain("generativelanguage.googleapis.com");
  });

  it("constructs all four server dependencies without auth, Redis or Gemini calls",()=>{
    const f=fixture();
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const deps=composeDotByokAuthenticatedHost(f.config);
      expect(deps.enabled).toBe(true);
      expect(deps.store).toBeDefined();
      expect(f.getDatabaseSession).not.toHaveBeenCalled();
      expect(f.resolveTrustedNetwork).not.toHaveBeenCalled();
      expect(f.sessionRedisRequest).not.toHaveBeenCalled();
      expect(f.abuseRedisRequest).not.toHaveBeenCalled();
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });

  it("copies the validated secrets so caller mutation cannot change live bindings",async()=>{
    const f=fixture();
    const deps=composeDotByokAuthenticatedHost(f.config);
    f.config.masterKey.fill(0);
    f.config.ownerBindingKey.fill(0);
    f.config.abuseFingerprintKey.fill(0);
    f.config.principalKey.fill(0);
    const response=await handleByokConnect(request("connect","a"),deps);
    expect(response.status).toBe(201);
    const cookie=issuedCookie(response);
    const status=await handleByokStatus(request("status","a",cookie),deps);
    expect((await status.json()).connected).toBe(true);
  });

  it("rejects missing auth or trusted network adapters before constructing storage",()=>{
    const f=fixture();
    for(const patch of [
      {enabled:false as never},
      {getDatabaseSession:null as never},
      {resolveTrustedNetwork:null as never},
    ]){
      expect(()=>composeDotByokAuthenticatedHost({...f.config,...patch}))
        .toThrow();
    }
    expect(f.sessionRedisRequest).not.toHaveBeenCalled();
  });

  it("requires all four encryption and HMAC keys to be independently 32 bytes",()=>{
    const f=fixture();
    for(const field of [
      "masterKey","ownerBindingKey","abuseFingerprintKey","principalKey",
    ] as const){
      for(const value of [new Uint8Array(31),new Uint8Array(33),null as never]){
        expect(()=>composeDotByokAuthenticatedHost({
          ...f.config,[field]:value,
        })).toThrow();
      }
    }
  });

  it("rejects every pair of repeated keys, including the principal HMAC key",()=>{
    const f=fixture();
    const names=[
      "masterKey","ownerBindingKey","abuseFingerprintKey","principalKey",
    ] as const;
    for(let i=0;i<names.length;i++){
      for(let j=i+1;j<names.length;j++){
        expect(()=>composeDotByokAuthenticatedHost({
          ...f.config,[names[j]]:f.config[names[i]],
        })).toThrow();
        expect(()=>composeDotByokAuthenticatedHost({
          ...f.config,[names[j]]:Uint8Array.from(f.config[names[i]]),
        })).toThrow();
      }
    }
  });

  it("rejects HTTP origins and mismatched issuer before running any network",()=>{
    const f=fixture();
    for(const patch of [
      {trustedOrigin:"http://dot.example"},
      {trustedOrigin:"https://evil.example/path"},
      {expectedIssuer:"http://dot-auth.internal.invalid"},
      {expectedIssuer:"https://bad.example/issuer"},
    ]){
      expect(()=>composeDotByokAuthenticatedHost({...f.config,...patch}))
        .toThrow();
    }
    expect(f.getDatabaseSession).not.toHaveBeenCalled();
    expect(f.abuseRedisRequest).not.toHaveBeenCalled();
  });

  it("rejects invalid session Redis origins and tokens",()=>{
    const f=fixture();
    for(const patch of [
      {sessionRedisRestUrl:"http://session-store-987.upstash.io"},
      {sessionRedisRestUrl:"https://evil.example"},
      {sessionRedisRestUrl:"https://session-store-987.upstash.io/x"},
      {sessionRedisRestToken:"short"},
    ]){
      expect(()=>composeDotByokAuthenticatedHost({...f.config,...patch}))
        .toThrow();
    }
  });

  it("rejects invalid abuse Redis origins and tokens",()=>{
    const f=fixture();
    for(const patch of [
      {abuseRedisRestUrl:"http://abuse-store-456.upstash.io"},
      {abuseRedisRestUrl:"https://evil.example"},
      {abuseRedisRestToken:"short"},
    ]){
      expect(()=>composeDotByokAuthenticatedHost({...f.config,...patch}))
        .toThrow();
    }
  });

  it("rejects unauthenticated sessions BEFORE abuse limits or Redis records",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const response=await handleByokConnect(request("connect","none"),deps);
    expect(response.status).toBe(403);
    expect(f.getDatabaseSession).toHaveBeenCalledTimes(1);
    expect(f.resolveTrustedNetwork).not.toHaveBeenCalled();
    expect(f.abuseRedisRequest).not.toHaveBeenCalled();
    expect(f.sessionRedisRequest).not.toHaveBeenCalled();
  });

  it("maps fresh SQL sessions into a stable pseudonymous owner for the same user",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const a=await deps.authorize(request("status","a"));
    const b=await deps.authorize(request("status","a"));
    const other=await deps.authorize(request("status","b"));
    expect(a).toMatch(/^principal_[0-9a-f]{64}$/);
    expect(a).toBe(b);
    expect(a).not.toBe(other);
    for(const principal of [a,b,other]){
      const text=String(principal);
      expect(text).not.toContain("user_R4B6C7");
      expect(text).not.toContain("private-test@example.invalid");
    }
    expect(f.getDatabaseSession).toHaveBeenCalledTimes(3);
  });

  it("performs a synthetic end-to-end connect -> encrypted Redis status -> disconnect",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const response=await handleByokConnect(request("connect","a"),deps);
    expect(response.status).toBe(201);
    const token=issuedCookie(response);
    expect(f.records.size).toBe(1);
    const stored=JSON.stringify([...f.records.values()]);
    expect(stored).not.toContain(TEST_API_KEY);
    expect(stored).not.toContain("private-test@example.invalid");
    expect(stored).not.toContain("user_R4B6C7");
    expect(stored).not.toContain(token.slice(token.indexOf("=")+1));
    const status=await handleByokStatus(request("status","a",token),deps);
    expect((await status.json()).connected).toBe(true);
    const disconnect=await handleByokDisconnect(request("disconnect","a",token),deps);
    expect(disconnect.status).toBe(200);
    expect(f.records.size).toBe(0);
    const after=await handleByokStatus(request("status","a",token),deps);
    expect((await after.json()).connected).toBe(false);
    expect(f.abuseRedisRequest.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(f.sessionRedisRequest.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  it("denies a second user's access to the first user's encrypted connection",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const cookie=issuedCookie(await handleByokConnect(request("connect","a"),deps));
    expect((await (await handleByokStatus(request("status","b",cookie),deps)).json()))
      .toEqual({connected:false});
    await handleByokDisconnect(request("disconnect","b",cookie),deps);
    expect(f.records.size).toBe(1);
    expect((await (await handleByokStatus(request("status","a",cookie),deps)).json())
      .connected).toBe(true);
  });

  it("rejects a revoked Google login on every request, without a cached authorization",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const cookie=issuedCookie(await handleByokConnect(request("connect","a"),deps));
    const before=f.abuseRedisRequest.mock.calls.length;
    f.revokeA();
    const response=await handleByokStatus(request("status","a",cookie),deps);
    expect(response.status).toBe(403);
    expect(f.abuseRedisRequest.mock.calls.length).toBe(before);
    expect(f.records.size).toBe(1);
  });

  it("denies DB outages and never reflects session or Redis secrets to the response",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    f.outage();
    const response=await handleByokConnect(request("connect","a"),deps);
    expect(response.status).toBe(403);
    const body=await response.text();
    for(const secret of [
      TEST_API_KEY,
      "SYNTHETIC_DATABASE_SECRET_SHOULD_NOT_LEAK",
      f.config.sessionRedisRestToken,f.config.abuseRedisRestToken,
    ])expect(body).not.toContain(secret);
    expect(f.sessionRedisRequest).not.toHaveBeenCalled();
    expect(f.abuseRedisRequest).not.toHaveBeenCalled();
  });

  it("does not trust browser X-User or X-Forwarded-User for owner identity",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const cookie=issuedCookie(await handleByokConnect(request("connect","a"),deps));
    const requestB=request("status","b",cookie,{
      "X-User":"user_R4B6C7_A_0001",
      "X-Forwarded-User":"user_R4B6C7_A_0001",
      "X-Forwarded-For":"127.0.0.1",
    });
    expect((await (await handleByokStatus(requestB,deps)).json()))
      .toEqual({connected:false});
  });

  it("requires trusted network resolution; a failed resolver blocks the operation",async()=>{
    const f=fixture();
    const deps=composeDotByokAuthenticatedHost({
      ...f.config,resolveTrustedNetwork:async()=>null,
    });
    const response=await handleByokConnect(request("connect","a"),deps);
    expect(response.status).toBe(429);
    expect(f.abuseRedisRequest).not.toHaveBeenCalled();
    expect(f.sessionRedisRequest).not.toHaveBeenCalled();
  });

  it("never sends provider keys to Gemini or uses a real provider fetch",async()=>{
    const f=fixture(),deps=composeDotByokAuthenticatedHost(f.config);
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const result=await handleByokConnect(request("connect","a"),deps);
      expect(result.status).toBe(201);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });

  it("never adds a live Next.js BYOK route to the app folder",()=>{
    const adapter=source("lib/dotByokAuthenticatedHost.ts");
    expect(adapter).not.toContain("from \"next/server\"");
    expect(adapter).not.toContain("export async function POST");
    expect(adapter).not.toContain("export async function GET");
    const signin=source("lib/auth.ts");
    expect(signin).toContain("emailAndPassword: { enabled: false }");
    expect(source("lib/byokHttpContract.ts"))
      .toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
  });
});
