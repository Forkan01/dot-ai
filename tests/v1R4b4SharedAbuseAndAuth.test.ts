import { randomBytes } from "node:crypto";
import { describe,expect,it,vi } from "vitest";
import {
  BYOK_ABUSE_GATE_LIVE, BYOK_ABUSE_LIMITS, BYOK_ATOMIC_LIMIT_SCRIPT,
  ByokSharedAbuseGate, assertTrustedNetworkRef, makeByokRateLimitGate,
} from "../lib/byokSharedAbuseGate";
import {
  BYOK_HOST_IDENTITY_LIVE,makeByokTrustedAuthorize,
  type ByokVerifiedHostSession,
} from "../lib/byokTrustedAuth";

const url="https://dot-limiter-123.upstash.io";
const token="SYNTHETIC_TEST_REDIS_TOKEN_NOT_REAL";
const principal="user_000001";
const network="net_trustedhostfingerprint_000001";
const now=1_900_000_000_000;
const key=()=>randomBytes(32);

function mockGateway(result:unknown=1,status=200){
  const calls:{url:string;init:RequestInit;body:unknown[]}[]=[];
  const request=vi.fn(async(uri:RequestInfo|URL,init?:RequestInit)=>{
    if(!init || typeof init.body!=="string")throw Error("Unexpected request");
    calls.push({url:String(uri),init,body:JSON.parse(init.body) as unknown[]});
    return new Response(JSON.stringify({result}),{status});
  });
  const limiter=new ByokSharedAbuseGate({
    restUrl:url,restToken:token,fingerprintKey:key(),request,
  });
  return {limiter,request,calls};
}
const hostRequest=()=>new Request("https://dot.example/api/byok/connect",{
  method:"POST",
  headers:{
    Host:"dot.example",
    "X-User":"admin",
    "X-Forwarded-For":"1.1.1.1",
  },
});
function authenticated(override:Partial<ByokVerifiedHostSession>={}):ByokVerifiedHostSession{
  return {
    authenticated:true,subject:principal,issuer:"https://auth.example",
    audience:"dot-byok",issuedAtMs:now-1000,expiresAtMs:now+100000,
    ...override,
  };
}

describe("V1-R4B4 shared abuse limiter (offline commands only)",()=>{
  it("does not install production routes or initialize credentials",()=>{
    expect(BYOK_ABUSE_GATE_LIVE).toBe(false);
    expect(BYOK_HOST_IDENTITY_LIVE).toBe(false);
    const x=mockGateway();
    expect(x.request).not.toHaveBeenCalled();
  });
  it("defines bounded per-account, network and global quotas for every action",()=>{
    expect(Object.keys(BYOK_ABUSE_LIMITS).sort()).toEqual(["connect","disconnect","status"]);
    expect(BYOK_ABUSE_LIMITS.connect).toEqual({
      windowMs:900000,account:5,network:20,global:500,
    });
    for(const limits of Object.values(BYOK_ABUSE_LIMITS)){
      expect(limits.account).toBeGreaterThan(0);
      expect(limits.network).toBeGreaterThan(limits.account);
      expect(limits.global).toBeGreaterThan(limits.network);
    }
  });
  it("uses a single atomic EVAL with three namespace-isolated counters",async()=>{
    const x=mockGateway(1);
    expect(await x.limiter.consume("connect",principal,network,now)).toBe(true);
    const cmd=x.calls[0].body;
    expect(cmd.slice(0,3)).toEqual(["EVAL",BYOK_ATOMIC_LIMIT_SCRIPT,3]);
    expect(cmd).toContain(5);
    expect(cmd).toContain(20);
    expect(cmd).toContain(500);
    expect(cmd).toContain(905000);
    expect(String(cmd[3])).toMatch(/^dot:byok:abuse:v1:connect:\d+:a:[0-9a-f]{64}$/);
    expect(String(cmd[4])).toMatch(/^dot:byok:abuse:v1:connect:\d+:n:[0-9a-f]{64}$/);
    expect(String(cmd[5])).toMatch(/^dot:byok:abuse:v1:connect:\d+:g$/);
  });
  it("never places principal or trusted network identity in Redis key names",async()=>{
    const x=mockGateway();
    await x.limiter.consume("connect",principal,network,now);
    const wire=JSON.stringify(x.calls[0].body);
    expect(wire).not.toContain(principal);
    expect(wire).not.toContain(network);
  });
  it("uses distinct quota windows for connect, status and disconnect",async()=>{
    const x=mockGateway();
    for(const action of ["connect","status","disconnect"] as const){
      await x.limiter.consume(action,principal,network,now);
    }
    expect(x.calls).toHaveLength(3);
    expect(x.calls[0].body[3]).not.toEqual(x.calls[1].body[3]);
    expect(x.calls[0].body[5]).not.toEqual(x.calls[2].body[5]);
  });
  it("creates fresh keys at fixed time-window boundaries",async()=>{
    const x=mockGateway();
    const boundary=15*60000;
    await x.limiter.consume("connect",principal,network,boundary-1);
    await x.limiter.consume("connect",principal,network,boundary);
    expect(x.calls[0].body[3]).not.toEqual(x.calls[1].body[3]);
  });
  it("returns false when account, network or global quota is exhausted",async()=>{
    const x=mockGateway(0);
    expect(await x.limiter.consume("connect",principal,network,now)).toBe(false);
  });
  it("all three counter checks run before the first increment",()=>{
    expect(BYOK_ATOMIC_LIMIT_SCRIPT).toContain("account>=tonumber(ARGV[1])");
    expect(BYOK_ATOMIC_LIMIT_SCRIPT).toContain("network>=tonumber(ARGV[2])");
    expect(BYOK_ATOMIC_LIMIT_SCRIPT).toContain("globalCount>=tonumber(ARGV[3])");
    expect(BYOK_ATOMIC_LIMIT_SCRIPT.indexOf("return 0"))
      .toBeLessThan(BYOK_ATOMIC_LIMIT_SCRIPT.indexOf('redis.call("INCR"'));
    expect(BYOK_ATOMIC_LIMIT_SCRIPT).toContain('redis.call("PEXPIRE",KEYS[i]');
  });
  it("rejects arbitrary endpoints including HTTP, credentials and port overrides",()=>{
    for(const bad of [
      "http://dot-limiter-123.upstash.io",
      "https://evil.example",
      "https://dot-limiter-123.upstash.io.evil.example",
      "https://u:p@dot-limiter-123.upstash.io/",
      "https://dot-limiter-123.upstash.io:1234/",
      "https://dot-limiter-123.upstash.io/private",
    ])expect(()=>new ByokSharedAbuseGate({
      restUrl:bad,restToken:token,fingerprintKey:key(),
    })).toThrow();
  });
  it("rejects missing Redis tokens and wrong-length fingerprint secrets",()=>{
    expect(()=>new ByokSharedAbuseGate({
      restUrl:url,restToken:"short",fingerprintKey:key(),
    })).toThrow();
    expect(()=>new ByokSharedAbuseGate({
      restUrl:url,restToken:token,fingerprintKey:new Uint8Array(16),
    })).toThrow();
  });
  it("rejects malformed principal, network and clock before dispatch",async()=>{
    const x=mockGateway();
    for(const bad of ["notTrusted", "net_short", "net_foo@example.com"]){
      expect(()=>assertTrustedNetworkRef(bad)).toThrow();
    }
    await expect(x.limiter.consume("connect","user@evil",network,now)).rejects.toThrow();
    await expect(x.limiter.consume("connect",principal,"1.1.1.1",now)).rejects.toThrow();
    await expect(x.limiter.consume("connect",principal,network,-1)).rejects.toThrow();
    await expect(x.limiter.consume("bad" as never,principal,network,now)).rejects.toThrow();
    expect(x.request).not.toHaveBeenCalled();
  });
  it("rejects Redis errors, 503s, malformed bodies, and unexpected results",async()=>{
    for(const result of [null,"OK",true,2,-1]){
      const x=mockGateway(result);
      await expect(x.limiter.consume("status",principal,network,now))
        .rejects.toThrow("BYOK abuse limiter unavailable");
    }
    const x=mockGateway(1,503);
    await expect(x.limiter.consume("status",principal,network,now))
      .rejects.toThrow("BYOK abuse limiter unavailable");
  });
  it("never follows redirects, sends only POST, and avoids caching",async()=>{
    const x=mockGateway(1);
    await x.limiter.consume("status",principal,network,now);
    expect(x.calls[0].url).toBe(url);
    expect(x.calls[0].init.redirect).toBe("error");
    expect(x.calls[0].init.method).toBe("POST");
    expect(x.calls[0].init.cache).toBe("no-store");
  });
  it("sanitizes secret-bearing network or Redis errors",async()=>{
    const request=vi.fn(async()=>{throw Error("LEAK "+token+" "+principal+" "+network);});
    const limiter=new ByokSharedAbuseGate({
      restUrl:url,restToken:token,fingerprintKey:key(),request,
    });
    try {
      await limiter.consume("connect",principal,network,now);
      throw Error("unexpected success");
    }catch(e){
      expect(String(e)).not.toContain(token);
      expect(String(e)).not.toContain(principal);
      expect(String(e)).not.toContain(network);
    }
  });
  it("gate wrapper denies when network attestation is unavailable",async()=>{
    const x=mockGateway();
    const gate=makeByokRateLimitGate(x.limiter,async()=>null,()=>now);
    expect(await gate(hostRequest(),"connect",principal)).toBe(false);
    expect(x.request).not.toHaveBeenCalled();
  });
  it("gate wrapper denies on Redis outage and never falls back to allow",async()=>{
    const request=vi.fn(async()=>{throw Error("Redis offline");});
    const limiter=new ByokSharedAbuseGate({
      restUrl:url,restToken:token,fingerprintKey:key(),request,
    });
    const gate=makeByokRateLimitGate(limiter,async()=>network,()=>now);
    expect(await gate(hostRequest(),"connect",principal)).toBe(false);
  });
  it("gate wrapper never extracts an X-Forwarded-For identity from user input",async()=>{
    const x=mockGateway();
    const networkResolver=vi.fn(async()=>network);
    const gate=makeByokRateLimitGate(x.limiter,networkResolver,()=>now);
    expect(await gate(hostRequest(),"connect",principal)).toBe(true);
    expect(networkResolver).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(x.calls[0].body)).not.toContain("1.1.1.1");
  });
});

describe("V1-R4B4 trusted host authorization contract (no real login)",()=>{
  it("requires explicit server-side HTTPS issuer configuration",()=>{
    for(const expectedIssuer of ["","http://auth.example","https://auth.example/x","https://auth.example?foo=1"]){
      expect(()=>makeByokTrustedAuthorize({
        expectedIssuer,verifyHostSession:async()=>authenticated(),clock:()=>now,
      })).toThrow();
    }
  });
  it("returns a verified stable account identifier, never an email or header",async()=>{
    const verifyHostSession=vi.fn(async()=>authenticated());
    const auth=makeByokTrustedAuthorize({
      expectedIssuer:"https://auth.example",verifyHostSession,clock:()=>now,
    });
    expect(await auth(hostRequest())).toBe(principal);
    expect(verifyHostSession).toHaveBeenCalledTimes(1);
  });
  it("rejects missing, unsigned, mismatched-issuer or wrong-audience claims",async()=>{
    for(const proof of [
      null,
      authenticated({authenticated:false as never}),
      authenticated({issuer:"https://evil.example"}),
      authenticated({audience:"elsewhere" as never}),
      authenticated({subject:"name@example.com"}),
    ]){
      const auth=makeByokTrustedAuthorize({
        expectedIssuer:"https://auth.example",verifyHostSession:async()=>proof,clock:()=>now,
      });
      expect(await auth(hostRequest())).toBeNull();
    }
  });
  it("rejects expired, future, invalid and excessive-duration login proofs",async()=>{
    for(const proof of [
      authenticated({expiresAtMs:now}),
      authenticated({issuedAtMs:now+1}),
      authenticated({issuedAtMs:-1}),
      authenticated({issuedAtMs:now-25*60*60_000}),
    ]){
      const auth=makeByokTrustedAuthorize({
        expectedIssuer:"https://auth.example",verifyHostSession:async()=>proof,clock:()=>now,
      });
      expect(await auth(hostRequest())).toBeNull();
    }
  });
  it("denies authentication provider failures without leaking their details",async()=>{
    const auth=makeByokTrustedAuthorize({
      expectedIssuer:"https://auth.example",
      verifyHostSession:async()=>{throw Error("sensitive auth data");},
      clock:()=>now,
    });
    expect(await auth(hostRequest())).toBeNull();
  });
});
