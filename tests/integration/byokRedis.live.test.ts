/**
 * R4B5 OPT-IN INTEGRATION TESTS — NEVER RUN AGAINST PRODUCTION REDIS.
 *
 * This test touches a real dedicated scratch Upstash Redis database and
 * creates only synthetic records/keys. It NEVER sends a Gemini request or
 * accepts an actual provider credential.
 *
 * Invoke only: npm run test:byok:redis
 * after setting DOT_BYOK_REDIS_LIVE_TEST=YES_SYNTHETIC_ONLY plus the standard
 * UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN environment variables.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll,beforeAll,describe,expect,it } from "vitest";
import { ByokUpstashStore,BYOK_GENERATION_LEASE_MS } from "../../lib/byokUpstashStore";
import { ByokSharedAbuseGate } from "../../lib/byokSharedAbuseGate";
import { createOwnerBoundByokSession,ownerBoundByokSessionHash } from "../../lib/byokOwnerBinding";

let store:ByokUpstashStore;
let limiter:ByokSharedAbuseGate;
let endpoint:string;
let token:string;
const hashes=new Set<string>();
const master=randomBytes(32);
const ownerSecret=randomBytes(32);
const fingerprintSecret=randomBytes(32);

function must(flag:boolean,code:string):void {
  if(!flag)throw new Error("BYOK live Redis test configuration refused: "+code);
}

beforeAll(()=>{
  must(process.env.DOT_BYOK_REDIS_LIVE_TEST==="YES_SYNTHETIC_ONLY","explicit opt-in missing");
  endpoint=process.env.UPSTASH_REDIS_REST_URL??"";
  token=process.env.UPSTASH_REDIS_REST_TOKEN??"";
  must(endpoint.length>0 && token.length>0,"dedicated test database environment missing");
  // Both constructors fail closed on invalid origins and credentials.
  store=new ByokUpstashStore({restUrl:endpoint,restToken:token});
  limiter=new ByokSharedAbuseGate({
    restUrl:endpoint,restToken:token,fingerprintKey:fingerprintSecret,
  });
});

afterAll(async()=>{
  // Only delete synthetic session keys we created. Never FLUSHDB, KEYS,
  // SCAN or wildcard-delete. An existing user key is NEVER overwritten.
  if(store){
    await Promise.allSettled([...hashes].map(hash=>store.revoke(hash)));
  }
});

function newSession() {
  const principal="testuser_"+randomUUID().replaceAll("-","");
  const fakeKey="AIzaSyntheticTestOnly_"+randomBytes(20).toString("hex");
  const issued=createOwnerBoundByokSession({
    provider:"gemini",model:"gemini-3.5-flash-lite",apiKey:fakeKey,
  },master,ownerSecret,principal,Date.now());
  hashes.add(issued.record.sessionHash);
  return {...issued,principal};
}

async function created() {
  const session=newSession();
  expect(await store.create(session.record,1800)).toBe(true);
  return session;
}

/** Reads a numeric Redis metadata field only; never fetches session data. */
async function metadata(command:"PTTL",hash:string):Promise<number> {
  const response=await fetch(endpoint,{
    method:"POST",cache:"no-store",redirect:"error",
    headers:{
      Authorization:"Bearer "+token,
      "Content-Type":"application/json",
    },
    body:JSON.stringify([command,"dot:byok:v1:"+hash]),
    signal:AbortSignal.timeout(6000),
  });
  if(!response.ok)throw new Error("BYOK scratch Redis metadata request failed");
  const json:unknown=await response.json();
  if(!json || typeof json!=="object" ||
    !Object.hasOwn(json,"result") || Object.hasOwn(json,"error"))
    throw new Error("BYOK scratch Redis metadata response invalid");
  const result=(json as {result:unknown}).result;
  if(typeof result!=="number" || !Number.isSafeInteger(result))
    throw new Error("BYOK scratch Redis TTL response invalid");
  return result;
}

describe("R4B5 REAL scratch Redis integration — synthetic credentials only",()=>{
  it("supports encrypted write, safe read, NX conflict, owner isolation and revoke",async()=>{
    const session=await created();
    const original=await store.read(session.record.sessionHash,Date.now());
    expect(original?.credential).toEqual(session.record.credential);
    expect(original?.sessionHash).toBe(session.record.sessionHash);
    expect(original).not.toHaveProperty("apiKey");
    expect(await store.create(session.record,1800)).toBe(false);
    const otherAccount=ownerBoundByokSessionHash(
      session.token,"testuser_otheraccount0001",ownerSecret,
    );
    expect(otherAccount).not.toBe(session.record.sessionHash);
    expect(await store.read(otherAccount,Date.now())).toBeNull();
    await store.revoke(session.record.sessionHash);
    hashes.delete(session.record.sessionHash);
    expect(await store.read(session.record.sessionHash,Date.now())).toBeNull();
  });

  it("physically sets idle TTL <= 15 minutes and enforces idle expiry",async()=>{
    const session=await created();
    const ttl=await metadata("PTTL",session.record.sessionHash);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(900_000);
    const expired=await store.read(
      session.record.sessionHash,session.record.createdAtMs+900_000,
    );
    expect(expired).toBeNull();
    expect(await metadata("PTTL",session.record.sessionHash)).toBe(-2);
  });

  it("enforces one in-flight lease with real parallel EVAL operations",async()=>{
    const session=await created();
    const timestamp=Date.now();
    const contenders=await Promise.all(Array.from({length:8},()=>store.reserveGeneration(
      session.record.sessionHash,timestamp,BYOK_GENERATION_LEASE_MS,
    )));
    const winner=contenders.filter(x=>x.status==="reserved");
    expect(winner).toHaveLength(1);
    expect(contenders.filter(x=>x.status==="busy")).toHaveLength(7);
    if(winner[0].status!=="reserved")throw Error("BYOK scratch lease claim missing");
    // Wrong claimant cannot unlock someone else's active lease.
    await store.finishGeneration(session.record.sessionHash,randomUUID());
    expect((await store.reserveGeneration(
      session.record.sessionHash,Date.now(),BYOK_GENERATION_LEASE_MS,
    )).status).toBe("busy");
    await store.finishGeneration(session.record.sessionHash,winner[0].reservationId);
    const next=await store.reserveGeneration(
      session.record.sessionHash,Date.now(),BYOK_GENERATION_LEASE_MS,
    );
    expect(next.status).toBe("reserved");
    if(next.status==="reserved")await store.finishGeneration(session.record.sessionHash,next.reservationId);
    const result=await store.read(session.record.sessionHash,Date.now());
    expect(result?.generationsUsed).toBe(2);
  });

  it("does not grant more than 10 generations on a Redis-backed session",async()=>{
    const session=await created();
    for(let i=0;i<10;i++){
      const claim=await store.reserveGeneration(
        session.record.sessionHash,Date.now(),BYOK_GENERATION_LEASE_MS,
      );
      expect(claim.status).toBe("reserved");
      if(claim.status!=="reserved")break;
      await store.finishGeneration(session.record.sessionHash,claim.reservationId);
    }
    expect((await store.reserveGeneration(
      session.record.sessionHash,Date.now(),BYOK_GENERATION_LEASE_MS,
    )).status).toBe("exhausted");
    expect((await store.read(session.record.sessionHash,Date.now()))?.generationsUsed).toBe(10);
  });

  it("enforces a 30-minute absolute deadline even if storage still has TTL",async()=>{
    const session=await created();
    // Simulate legitimate activity at 14m and 28m; neither renews the
    // original 30m absolute deadline (and both stay below 15m idle).
    for(const elapsed of [14*60_000,28*60_000]){
      const refresh=await store.reserveGeneration(
        session.record.sessionHash,session.record.createdAtMs+elapsed,
        BYOK_GENERATION_LEASE_MS,
      );
      expect(refresh.status).toBe("reserved");
      if(refresh.status==="reserved")await store.finishGeneration(
        session.record.sessionHash,refresh.reservationId,
      );
    }
    const nearEnd=session.record.createdAtMs+29*60_000;
    const claim=await store.reserveGeneration(
      session.record.sessionHash,nearEnd,BYOK_GENERATION_LEASE_MS,
    );
    // Still inside the hard limit; this simulates advanced SERVER time.
    expect(claim.status).toBe("reserved");
    if(claim.status==="reserved")await store.finishGeneration(
      session.record.sessionHash,claim.reservationId,
    );
    const ttl=await metadata("PTTL",session.record.sessionHash);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60_000);
    expect(await store.read(
      session.record.sessionHash,session.record.createdAtMs+30*60_000,
    )).toBeNull();
  });

  it("enforces per-account connect quota under genuine Redis concurrency",async()=>{
    const unique=randomUUID().replaceAll("-","");
    const principal="testuser_"+unique;
    const network="net_testnet_"+unique;
    const simultaneous=await Promise.all(
      Array.from({length:9},()=>limiter.consume("connect",principal,network,Date.now())),
    );
    expect(simultaneous.filter(Boolean)).toHaveLength(5);
    expect(simultaneous.filter(x=>!x)).toHaveLength(4);
    expect(await limiter.consume("connect",principal,network,Date.now())).toBe(false);
  });
});
