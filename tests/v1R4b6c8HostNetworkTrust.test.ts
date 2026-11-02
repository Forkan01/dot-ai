import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it,vi } from "vitest";
import {
  DOT_PRIVATE_HOST_NETWORK_ATTESTATION_LIVE,
  makeDotTrustedNetworkResolver,
  type DotVerifiedHostConnection,
} from "../lib/dotPrivateHostNetworkTrust";
import { makeByokRateLimitGate, type ByokAbuseAction } from "../lib/byokSharedAbuseGate";

const key=()=>randomBytes(32);
const request=(extras:Record<string,string>={})=>new Request(
  "https://dot-private.vercel.app/api/byok/status",{
    headers:{
      "X-Forwarded-For":"198.51.100.99",
      "X-User":"admin@example.com",
      ...extras,
    },
  },
);
const evidence=(clientIp:string):DotVerifiedHostConnection=>({
  source:"verified-host-connection",verified:true,clientIp,
});
const resolver=(ip:string,secret=key())=>
  makeDotTrustedNetworkResolver({
    fingerprintKey:secret,
    getVerifiedConnection:async()=>evidence(ip),
  });
const source=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("R4B-6C8 trusted host network attribution (offline, no real attester)",()=>{
  it("keeps the real host attestation and BYOK routes OFF",()=>{
    expect(DOT_PRIVATE_HOST_NETWORK_ATTESTATION_LIVE).toBe(false);
    expect(source("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(source("lib/dotByokAuthenticatedHost.ts"))
      .toContain("DOT_AUTHENTICATED_BYOK_ROUTES_LIVE=false");
    const proxy=source("proxy.ts");
    expect(proxy).not.toContain("makeDotTrustedNetworkResolver");
  });

  it("fails initialization without a fresh 32-byte secret and host adapter",()=>{
    for(const invalid of [new Uint8Array(0),new Uint8Array(31),
      new Uint8Array(33),null as never]){
      expect(()=>makeDotTrustedNetworkResolver({
        fingerprintKey:invalid,getVerifiedConnection:async()=>evidence("203.0.113.1"),
      })).toThrow();
    }
    expect(()=>makeDotTrustedNetworkResolver({
      fingerprintKey:key(),getVerifiedConnection:null as never,
    })).toThrow();
  });

  it("derives a stable HMAC network reference without returning the raw IP",async()=>{
    const get=resolver("203.0.113.10");
    const a=await get(request());
    const b=await get(request());
    expect(a).toBe(b);
    expect(a).toMatch(/^net_[a-f0-9]{64}$/);
    expect(a).not.toContain("203.0.113.10");
  });

  it("isolates distinct trusted client network addresses",async()=>{
    const secret=key();
    const a=await resolver("203.0.113.10",secret)(request());
    const b=await resolver("203.0.113.11",secret)(request());
    expect(a).not.toBe(b);
  });

  it("normalizes different spellings of equivalent IPv6 network addresses",async()=>{
    const secret=key();
    const a=await resolver("2001:0DB8:0:0:0:0:0:1",secret)(request());
    const b=await resolver("2001:db8::1",secret)(request());
    expect(a).toBe(b);
    expect(a).toMatch(/^net_[a-f0-9]{64}$/);
  });

  it("does not trust malicious client-controlled forwarded/user headers",async()=>{
    const get=resolver("203.0.113.10");
    const first=await get(request());
    const malicious=await get(request({
      "X-Forwarded-For":"10.0.0.99",
      "X-Real-IP":"8.8.8.8",
      "X-Forwarded-User":"admin",
      "X-User":"other@example.com",
    }));
    expect(malicious).toBe(first);
    const code=source("lib/dotPrivateHostNetworkTrust.ts");
    expect(code).not.toContain('request.headers.get(');
  });

  it("fails closed for missing or unverified host connection evidence",async()=>{
    for(const output of [
      null,
      {source:"verified-host-connection",verified:false,clientIp:"203.0.113.10"},
      {source:"browser-header",verified:true,clientIp:"203.0.113.10"},
      {source:"verified-host-connection",verified:true,clientIp:null},
    ]){
      const get=makeDotTrustedNetworkResolver({
        fingerprintKey:key(),
        getVerifiedConnection:async()=>output as DotVerifiedHostConnection|null,
      });
      expect(await get(request())).toBeNull();
    }
  });

  it("rejects malformed, comma-delimited, zoned and non-IP network values",async()=>{
    for(const ip of [
      "not-an-ip","203.0.113.1, 198.51.100.1","203.0.113.1:8080",
      " 203.0.113.1","203.0.113.1 ","fe80::1%eth0","127.0.0.1/8",
      "hostname.example","",":",
    ]){
      expect(await resolver(ip)(request())).toBeNull();
    }
  });

  it("denies network attribution on verified host adapter errors",async()=>{
    const get=makeDotTrustedNetworkResolver({
      fingerprintKey:key(),
      getVerifiedConnection:async()=>{throw Error("secret-bearing host exception");},
    });
    expect(await get(request())).toBeNull();
  });

  it("copies the server key so later caller mutation does not change fingerprints",async()=>{
    const secret=key();
    const get=resolver("203.0.113.10",secret);
    const first=await get(request());
    secret.fill(0);
    expect(await get(request())).toBe(first);
  });

  it("rotated HMAC fingerprint key changes the opaque network reference",async()=>{
    const a=await resolver("203.0.113.10",key())(request());
    const b=await resolver("203.0.113.10",key())(request());
    expect(a).not.toBe(b);
  });

  it("integrates with the existing fail-closed shared rate-limit adapter",async()=>{
    const get=resolver("203.0.113.10");
    const consume=vi.fn(async(action:ByokAbuseAction,principal:string,network:string,nowMs:number)=>{
      void action;void principal;void network;void nowMs;
      return true;
    });
    const limit=makeByokRateLimitGate({consume},get,()=>1_900_000_000_000);
    expect(await limit(request(),"status","principal_0000001")).toBe(true);
    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume.mock.calls[0][2]).toMatch(/^net_[a-f0-9]{64}$/);
    expect(consume.mock.calls[0][2]).not.toContain("203.0.113.10");
  });

  it("never invokes Redis when attested connection is unavailable",async()=>{
    const get=makeDotTrustedNetworkResolver({
      fingerprintKey:key(),getVerifiedConnection:async()=>null,
    });
    const consume=vi.fn(async(action:ByokAbuseAction,principal:string,network:string,nowMs:number)=>{
      void action;void principal;void network;void nowMs;
      return true;
    });
    const limit=makeByokRateLimitGate({consume},get);
    expect(await limit(request(),"connect","principal_0000001")).toBe(false);
    expect(consume).not.toHaveBeenCalled();
  });
});
