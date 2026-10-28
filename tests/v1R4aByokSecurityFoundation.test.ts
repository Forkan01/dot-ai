import { describe,expect,it,vi } from "vitest";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BYOK_POLICY,BYOK_COOKIE,assertByokSameOrigin,
  byokSessionState,validateByokConnectInput,validateByokTopic,
} from "../lib/byokPolicy";
import {
  BYOK_MASTER_KEY_BYTES,createByokEncryptedSession,
  encryptByokCredential,generateByokSessionToken,
  hashByokSessionToken,inspectByokEncryptedSession,byokRemainingTtlSeconds,
} from "../lib/byokSessionCrypto";

const secret = "AIzaFakeGeneratedTestKey_ABCDEFGHIJKLMNOPQRSTUVWXYZ_123456";
const key=()=>randomBytes(BYOK_MASTER_KEY_BYTES);
const input=()=>({provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:secret} as const);
const issue=(now=1000000)=>createByokEncryptedSession(input(),key(),now);
const src=(file:string)=>readFileSync(resolve(process.cwd(),file),"utf8");

describe("V1-R4A BYOK — security policy and encrypted session foundation",()=>{
  it("starts with exactly one provider and one named non-arbitrary model",()=>{
    const p=validateByokConnectInput(input());
    expect(p.provider).toBe("gemini");
    expect(p.model).toBe("gemini-3.5-flash-lite");
    expect(()=>validateByokConnectInput({...input(),provider:"openai"})).toThrow();
    expect(()=>validateByokConnectInput({...input(),model:"gemini-expensive-auto"})).toThrow();
  });
  it("rejects attacker-supplied endpoints, IDs, computed properties and inherited records",()=>{
    expect(()=>validateByokConnectInput({...input(),baseUrl:"https://evil.test"})).toThrow();
    expect(()=>validateByokConnectInput({...input(),callback:"http://localhost"})).toThrow();
    expect(()=>validateByokConnectInput(Object.assign(Object.create({admin:true}) as object,input()))).toThrow();
    const accessor=Object.defineProperty({...input()},"apiKey",{get(){return secret},enumerable:true});
    expect(()=>validateByokConnectInput(accessor)).toThrow();
  });
  it("rejects blank, embedded whitespace, markup and oversized credential shapes",()=>{
    for(const bad of ["","short"," test string with space","X".repeat(257),secret+"\n","<script>"+"a".repeat(25)]){
      expect(()=>validateByokConnectInput({...input(),apiKey:bad})).toThrow();
    }
  });
  it("enforces 30-minute absolute and 15-minute idle expiration",()=>{
    const createdAtMs=5_000_000;
    const session={createdAtMs,lastUsedAtMs:createdAtMs,generationsUsed:0};
    expect(BYOK_POLICY.absoluteLifetimeMs).toBe(30*60*1000);
    expect(BYOK_POLICY.idleLifetimeMs).toBe(15*60*1000);
    expect(byokSessionState(session,createdAtMs+15*60*1000-1)).toBe("active");
    expect(byokSessionState(session,createdAtMs+15*60*1000)).toBe("idle-expired");
    expect(byokSessionState({...session,lastUsedAtMs:createdAtMs+20*60*1000},createdAtMs+30*60*1000)).toBe("absolute-expired");
  });
  it("does not let repeated activity extend the absolute timeout",()=>{
    const s={createdAtMs:1000,lastUsedAtMs:1000+29*60*1000,generationsUsed:1};
    expect(byokSessionState(s,1000+29*60*1000+1)).toBe("active");
    expect(byokSessionState(s,1000+30*60*1000)).toBe("absolute-expired");
  });
  it("bounds total generation usage and rejects inconsistent clock data",()=>{
    const now=5_000;
    expect(byokSessionState({createdAtMs:0,lastUsedAtMs:0,generationsUsed:BYOK_POLICY.maxGenerationsPerSession},now)).toBe("exhausted");
    for(const clock of [
      {createdAtMs:0,lastUsedAtMs:9000,generationsUsed:0},
      {createdAtMs:-1,lastUsedAtMs:0,generationsUsed:0},
      {createdAtMs:0,lastUsedAtMs:0,generationsUsed:-1},
    ])expect(()=>byokSessionState(clock,now)).toThrow();
  });
  it("requires a strict host-only secure HTTP-only cookie configuration",()=>{
    expect(BYOK_COOKIE).toEqual({name:"__Host-dot-byok",httpOnly:true,secure:true,sameSite:"strict",path:"/"});
    expect(BYOK_COOKIE).not.toHaveProperty("domain");
    expect(BYOK_COOKIE).not.toHaveProperty("maxAge");
    expect(BYOK_COOKIE).not.toHaveProperty("value");
  });
  it("accepts exactly the trusted HTTPS origin and rejects cross-site dispatch",()=>{
    expect(()=>assertByokSameOrigin("https://dot.example","https://dot.example","same-origin")).not.toThrow();
    expect(()=>assertByokSameOrigin("https://dot.example","https://dot.example",null)).not.toThrow();
    expect(()=>assertByokSameOrigin("https://evil.example","https://dot.example",null)).toThrow();
    expect(()=>assertByokSameOrigin(null,"https://dot.example",null)).toThrow();
    expect(()=>assertByokSameOrigin("https://dot.example","https://dot.example","cross-site")).toThrow();
    expect(()=>assertByokSameOrigin("http://dot.example","http://dot.example","same-origin")).toThrow();
  });
  it("accepts safe short educational prompts but rejects markup and controls",()=>{
    expect(validateByokTopic("How do bicycle brakes work?")).toContain("brakes");
    for(const x of ["","photos"," photosynthesis","<img onload=1>","photosynthesis\nrun","x".repeat(121)]){
      expect(()=>validateByokTopic(x)).toThrow();
    }
  });
  it("creates unique random 256-bit opaque tokens stored as hashes only",()=>{
    const a=generateByokSessionToken(),b=generateByokSessionToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashByokSessionToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashByokSessionToken(a)).not.toBe(a);
    for(const bad of ["","not-a-cookie","key."+secret,a+"1"])
      expect(()=>hashByokSessionToken(bad)).toThrow();
  });
  it("encrypts secret in an authenticated AES-256-GCM envelope with different random IVs",()=>{
    const master=key(),hash=hashByokSessionToken(generateByokSessionToken());
    const a=encryptByokCredential(secret,master,hash,"gemini","gemini-3.5-flash-lite");
    const b=encryptByokCredential(secret,master,hash,"gemini","gemini-3.5-flash-lite");
    expect(a.version).toBe(1);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(secret);
    expect(JSON.stringify(a)).not.toContain(secret);
    expect(a.tag).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });
  it("issues a detached cookie token and an encrypted verifier-only storage record",()=>{
    const master=key();
    const {token,record}=createByokEncryptedSession(input(),master,1000);
    expect(record.sessionHash).toBe(hashByokSessionToken(token));
    expect(record).not.toHaveProperty("token");
    expect(JSON.stringify(record)).not.toContain(token);
    expect(JSON.stringify(record)).not.toContain(secret);
    expect(record.generationsUsed).toBe(0);
    expect(record.createdAtMs).toBe(1000);
  });
  it("can recover a secret only for the matching unexpired session and encryption key",()=>{
    const master=key(),issued=createByokEncryptedSession(input(),master,1000);
    expect(inspectByokEncryptedSession(issued.token,issued.record,master,2000))
      .toEqual({provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:secret});
    expect(()=>inspectByokEncryptedSession(issued.token,issued.record,master,1000+900000)).toThrow();
  });
  it("rejects a different bearer token, encrypted key, GCM tag or session binding",()=>{
    const master=key(),issued=createByokEncryptedSession(input(),master,1000);
    const other=generateByokSessionToken();
    expect(()=>inspectByokEncryptedSession(other,issued.record,master,2000)).toThrow();
    expect(()=>inspectByokEncryptedSession(issued.token,issued.record,key(),2000)).toThrow();
    const tag=issued.record.credential.tag;
    const tamperedTag=(tag[0]==="A"?"B":"A")+tag.slice(1);
    const badTag={...issued.record,credential:{...issued.record.credential,tag:tamperedTag}};
    expect(()=>inspectByokEncryptedSession(issued.token,badTag,master,2000)).toThrow();
    const badIv={...issued.record,credential:{...issued.record.credential,iv:"bad"}};
    expect(()=>inspectByokEncryptedSession(issued.token,badIv,master,2000)).toThrow();
    const badHash={...issued.record,sessionHash:hashByokSessionToken(other)};
    expect(()=>inspectByokEncryptedSession(issued.token,badHash,master,2000)).toThrow();
  });
  it("never discloses the secret in thrown crypto errors",()=>{
    const master=key(),issued=createByokEncryptedSession(input(),master,1000);
    try {
      inspectByokEncryptedSession(issued.token,issued.record,key(),2000);
      throw Error("Expected invalid envelope");
    }catch(err){
      expect(String(err)).not.toContain(secret);
    }
  });
  it("computes a bounded TTL without renewing the absolute expiry",()=>{
    expect(byokRemainingTtlSeconds(1000,1000)).toBe(1800);
    expect(byokRemainingTtlSeconds(1000,1001)).toBe(1800);
    expect(byokRemainingTtlSeconds(1000,1000+30*60*1000)).toBe(0);
    expect(byokRemainingTtlSeconds(1000,1000+50*60*1000)).toBe(0);
    expect(()=>byokRemainingTtlSeconds(1000,999)).toThrow();
  });
  it("has no live HTTP routes, network calls or client-side key storage",()=>{
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    try {
      const issued=issue();
      expect(issued.record.credential.ciphertext.length).toBeGreaterThan(1);
      expect(fetchSpy).not.toHaveBeenCalled();
    }finally{fetchSpy.mockRestore();}
    for(const file of ["lib/byokPolicy.ts","lib/byokSessionCrypto.ts"]){
      const source=src(file);
      for(const banned of ["fetch(","localStorage","sessionStorage","process.env","dangerouslySetInnerHTML","console.log"]){
        expect(source).not.toContain(banned);
      }
    }
  });
});
