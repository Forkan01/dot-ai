import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  BYOK_GENERATION_LEASE_MS, BYOK_REDIS_FINISH_SCRIPT,
  BYOK_REDIS_READ_SCRIPT, BYOK_REDIS_RESERVE_SCRIPT,
  BYOK_UPSTASH_ROUTE_ENABLED, ByokUpstashStore,
} from "../lib/byokUpstashStore";
import { createByokEncryptedSession } from "../lib/byokSessionCrypto";

const fakeKey = "AIzaSyntheticNeverReal_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const storeUrl="https://dot-test-123.upstash.io";
const storeToken="TEST_REDIS_TOKEN_NOT_A_REAL_CREDENTIAL_123456";
const makeRecord=()=>createByokEncryptedSession(
  {provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:fakeKey},
  randomBytes(32),1_000_000,
).record;

type RestCommand=readonly (string|number)[];
function fixture(result:unknown=null,code=200) {
  const calls: {url:string;init:RequestInit;args:RestCommand}[]=[];
  const request=vi.fn(async (input:RequestInfo|URL,init?:RequestInit):Promise<Response>=>{
    if(!init || typeof init.body!=="string") throw Error("Missing command");
    const args:RestCommand=JSON.parse(init.body);
    calls.push({url:String(input),init,args});
    return new Response(JSON.stringify({result}),{
      status:code,headers:{"content-type":"application/json"},
    });
  });
  const store=new ByokUpstashStore({restUrl:storeUrl,restToken:storeToken,request});
  return {store,calls,request};
}
const file=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("V1-R4B1 BYOK — atomic encrypted Upstash Redis store adapter (offline)",()=>{
  it("accepts only a trusted HTTPS Upstash origin and static secret token",()=>{
    for(const restUrl of [
      "https://evil.example","http://dot-test-123.upstash.io",
      "https://dot-test-123.upstash.io/evil",
      "https://dot-test-123.upstash.io/?q=1",
      "https://user:pass@dot-test-123.upstash.io/",
      "https://dot-test-123.upstash.io.evil.example",
      "https://dot-test-123.upstash.io:444/",
    ])expect(()=>new ByokUpstashStore({restUrl,restToken:storeToken})).toThrow();
    expect(()=>new ByokUpstashStore({restUrl:storeUrl,restToken:"short"})).toThrow();
  });

  it("does not execute a network request during import or construction",()=>{
    const request=vi.fn(async()=>{throw Error("No calls permitted");});
    new ByokUpstashStore({restUrl:storeUrl,restToken:storeToken,request});
    expect(request).not.toHaveBeenCalled();
    expect(BYOK_UPSTASH_ROUTE_ENABLED).toBe(false);
  });

  it("creates only an encrypted record using Redis SET NX EX with bounded TTL",async()=>{
    const {store,calls}=fixture("OK");
    const record=makeRecord();
    expect(await store.create(record,1800)).toBe(true);
    const args=calls[0].args;
    expect(args[0]).toBe("SET");
    expect(args[1]).toBe("dot:byok:v1:"+record.sessionHash);
    expect(args.slice(-3)).toEqual(["NX","EX",900]);
    expect(args[2]).not.toContain(fakeKey);
    expect(args[2]).not.toContain("apiKey");
    expect(args[2]).not.toContain("token");
  });

  it("returns false when an existing session verifier cannot be overwritten",async()=>{
    const {store}=fixture(null);
    expect(await store.create(makeRecord(),1800)).toBe(false);
  });

  it("rejects unencrypted, overly permissive and invalid session records",async()=>{
    const {store,request}=fixture("OK");
    const rec=makeRecord();
    for(const candidate of [
      {...rec,apiKey:fakeKey},
      {...rec,credential:{...rec.credential,ciphertext:fakeKey+"!"}},
      {...rec,generationsUsed:1},
      {...rec,lastUsedAtMs:rec.createdAtMs+3},
    ]){
      await expect(store.create(candidate,1800)).rejects.toThrow();
    }
    for(const ttl of [0,-1,1801,1.5]){
      await expect(store.create(rec,ttl)).rejects.toThrow();
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("looks up an encrypted session through an atomic read/expire script",async()=>{
    const rec=makeRecord();
    const {store,calls}=fixture(JSON.stringify(rec));
    const found=await store.read(rec.sessionHash,1_000_100);
    expect(found?.credential).toEqual(rec.credential);
    expect(found?.sessionHash).toBe(rec.sessionHash);
    expect(calls[0].args[0]).toBe("EVAL");
    expect(calls[0].args[1]).toBe(BYOK_REDIS_READ_SCRIPT);
    expect(calls[0].args[3]).toBe("dot:byok:v1:"+rec.sessionHash);
    expect(calls[0].args).toContain(1_800_000);
    expect(calls[0].args).toContain(900_000);
  });

  it("treats storage null as a missing, revoked, or expired session",async()=>{
    const {store}=fixture(null);
    expect(await store.read(makeRecord().sessionHash,1000000)).toBeNull();
  });

  it("rejects malformed or cross-session storage records rather than decrypting them",async()=>{
    const rec=makeRecord(),other=makeRecord();
    const {store}=fixture(JSON.stringify(rec));
    await expect(store.read(other.sessionHash,1000000)).rejects.toThrow();
    const wrong=fixture(JSON.stringify({...rec,apiKey:fakeKey}));
    // Encrypted records are the only accepted payload; added fields must
    // never be surfaced to a future route or logged.
    await expect(wrong.store.read(other.sessionHash,1000000)).rejects.toThrow();
  });

  it("atomically reserves one generation with one short lease and quota",async()=>{
    const {store,calls}=fixture("reserved");
    const rec=makeRecord();
    const result=await store.reserveGeneration(rec.sessionHash,1001000,BYOK_GENERATION_LEASE_MS);
    expect(result.status).toBe("reserved");
    if(result.status!=="reserved")throw Error("No reservation");
    expect(result.reservationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls[0].args[0]).toBe("EVAL");
    expect(calls[0].args[1]).toBe(BYOK_REDIS_RESERVE_SCRIPT);
    expect(calls[0].args).toContain(10);
    expect(calls[0].args).toContain(BYOK_GENERATION_LEASE_MS);
    expect(calls[0].args).toContain(result.reservationId);
  });

  it("recognizes busy, expired, missing and exhausted without granting reservations",async()=>{
    const rec=makeRecord();
    for(const status of ["busy","expired","missing","exhausted"]){
      const {store}=fixture(status);
      expect(await store.reserveGeneration(rec.sessionHash,1_000_000,45_000)).toEqual({status});
    }
  });

  it("rejects oversize leases or fake result statuses before any provider use",async()=>{
    const rec=makeRecord(),mock=fixture("permission_granted");
    await expect(mock.store.reserveGeneration(rec.sessionHash,1_000_000,45_000))
      .rejects.toThrow("BYOK session storage unavailable");
    await expect(mock.store.reserveGeneration(rec.sessionHash,1_000_000,61_000)).rejects.toThrow();
    await expect(mock.store.reserveGeneration("invalid",1_000_000,45_000)).rejects.toThrow();
  });

  it("releases only a matching reservation via atomic compare-and-delete",async()=>{
    const rec=makeRecord(),reservation="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
    const {store,calls}=fixture(1);
    await store.finishGeneration(rec.sessionHash,reservation);
    expect(calls[0].args[0]).toBe("EVAL");
    expect(calls[0].args[1]).toBe(BYOK_REDIS_FINISH_SCRIPT);
    expect(calls[0].args).toContain(reservation);
    await expect(store.finishGeneration(rec.sessionHash,"bad")).rejects.toThrow();
  });

  it("revokes sessions by hashed verifier, not by bearer cookie",async()=>{
    const rec=makeRecord(),{store,calls}=fixture(1);
    await store.revoke(rec.sessionHash);
    expect(calls[0].args).toEqual(["DEL","dot:byok:v1:"+rec.sessionHash]);
  });

  it("never follows redirects or accepts a non-Upstash transport endpoint",async()=>{
    const {store,calls}=fixture(null);
    const rec=makeRecord();
    await store.read(rec.sessionHash,1_000_000);
    expect(calls[0].url).toBe(storeUrl);
    expect(calls[0].init.redirect).toBe("error");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.cache).toBe("no-store");
    expect(calls[0].init.headers).toEqual({
      Authorization:"Bearer "+storeToken,
      "Content-Type":"application/json",
    });
  });

  it("sanitizes HTTP, JSON, and transport errors without secrets in error text",async()=>{
    const rec=makeRecord();
    const badHttp=fixture(null,403);
    await expect(badHttp.store.read(rec.sessionHash,1_000_000))
      .rejects.toThrow("BYOK session storage unavailable");
    const request=vi.fn(async()=>{throw Error("LEAK "+storeToken+" "+fakeKey)});
    const store=new ByokUpstashStore({restUrl:storeUrl,restToken:storeToken,request});
    try{
      await store.read(rec.sessionHash,1_000_000);
      throw Error("Expected error");
    }catch(error){
      expect(String(error)).not.toContain(storeToken);
      expect(String(error)).not.toContain(fakeKey);
    }
  });

  it("keeps quota, expiry, and lease transitions in single Redis-side EVAL scripts",()=>{
    for(const script of [BYOK_REDIS_READ_SCRIPT,BYOK_REDIS_RESERVE_SCRIPT,BYOK_REDIS_FINISH_SCRIPT]){
      expect(script).toContain('redis.call("GET",KEYS[1])');
      expect(script).toContain('redis.call("DEL",KEYS[1])');
    }
    expect(BYOK_REDIS_RESERVE_SCRIPT).toContain('rec.generationsUsed=rec.generationsUsed+1');
    expect(BYOK_REDIS_RESERVE_SCRIPT).toContain('rec.lease={id=leaseId,untilMs=now+leaseMs}');
    expect(BYOK_REDIS_RESERVE_SCRIPT).toContain('rec.lastUsedAtMs=now');
    expect(BYOK_REDIS_RESERVE_SCRIPT).toContain('redis.call("PTTL",KEYS[1])');
    expect(BYOK_REDIS_RESERVE_SCRIPT).toContain("local remain=math.min(idle,absolute-(now-rec.createdAtMs))");
    expect(BYOK_REDIS_FINISH_SCRIPT).toContain('rec.lease.id~=ARGV[1]');
  });

  it("adds no public BYOK route, provider call, environment read or client-side key persistence",()=>{
    const store=file("lib/byokUpstashStore.ts");
    expect(store).not.toContain("localStorage");
    expect(store).not.toContain("sessionStorage");
    expect(store).not.toContain("process.env");
    expect(store).not.toContain("gemini.googleapis.com");
    expect(store).not.toContain("NEXT_PUBLIC");
    expect(store).not.toContain("console.log");
  });
});
