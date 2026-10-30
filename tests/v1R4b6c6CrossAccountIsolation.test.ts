import { randomBytes } from "node:crypto";
import { describe,expect,it,vi } from "vitest";
import { makeDotBetterAuthSessionVerifier } from "../lib/dotBetterAuthSessionProof";
import { makeByokTrustedAuthorize } from "../lib/byokTrustedAuth";
import {
  handleByokConnect,handleByokStatus,handleByokDisconnect,
  type ByokHttpDependencies,
} from "../lib/byokHttpContract";
import type { ByokEncryptedSessionRecord } from "../lib/byokSessionCrypto";
import type { ByokEncryptedSessionStore } from "../lib/byokStoreContract";

const ORIGIN="https://dot.example";
const ISSUER="https://dot-auth.internal.invalid";
const NOW=1_900_000_000_000;
const SYNTHETIC_KEY="AIzaSyntheticTestOnly_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const key=()=>randomBytes(32);

function request(
  action:"connect"|"status"|"disconnect",
  identity:"a"|"b",
  byokCookie?:string,
  extras:Record<string,string>={},
):Request {
  const method=action==="status"?"GET":"POST";
  const headers=new Headers({
    Host:"dot.example",
    "Sec-Fetch-Site":"same-origin",
    Cookie:"synthetic-login="+identity+(byokCookie?"; "+byokCookie:""),
    ...extras,
  });
  if(method==="POST")headers.set("Origin",ORIGIN);
  if(action==="connect")headers.set("Content-Type","application/json");
  return new Request(ORIGIN+"/api/byok/"+action,{
    method,headers,
    body:action==="connect"?JSON.stringify({
      provider:"gemini",
      model:"gemini-3.5-flash-lite",
      apiKey:SYNTHETIC_KEY,
    }):undefined,
  });
}

function byokCookie(response:Response):string {
  const header=response.headers.get("set-cookie")??"";
  const match=header.match(/__Host-dot-byok=([A-Za-z0-9_-]{43})/);
  if(!match)throw Error("Synthetic BYOK cookie not issued");
  return "__Host-dot-byok="+match[1];
}

function fixture() {
  let backendOutage=false, invalidSession=false, expiredA=false;
  const revoked=new Set<string>();
  const records=new Map<string,ByokEncryptedSessionRecord>();
  const getSession=vi.fn(async(headers:Headers)=>{
    if(backendOutage)throw Error("SYNTHETIC_DB_SECRET_CANNOT_LEAK");
    const cookie=headers.get("cookie")??"";
    const match=cookie.match(/(?:^|;\s*)synthetic-login=([ab])(?:;|$)/);
    const identity=match?.[1]??"";
    if(!identity || revoked.has(identity))return null;
    const userId=identity==="a"?"user_R4B6C6_A_123":"user_R4B6C6_B_789";
    return {
      user:{id:userId,email:"SYNTHETIC_ONLY@example.invalid"},
      session:{
        id:"session_R4B6C6_"+identity+"_123",
        userId:invalidSession?"some_other_user":userId,
        createdAt:new Date(NOW-1000),
        expiresAt:new Date(expiredA&&identity==="a"?NOW-1:NOW+12*60*60_000),
      },
    };
  });
  const verifyHostSession=makeDotBetterAuthSessionVerifier({
    issuer:ISSUER,principalKey:key(),getSession,clock:()=>NOW,
  });
  const authorize=makeByokTrustedAuthorize({
    expectedIssuer:ISSUER,verifyHostSession,clock:()=>NOW,
  });
  const store={
    create:vi.fn(async(record:ByokEncryptedSessionRecord,ttl:number)=>{
      if(ttl<=0 || records.has(record.sessionHash))return false;
      records.set(record.sessionHash,record);return true;
    }),
    read:vi.fn(async(hash:string)=>records.get(hash)??null),
    revoke:vi.fn(async(hash:string)=>{records.delete(hash);}),
    reserveGeneration:vi.fn(async()=>({status:"missing" as const})),
    finishGeneration:vi.fn(async()=>{}),
  } satisfies ByokEncryptedSessionStore;
  const rateLimit=vi.fn(async()=>true);
  const deps:ByokHttpDependencies={
    enabled:true,trustedOrigin:ORIGIN,
    masterKey:key(),ownerBindingKey:key(),
    store,authorize,rateLimit,clock:()=>NOW,
  };
  return {
    deps,records,store,rateLimit,getSession,revoked,
    setOutage:(value:boolean)=>{backendOutage=value;},
    setInvalid:(value:boolean)=>{invalidSession=value;},
    setExpiredA:(value:boolean)=>{expiredA=value;},
  };
}

describe("R4B6C6 synthetic Better Auth -> BYOK HTTP owner isolation",()=>{
  it("user B with a copied A BYOK cookie cannot read or revoke A's encrypted record",async()=>{
    const f=fixture();
    const create=await handleByokConnect(request("connect","a"),f.deps);
    expect(create.status).toBe(201);
    const stolen=byokCookie(create);
    expect(f.records.size).toBe(1);
    expect((await (await handleByokStatus(request("status","b",stolen),f.deps)).json()))
      .toEqual({connected:false});
    expect((await handleByokDisconnect(request("disconnect","b",stolen),f.deps)).status)
      .toBe(200);
    expect(f.records.size).toBe(1);
    expect((await (await handleByokStatus(request("status","a",stolen),f.deps)).json())
      .connected).toBe(true);
  });

  it("two valid users have independent encrypted BYOK records",async()=>{
    const f=fixture();
    const a=byokCookie(await handleByokConnect(request("connect","a"),f.deps));
    const b=byokCookie(await handleByokConnect(request("connect","b"),f.deps));
    expect(f.records.size).toBe(2);
    expect((await (await handleByokStatus(request("status","a",a),f.deps)).json())
      .connected).toBe(true);
    expect((await (await handleByokStatus(request("status","b",b),f.deps)).json())
      .connected).toBe(true);
    expect((await (await handleByokStatus(request("status","a",b),f.deps)).json()))
      .toEqual({connected:false});
    expect((await (await handleByokStatus(request("status","b",a),f.deps)).json()))
      .toEqual({connected:false});
  });

  it("logout invalidates A's server authorization before any quota or store use",async()=>{
    const f=fixture();
    const a=byokCookie(await handleByokConnect(request("connect","a"),f.deps));
    const b=byokCookie(await handleByokConnect(request("connect","b"),f.deps));
    const before=f.rateLimit.mock.calls.length;
    const reads=f.store.read.mock.calls.length;
    f.revoked.add("a");
    expect((await handleByokStatus(request("status","a",a),f.deps)).status)
      .toBe(403);
    expect(f.rateLimit.mock.calls.length).toBe(before);
    expect(f.store.read.mock.calls.length).toBe(reads);
    expect((await (await handleByokStatus(request("status","b",b),f.deps)).json())
      .connected).toBe(true);
    expect(f.getSession).toHaveBeenCalled();
  });

  it("a database outage denies authorization instead of reusing a prior proof",async()=>{
    const f=fixture();
    const a=byokCookie(await handleByokConnect(request("connect","a"),f.deps));
    f.setOutage(true);
    const before=f.rateLimit.mock.calls.length;
    const result=await handleByokStatus(request("status","a",a),f.deps);
    expect(result.status).toBe(403);
    expect(f.rateLimit.mock.calls.length).toBe(before);
    expect(JSON.stringify(await result.json())).not.toContain("SYNTHETIC_DB_SECRET");
    expect(f.records.size).toBe(1);
  });

  it("an expired login cannot read a still-live synthetic BYOK record",async()=>{
    const f=fixture();
    const a=byokCookie(await handleByokConnect(request("connect","a"),f.deps));
    f.setExpiredA(true);
    expect((await handleByokStatus(request("status","a",a),f.deps)).status)
      .toBe(403);
  });

  it("a mismatched SQL userId cannot gain BYOK authorization",async()=>{
    const f=fixture();
    f.setInvalid(true);
    expect((await handleByokConnect(request("connect","a"),f.deps)).status)
      .toBe(403);
    expect(f.records.size).toBe(0);
    expect(f.rateLimit).not.toHaveBeenCalled();
  });

  it("forged X-User and X-Forwarded-User headers cannot change server identity",async()=>{
    const f=fixture();
    const a=byokCookie(await handleByokConnect(request("connect","a"),f.deps));
    const result=await handleByokStatus(request("status","b",a,{
      "X-User":"user_R4B6C6_A_123",
      "X-Forwarded-User":"user_R4B6C6_A_123",
      "X-Forwarded-For":"127.0.0.1",
    }),f.deps);
    expect(await result.json()).toEqual({connected:false});
  });

  it("uses synthetic keys only and never accesses Gemini, Neon, or Redis",async()=>{
    const f=fixture();
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      await handleByokConnect(request("connect","a"),f.deps);
      expect(spy).not.toHaveBeenCalled();
      const data=JSON.stringify([...f.records.values()]);
      expect(data).not.toContain(SYNTHETIC_KEY);
      expect(data).not.toContain("SYNTHETIC_ONLY@example.invalid");
    }finally {
      spy.mockRestore();
    }
  });
});
