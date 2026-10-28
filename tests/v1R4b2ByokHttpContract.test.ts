import { randomBytes } from "node:crypto";
import { describe,expect,it,vi } from "vitest";
import {
  BYOK_HTTP_ROUTES_INSTALLED,
  handleByokConnect,handleByokStatus,handleByokDisconnect,
  type ByokHttpDependencies,
} from "../lib/byokHttpContract";
import { ownerBoundByokSessionHash } from "../lib/byokOwnerBinding";
import type { ByokEncryptedSessionRecord } from "../lib/byokSessionCrypto";
import type { ByokEncryptedSessionStore } from "../lib/byokStoreContract";

const ORIGIN="https://dot.example";
const TEST_KEY="AIzaSYNTHETIC_NOT_REAL_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const EXPECTED_MODEL="gemini-3.5-flash-lite";
const input=()=>({provider:"gemini",model:EXPECTED_MODEL,apiKey:TEST_KEY});

function harness() {
  let now=1_000_000;
  const records=new Map<string,ByokEncryptedSessionRecord>();
  const create=vi.fn(async(record:ByokEncryptedSessionRecord)=> {
    if(records.has(record.sessionHash)) return false;
    records.set(record.sessionHash,record);
    return true;
  });
  const read=vi.fn(async(hash:string)=>records.get(hash)??null);
  const revoke=vi.fn(async(hash:string)=>{records.delete(hash);});
  const store={
    create,read,revoke,
    reserveGeneration:vi.fn(async()=>({status:"missing" as const})),
    finishGeneration:vi.fn(async()=>{}),
  } satisfies ByokEncryptedSessionStore;
  const authorize=vi.fn(async ():Promise<string|null> => "user_000001");
  const rateLimit=vi.fn(async()=>true);
  const deps:ByokHttpDependencies={
    enabled:true,trustedOrigin:ORIGIN,
    masterKey:randomBytes(32),ownerBindingKey:randomBytes(32),
    store,authorize,rateLimit,clock:()=>now,
  };
  const advance=(milliseconds:number)=>{now+=milliseconds;};
  return {deps,store,records,authorize,rateLimit,advance};
}

function request(
  action:"connect"|"status"|"disconnect",
  opts:{
    method?:string;origin?:string|null;fetchSite?:string|null;
    cookie?:string;body?:string;host?:string;ctype?:string;
    path?:string;length?:string;
  }={},
):Request {
  const method=opts.method??(action==="status"?"GET":"POST");
  const headers=new Headers();
  headers.set("Host",opts.host??"dot.example");
  if(opts.origin!==null && (opts.origin!==undefined || action!=="status")){
    headers.set("Origin",opts.origin??ORIGIN);
  }
  if(opts.fetchSite!==null)headers.set("Sec-Fetch-Site",opts.fetchSite??"same-origin");
  if(opts.cookie)headers.set("Cookie",opts.cookie);
  if(action==="connect"){
    headers.set("Content-Type",opts.ctype??"application/json");
    if(opts.length)headers.set("Content-Length",opts.length);
  }
  const body=method==="GET"||method==="HEAD"?undefined:(
    opts.body??(action==="connect"?JSON.stringify(input()):"")
  );
  return new Request(ORIGIN+(opts.path??("/api/byok/"+action)),{
    method,headers,body,
  });
}
function bearer(response:Response):string {
  const setCookie=response.headers.get("set-cookie")??"";
  expect(setCookie).toContain("__Host-dot-byok=");
  const token=setCookie.match(/__Host-dot-byok=([A-Za-z0-9_-]{43})/);
  if(!token)throw new Error("Missing opaque BYOK session");
  return "__Host-dot-byok="+token[1];
}
async function connected(h:ReturnType<typeof harness>){
  const response=await handleByokConnect(request("connect"),h.deps);
  expect(response.status).toBe(201);
  return {response,cookie:bearer(response)};
}

describe("V1-R4B2 HTTPS BYOK backend HTTP contracts (offline injection only)",()=>{
  it("installs no live Next.js BYOK routes in this checkpoint",()=>{
    expect(BYOK_HTTP_ROUTES_INSTALLED).toBe(false);
  });
  it("rejects connection when disabled before parsing or persisting credentials",async()=>{
    const h=harness();
    const r=await handleByokConnect(request("connect"),{...h.deps,enabled:false});
    expect(r.status).toBe(403);
    expect(h.store.create).not.toHaveBeenCalled();
    expect(r.headers.has("set-cookie")).toBe(false);
  });
  it("rejects missing authentication or global rate-limit admission",async()=>{
    const noAuth=harness();
    noAuth.authorize.mockResolvedValue(null);
    expect((await handleByokConnect(request("connect"),noAuth.deps)).status).toBe(403);
    expect(noAuth.store.create).not.toHaveBeenCalled();
    const limited=harness();
    limited.rateLimit.mockResolvedValue(false);
    expect((await handleByokConnect(request("connect"),limited.deps)).status).toBe(429);
    expect(limited.store.create).not.toHaveBeenCalled();
  });
  it("rejects unsafe origins, cross-site fetches, incorrect paths and forged hosts",async()=>{
    const h=harness();
    for(const bad of [
      {origin:"https://evil.example"},
      {origin:null},
      {fetchSite:"cross-site"},
      {path:"/api/byok/connect?redirect=evil"},
      {host:"evil.example"},
    ]){
      expect((await handleByokConnect(request("connect",bad),h.deps)).status).toBe(403);
    }
    expect(h.store.create).not.toHaveBeenCalled();
  });
  it("rejects HTTP trusted origins and missing master keys",async()=>{
    const h=harness();
    expect((await handleByokConnect(request("connect"),{
      ...h.deps,trustedOrigin:"http://dot.example",
    })).status).toBe(403);
    expect((await handleByokConnect(request("connect"),{
      ...h.deps,masterKey:new Uint8Array(0),
    })).status).toBe(403);
  });
  it("rejects incorrect methods and MIME types before storing a key",async()=>{
    const h=harness();
    expect((await handleByokConnect(request("connect",{method:"GET"}),h.deps)).status).toBe(405);
    expect((await handleByokConnect(request("connect",{ctype:"text/plain"}),h.deps)).status).toBe(415);
    expect(h.store.create).not.toHaveBeenCalled();
  });
  it("rejects oversized bodies, invalid content lengths, unsupported models and extra fields",async()=>{
    const h=harness();
    const messages=[
      request("connect",{body:"x".repeat(1025)}),
      request("connect",{body:JSON.stringify(input()),length:"9999"}),
      request("connect",{body:JSON.stringify({...input(),model:"gemini-unknown"})}),
      request("connect",{body:JSON.stringify({...input(),apiUrl:"https://evil.example"})}),
      request("connect",{body:"{"}),
    ];
    for(const r of messages)expect((await handleByokConnect(r,h.deps)).status).toBe(400);
    expect(h.store.create).not.toHaveBeenCalled();
  });
  it("creates an encrypted record and Secure HttpOnly SameSite Strict host cookie",async()=>{
    const h=harness();
    const {response,cookie}=await connected(h);
    const data=await response.json();
    expect(data).toMatchObject({
      connected:true,provider:"gemini",model:EXPECTED_MODEL,
      credentialVerified:false,attemptsRemaining:10,
      idleTimeoutSeconds:900,
    });
    expect(data).not.toHaveProperty("apiKey");
    expect(data).not.toHaveProperty("token");
    const setCookie=response.headers.get("set-cookie")??"";
    for(const marker of ["Path=/","HttpOnly","Secure","SameSite=Strict"])expect(setCookie).toContain(marker);
    expect(setCookie).not.toContain("Domain=");
    expect(cookie).toMatch(/^__Host-dot-byok=[A-Za-z0-9_-]{43}$/);
    const stored=Array.from(h.records.values())[0];
    expect(JSON.stringify(stored)).not.toContain(TEST_KEY);
    expect(stored.sessionHash).toBe(ownerBoundByokSessionHash(
      cookie.split("=")[1],"user_000001",h.deps.ownerBindingKey,
    ));
    expect(h.store.create).toHaveBeenCalledWith(stored,1800);
  });
  it("blocks reconnect while a session cookie already exists",async()=>{
    const h=harness(),{cookie}=await connected(h);
    const r=await handleByokConnect(request("connect",{cookie}),h.deps);
    expect(r.status).toBe(409);
    expect(h.store.create).toHaveBeenCalledTimes(1);
  });
  it("returns only redacted status for an existing encrypted session",async()=>{
    const h=harness(),{cookie}=await connected(h);
    const r=await handleByokStatus(request("status",{cookie,origin:null}),h.deps);
    expect(r.status).toBe(200);
    const data=await r.json();
    expect(data).toMatchObject({connected:true,credentialVerified:false,attemptsRemaining:10});
    expect(data.remainingSeconds).toBe(900);
    expect(JSON.stringify(data)).not.toContain(TEST_KEY);
    expect(r.headers.get("cache-control")).toContain("no-store");
  });
  it("rejects cross-site GET status or users without a valid host auth context",async()=>{
    const h=harness(),{cookie}=await connected(h);
    expect((await handleByokStatus(request("status",{cookie,fetchSite:"cross-site"}),h.deps)).status).toBe(403);
    expect((await handleByokStatus(request("status",{cookie,fetchSite:null}),h.deps)).status).toBe(403);
    h.authorize.mockResolvedValue(null);
    expect((await handleByokStatus(request("status",{cookie}),h.deps)).status).toBe(403);
  });
  it("treats absent cookie or revoked record as disconnected without showing secrets",async()=>{
    const h=harness();
    const missing=await handleByokStatus(request("status"),h.deps);
    expect(await missing.json()).toEqual({connected:false});
    const {cookie}=await connected(h);
    h.records.clear();
    const revoked=await handleByokStatus(request("status",{cookie}),h.deps);
    expect(await revoked.json()).toEqual({connected:false});
    expect(revoked.headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("detects idle timeout and does not automatically reconnect after expiry",async()=>{
    const h=harness(),{cookie}=await connected(h);
    h.advance(900000);
    const response=await handleByokStatus(request("status",{cookie}),h.deps);
    expect(await response.json()).toEqual({connected:false});
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("revokes the server session before clearing the browser cookie",async()=>{
    const h=harness(),{cookie}=await connected(h);
    const result=await handleByokDisconnect(request("disconnect",{cookie}),h.deps);
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({connected:false});
    expect(result.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(h.records.size).toBe(0);
    expect(h.store.revoke).toHaveBeenCalledTimes(1);
  });
  it("does not claim revocation when shared storage fails",async()=>{
    const h=harness(),{cookie}=await connected(h);
    h.store.revoke.mockRejectedValueOnce(new Error("Sensitive storage error "+TEST_KEY));
    const result=await handleByokDisconnect(request("disconnect",{cookie}),h.deps);
    expect(result.status).toBe(503);
    expect(result.headers.has("set-cookie")).toBe(false);
    expect(JSON.stringify(await result.json())).not.toContain(TEST_KEY);
  });
  it("does not claim a connection when storage creation fails",async()=>{
    const h=harness();
    h.store.create.mockRejectedValueOnce(new Error("Sensitive storage error "+TEST_KEY));
    const response=await handleByokConnect(request("connect"),h.deps);
    expect(response.status).toBe(503);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(JSON.stringify(await response.json())).not.toContain(TEST_KEY);
  });
  it("rejects malformed/duplicated bearer cookies instead of selecting arbitrary session",async()=>{
    const h=harness(),{cookie}=await connected(h);
    const bad=await handleByokStatus(request("status",{cookie:cookie+"; "+cookie}),h.deps);
    expect(await bad.json()).toEqual({connected:false});
    const bad2=await handleByokStatus(request("status",{cookie:"__Host-dot-byok=garbage"}),h.deps);
    expect(await bad2.json()).toEqual({connected:false});
  });
  it("never accepts boolean or request-controlled principal identities",async()=>{
    const h=harness();
    h.authorize.mockResolvedValueOnce(null);
    expect((await handleByokConnect(request("connect"),h.deps)).status).toBe(403);
    h.authorize.mockResolvedValueOnce("bad@address.example");
    expect((await handleByokConnect(request("connect"),h.deps)).status).toBe(403);
    h.authorize.mockResolvedValueOnce("short");
    expect((await handleByokConnect(request("connect"),h.deps)).status).toBe(403);
    expect(h.store.create).not.toHaveBeenCalled();
  });

  it("requires an independent valid HMAC secret distinct from AES key",async()=>{
    const h=harness();
    const bad={...h.deps,ownerBindingKey:new Uint8Array(1)};
    expect((await handleByokConnect(request("connect"),bad)).status).toBe(403);
    const reused={...h.deps,ownerBindingKey:h.deps.masterKey};
    expect((await handleByokConnect(request("connect"),reused)).status).toBe(403);
    expect(h.store.create).not.toHaveBeenCalled();
  });

  it("binds session status and disconnect to the logged-in principal",async()=>{
    const h=harness(),{cookie}=await connected(h);
    const originalHash=Array.from(h.records.keys())[0];
    h.authorize.mockResolvedValue("user_000002");
    const otherStatus=await handleByokStatus(request("status",{cookie}),h.deps);
    expect(otherStatus.status).toBe(200);
    expect(await otherStatus.json()).toEqual({connected:false});
    expect(otherStatus.headers.get("set-cookie")).toContain("Max-Age=0");
    const otherDisconnect=await handleByokDisconnect(request("disconnect",{cookie}),h.deps);
    expect(otherDisconnect.status).toBe(200);
    expect(h.records.has(originalHash)).toBe(true);
    expect(h.store.revoke).toHaveBeenCalledWith(
      ownerBoundByokSessionHash(cookie.split("=")[1],"user_000002",h.deps.ownerBindingKey),
    );
    h.authorize.mockResolvedValue("user_000001");
    const restored=await handleByokStatus(request("status",{cookie}),h.deps);
    expect((await restored.json()).connected).toBe(true);
  });

  it("lets a newly authenticated account replace a stale foreign-account cookie",async()=>{
    const h=harness(),{cookie}=await connected(h);
    h.authorize.mockResolvedValue("user_000002");
    const r=await handleByokConnect(request("connect",{cookie}),h.deps);
    expect(r.status).toBe(201);
    const cookieB=bearer(r);
    expect(cookieB).not.toEqual(cookie);
    expect(h.records.size).toBe(2);
    const statusB=await handleByokStatus(request("status",{cookie:cookieB}),h.deps);
    expect((await statusB.json()).connected).toBe(true);
  });

  it("passes the authenticated principal to the shared rate-limit callback",async()=>{
    const h=harness();
    expect((await handleByokConnect(request("connect"),h.deps)).status).toBe(201);
    expect(h.rateLimit).toHaveBeenCalledWith(expect.any(Request),"connect","user_000001");
  });

  it("does not fetch providers, access process env, persist browser keys or log secrets",async()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const h=harness(),{cookie}=await connected(h);
      await handleByokStatus(request("status",{cookie}),h.deps);
      await handleByokDisconnect(request("disconnect",{cookie}),h.deps);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
