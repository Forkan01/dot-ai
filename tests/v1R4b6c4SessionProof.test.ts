import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it,vi } from "vitest";
import {
  DOT_BETTER_AUTH_BYOK_ENDPOINT_LIVE,
  makeDotBetterAuthSessionVerifier,
} from "../lib/dotBetterAuthSessionProof";
import {
  DOT_LOCAL_BETTER_AUTH_BYOK_WIRED,
  verifyDotLocalBetterAuthSession,
} from "../lib/dotBetterAuthSessionRuntime";
import { makeByokTrustedAuthorize } from "../lib/byokTrustedAuth";
import {
  ownerBoundByokSessionHash,
} from "../lib/byokOwnerBinding";

const now=1_900_000_000_000;
const issuer="https://dot-auth.internal.invalid";
const key=()=>randomBytes(32);
const headers=(token?:string)=>new Request("http://localhost:3000/explore",{
  headers:{
    ...(token?{Cookie:"better-auth.session_token="+token}:{}),
    "X-User":"admin@example.com",
    "X-Forwarded-User":"attacker",
  },
});
const validSession=(userId="user_R4B6C4_123456")=>({
  user:{id:userId,email:"private@example.com",name:"A Person"},
  session:{
    id:"session_R4B6C4_00001",
    userId,
    createdAt:new Date(now-1000),
    expiresAt:new Date(now+12*60*60_000),
    token:"DO_NOT_EXPOSE_THIS_BEARER_SESSION_TOKEN",
  },
});
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("R4B6C4 verified Better Auth database session -> owner-bound BYOK principal",()=>{
  it("does not activate public BYOK endpoints or a Gemini credential transfer",()=>{
    expect(DOT_BETTER_AUTH_BYOK_ENDPOINT_LIVE).toBe(false);
    expect(DOT_LOCAL_BETTER_AUTH_BYOK_WIRED).toBe(false);
    expect(source("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(source("lib/byokPrivateHostComposition.ts")).toContain("BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false");
  });

  it("requires independently configured HTTPS proof issuer and 32-byte secret",()=>{
    const getSession=async()=>validSession();
    for(const invalid of ["http://auth.example","https://auth.example/path",
      "https://u:p@auth.example","https://auth.example?query=1"]){
      expect(()=>makeDotBetterAuthSessionVerifier({
        issuer:invalid,principalKey:key(),getSession,
      })).toThrow();
    }
    expect(()=>makeDotBetterAuthSessionVerifier({
      issuer,principalKey:new Uint8Array(16),getSession,
    })).toThrow();
    expect(()=>makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession:null as never,
    })).toThrow();
  });

  it("reads a fresh authoritative session on each server authorization",async()=>{
    const getSession=vi.fn(async(headers:Headers)=>{void headers;return validSession();});
    const verifier=makeDotBetterAuthSessionVerifier({issuer,principalKey:key(),
      getSession,clock:()=>now});
    expect((await verifier(headers("COOKIE_A")))?.authenticated).toBe(true);
    expect((await verifier(headers("COOKIE_A")))?.authenticated).toBe(true);
    expect(getSession).toHaveBeenCalledTimes(2);
    expect(getSession.mock.calls[0][0]).toBeInstanceOf(Headers);
  });

  it("denies no cookie or a revoked session without serving a previously cached proof",async()=>{
    let revoked=false;
    const getSession=vi.fn(async(headers:Headers)=>{
      if(revoked || !headers.has("cookie"))return null;
      return validSession();
    });
    const verifier=makeDotBetterAuthSessionVerifier({issuer,principalKey:key(),
      getSession,clock:()=>now});
    expect(await verifier(headers())).toBeNull();
    const first=await verifier(headers("COOKIE_A"));
    expect(first?.authenticated).toBe(true);
    revoked=true;
    expect(await verifier(headers("COOKIE_A"))).toBeNull();
    expect(getSession).toHaveBeenCalledTimes(3);
  });

  it("derives a stable pseudonym from an opaque database user ID, never email",async()=>{
    const secret=key(),getSession=async()=>validSession();
    const verifier=makeDotBetterAuthSessionVerifier({issuer,
      principalKey:secret,getSession,clock:()=>now});
    const a=await verifier(headers("COOKIE_A"));
    const b=await verifier(headers("COOKIE_B"));
    expect(a?.subject).toBe(b?.subject);
    expect(a?.subject).toMatch(/^principal_[0-9a-f]{64}$/);
    const serialized=JSON.stringify(a);
    for(const forbidden of ["private@example.com","A Person",
      "user_R4B6C4_123456","session_R4B6C4_00001","DO_NOT_EXPOSE"]){
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("separates two users even when the request headers claim the same identity",async()=>{
    let currentUser="user_R4B6C4_123456";
    const getSession=async()=>validSession(currentUser);
    const verifier=makeDotBetterAuthSessionVerifier({issuer,principalKey:key(),
      getSession,clock:()=>now});
    const a=(await verifier(headers("shared_cookie")))?.subject;
    currentUser="user_R4B6C4_987654";
    const b=(await verifier(headers("shared_cookie")))?.subject;
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a).not.toBe(b);
  });

  it("produces different pseudonyms when the server binding key rotates",async()=>{
    const getSession=async()=>validSession();
    const a=await makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession,clock:()=>now,
    })(headers("COOKIE_A"));
    const b=await makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession,clock:()=>now,
    })(headers("COOKIE_A"));
    expect(a?.subject).not.toBe(b?.subject);
  });

  it("rejects missing, malformed and mismatched database session shapes",async()=>{
    const base=validSession();
    for(const bad of [
      null,{}, {user:{id:"some-id"}}, {session:base.session},
      {user:{id:"email@example.com"},session:{...base.session,userId:"email@example.com"}},
      {user:{...base.user,id:"malformed user"},session:base.session},
      {user:base.user,session:{...base.session,userId:"user_R4B6C4_000000"}},
      {user:base.user,session:{...base.session,id:""}},
    ]) {
      const verifier=makeDotBetterAuthSessionVerifier({
        issuer,principalKey:key(),getSession:async()=>bad,clock:()=>now,
      });
      expect(await verifier(headers("COOKIE_A"))).toBeNull();
    }
  });

  it("denies expired, future, malformed or excessive-age sessions",async()=>{
    const base=validSession();
    for(const session of [
      {...base.session,expiresAt:new Date(now)},
      {...base.session,createdAt:new Date(now+1000)},
      {...base.session,createdAt:"not-a-date"},
      {...base.session,expiresAt:now+60000},
      {...base.session,createdAt:new Date(now-25*60*60_000)},
      {...base.session,expiresAt:new Date(now+25*60*60_000)},
    ]){
      const verifier=makeDotBetterAuthSessionVerifier({
        issuer,principalKey:key(),
        getSession:async()=>({...base,session}),clock:()=>now,
      });
      expect(await verifier(headers("COOKIE_A"))).toBeNull();
    }
  });

  it("accepts UTC ISO timestamps from a verified server-side session",async()=>{
    const data=validSession();
    const verifier=makeDotBetterAuthSessionVerifier({issuer,principalKey:key(),
      getSession:async()=>({
        ...data,session:{...data.session,
          createdAt:data.session.createdAt.toISOString(),
          expiresAt:data.session.expiresAt.toISOString(),
        },
      }),clock:()=>now});
    expect((await verifier(headers("COOKIE_A")))?.authenticated).toBe(true);
  });

  it("proofs have a maximum 60-second lifetime; no raw session token appears",async()=>{
    const verifier=makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession:async()=>validSession(),clock:()=>now,
    });
    const proof=await verifier(headers("COOKIE_A"));
    expect(proof?.issuer).toBe(issuer);
    expect(proof?.audience).toBe("dot-byok");
    expect(proof?.issuedAtMs).toBe(now);
    expect(proof?.expiresAtMs).toBe(now+60_000);
    expect(JSON.stringify(proof)).not.toContain("DO_NOT_EXPOSE");
  });

  it("a proof cannot outlive an expiring database session",async()=>{
    const value=validSession();
    value.session.expiresAt=new Date(now+5000);
    const verifier=makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession:async()=>value,clock:()=>now,
    });
    const proof=await verifier(headers("COOKIE_A"));
    expect(proof?.expiresAtMs).toBe(now+5000);
  });

  it("fails closed on database errors without leaking credentials",async()=>{
    const verifier=makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),
      getSession:async()=>{throw Error("DATABASE_URL=SECRET_DO_NOT_LEAK");},
      clock:()=>now,
    });
    expect(await verifier(headers("COOKIE_A"))).toBeNull();
  });

  it("integrates with the existing BYOK trusted authorization contract",async()=>{
    let valid=true;
    const verifier=makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),
      getSession:async()=>valid?validSession():null,
      clock:()=>now,
    });
    const auth=makeByokTrustedAuthorize({
      expectedIssuer:issuer,verifyHostSession:verifier,clock:()=>now,
    });
    const first=await auth(headers("COOKIE_A"));
    expect(first).toMatch(/^principal_[0-9a-f]{64}$/);
    valid=false;
    expect(await auth(headers("COOKIE_A"))).toBeNull();
  });

  it("preserves the existing HMAC owner isolation when identities differ",async()=>{
    let currentUser="user_R4B6C4_123456";
    const ownerKey=key();
    const verifier=makeDotBetterAuthSessionVerifier({
      issuer,principalKey:key(),getSession:async()=>validSession(currentUser),
      clock:()=>now,
    });
    const a=(await verifier(headers("COOKIE_A")))?.subject;
    currentUser="user_R4B6C4_987654";
    const b=(await verifier(headers("COOKIE_A")))?.subject;
    expect(a && b).toBeTruthy();
    const byokCookie="A".repeat(43);
    expect(ownerBoundByokSessionHash(byokCookie,a!,ownerKey))
      .not.toBe(ownerBoundByokSessionHash(byokCookie,b!,ownerKey));
  });

  it("local runtime defers to real auth.api.getSession, explicitly bypassing cache",()=>{
    const runtime=source("lib/dotBetterAuthSessionRuntime.ts");
    expect(runtime).toContain("dotLocalGoogleAuthStatus().ready");
    expect(runtime.indexOf("if(!dotLocalGoogleAuthStatus().ready)"))
      .toBeLessThan(runtime.indexOf('import("./auth")'));
    expect(runtime).toContain("auth.api.getSession({");
    expect(runtime).toContain("query:{disableCookieCache:true}");
    expect(runtime).toContain("principalKey");
    expect(runtime).not.toContain("NEXT_PUBLIC_");
    expect(runtime).not.toContain("request.headers.get(\"X-User\")");
    expect(DOT_LOCAL_BETTER_AUTH_BYOK_WIRED).toBe(false);
  });

  it("local runtime denies production/missing credentials without database access",async()=>{
    // Vitest runs NODE_ENV=test. Local gate must deny before lazy import.
    const outcome=await verifyDotLocalBetterAuthSession(headers("COOKIE_A"),key());
    expect(outcome).toBeNull();
  });
});
