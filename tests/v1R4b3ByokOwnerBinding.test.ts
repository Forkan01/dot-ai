import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  assertByokPrincipal, assertDistinctByokSecrets,
  createOwnerBoundByokSession, ownerBoundByokSessionHash,
} from "../lib/byokOwnerBinding";
import { generateByokSessionToken, hashByokSessionToken } from "../lib/byokSessionCrypto";

const key=()=>randomBytes(32);
const principalA="principal_000001";
const principalB="principal_000002";
const fakeKey="AIzaFAKE_TEST_NOT_REAL_ABCDEFGHIJKLMNOPQRSTUVWXYZ_1234";
const input=()=>({
  provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:fakeKey,
} as const);

describe("V1-R4B3 authenticated ownership and no-PII session binding",()=>{
  it("requires a stable non-PII server identity",()=>{
    expect(()=>assertByokPrincipal(principalA)).not.toThrow();
    for(const bad of [null,undefined,true,0,"","short",
      "name@example.org","principal/with/path","x".repeat(129),
      " principal_000001","principal_000001\n"]){
      expect(()=>assertByokPrincipal(bad)).toThrow();
    }
  });
  it("requires a separate 256-bit HMAC secret",()=>{
    const a=key(),b=key();
    expect(()=>assertDistinctByokSecrets(a,b)).not.toThrow();
    expect(()=>assertDistinctByokSecrets(a,a)).toThrow();
    expect(()=>assertDistinctByokSecrets(a,new Uint8Array(31))).toThrow();
  });
  it("derives identical verifier for same principal, cookie and owner key",()=>{
    const token=generateByokSessionToken(),secret=key();
    const a=ownerBoundByokSessionHash(token,principalA,secret);
    const b=ownerBoundByokSessionHash(token,principalA,secret);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(hashByokSessionToken(token));
  });
  it("separates two authenticated principals even with the same stolen cookie",()=>{
    const token=generateByokSessionToken(),secret=key();
    expect(ownerBoundByokSessionHash(token,principalA,secret))
      .not.toBe(ownerBoundByokSessionHash(token,principalB,secret));
  });
  it("separates two cookies from the same principal",()=>{
    const secret=key();
    expect(ownerBoundByokSessionHash(generateByokSessionToken(),principalA,secret))
      .not.toBe(ownerBoundByokSessionHash(generateByokSessionToken(),principalA,secret));
  });
  it("separates two independently rotated HMAC keys",()=>{
    const token=generateByokSessionToken();
    expect(ownerBoundByokSessionHash(token,principalA,key()))
      .not.toBe(ownerBoundByokSessionHash(token,principalA,key()));
  });
  it("rejects malformed and wrong-length cookies before HMAC",()=>{
    const secret=key();
    for(const invalid of ["","undefined","X".repeat(42),"X".repeat(44),"<script>alert(1)</script>"]){
      expect(()=>ownerBoundByokSessionHash(invalid,principalA,secret)).toThrow();
    }
  });
  it("rejects an invalid owner-key length and invalid principal",()=>{
    expect(()=>ownerBoundByokSessionHash(generateByokSessionToken(),principalA,new Uint8Array(3))).toThrow();
    expect(()=>ownerBoundByokSessionHash(generateByokSessionToken(),"x",key())).toThrow();
  });
  it("issues a session with no raw cookie or account ID in the encrypted record",()=>{
    const master=key(),owner=key();
    const result=createOwnerBoundByokSession(input(),master,owner,principalA,1000);
    const serialized=JSON.stringify(result.record);
    expect(serialized).not.toContain(fakeKey);
    expect(serialized).not.toContain(principalA);
    expect(serialized).not.toContain(result.token);
    expect(result.record.sessionHash).toBe(
      ownerBoundByokSessionHash(result.token,principalA,owner),
    );
    expect(result.record.createdAtMs).toBe(1000);
    expect(result.record.lastUsedAtMs).toBe(1000);
    expect(result.record.generationsUsed).toBe(0);
  });
  it("never persists an email, user name or principal as record fields",()=>{
    const result=createOwnerBoundByokSession(input(),key(),key(),principalA,1000);
    for(const forbidden of ["principal","ownerId","email","apiKey","token"]){
      expect(result.record).not.toHaveProperty(forbidden);
    }
    expect(result.record.credential.version).toBe(1);
  });
  it("fails closed on reused AES/HMAC secrets and malformed timestamps",()=>{
    const same=key();
    expect(()=>createOwnerBoundByokSession(input(),same,same,principalA,1000)).toThrow();
    expect(()=>createOwnerBoundByokSession(input(),key(),key(),principalA,-1)).toThrow();
    expect(()=>createOwnerBoundByokSession(input(),key(),key(),principalA,1.5)).toThrow();
  });
  it("fails closed on invalid provider or model rather than minting a cookie",()=>{
    expect(()=>createOwnerBoundByokSession(
      {...input(),model:"not-approved"} as never,key(),key(),principalA,1000,
    )).toThrow();
  });
  it("does not contact a provider or session store during token issuance",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      createOwnerBoundByokSession(input(),key(),key(),principalA,1000);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
