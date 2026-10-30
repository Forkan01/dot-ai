import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
import {
  dotLocalGoogleAuthStatus,isDotLocalGoogleAuthEnabled,
  DOT_GOOGLE_AUTH_PRODUCTION_ENABLED,
} from "../lib/dotLocalGoogleAuthGate";

const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const configured=():NodeJS.ProcessEnv=>({
  NODE_ENV:"development",
  DOT_GOOGLE_AUTH_ENABLED:"true",
  BETTER_AUTH_URL:"http://localhost:3000",
  BETTER_AUTH_SECRET:"synthetic_test_secret_"+"a".repeat(40),
  GOOGLE_CLIENT_ID:"1234567-dotlocaltesting.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET:"synthetic_oauth_secret_TEST_NOT_REAL",
  DATABASE_URL:"postgresql://dotuser:fake@localhost:5432/dot_auth",
});

describe("R4B6C2 local-only Google OAuth integration guard",()=>{
  it("always keeps production authentication disabled",()=>{
    expect(DOT_GOOGLE_AUTH_PRODUCTION_ENABLED).toBe(false);
    expect(isDotLocalGoogleAuthEnabled({
      ...configured(),NODE_ENV:"production",
      BETTER_AUTH_URL:"https://dot.example",
      DATABASE_URL:"postgresql://user:fake@postgres.example/auth",
    })).toBe(false);
  });
  it("is disabled by default without accessing any secret or DB",()=>{
    // Next.js makes NODE_ENV required in NodeJS.ProcessEnv; keep the
    // synthetic disabled environment complete without providing credentials.
    const result=dotLocalGoogleAuthStatus({NODE_ENV:"development"});
    expect(result.ready).toBe(false);
    expect(result.authRoutesInstalled).toBe(false);
  });
  it("requires explicit opt-in exactly true, not a truthy string",()=>{
    for(const flag of ["false","TRUE","yes","1",undefined]){
      expect(isDotLocalGoogleAuthEnabled({
        ...configured(),DOT_GOOGLE_AUTH_ENABLED:flag,
      })).toBe(false);
    }
  });
  it("accepts a complete synthetic development environment",()=>{
    const result=dotLocalGoogleAuthStatus(configured());
    expect(result.ready).toBe(true);
    expect(result.callbackUrl).toBe("http://localhost:3000/api/auth/callback/google");
  });
  it("requires independent Google OAuth, database and Better Auth secrets",()=>{
    for(const name of ["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET",
      "BETTER_AUTH_SECRET","DATABASE_URL"]){
      const env=configured();
      delete env[name];
      expect(isDotLocalGoogleAuthEnabled(env)).toBe(false);
    }
  });
  it("rejects non-local HTTP host in development",()=>{
    expect(isDotLocalGoogleAuthEnabled({
      ...configured(),BETTER_AUTH_URL:"http://unsafe.example",
    })).toBe(false);
  });
  it("does not report secrets in its JSON status",()=>{
    const env=configured();
    const status=JSON.stringify(dotLocalGoogleAuthStatus(env));
    for(const name of ["GOOGLE_CLIENT_SECRET","DATABASE_URL","BETTER_AUTH_SECRET"]){
      expect(status).not.toContain(env[name]);
    }
  });
  it("auth route returns 503 before importing provider for disabled configurations",()=>{
    const s=source("app/api/auth/[...all]/route.ts");
    expect(s).toContain("dotLocalGoogleAuthStatus().ready");
    expect(s.indexOf("if(!dotLocalGoogleAuthStatus().ready)"))
      .toBeLessThan(s.indexOf('import("@/lib/auth")'));
    expect(s).toContain("status:503");
    expect(s).toContain("no-store");
  });
  it("auth route is explicit node runtime and never imports BYOK provider",()=>{
    const s=source("app/api/auth/[...all]/route.ts");
    expect(s).toContain('runtime = "nodejs"');
    expect(s).toContain('dynamic = "force-dynamic"');
    expect(s).toContain('import("better-auth/next-js")');
    expect(s).not.toContain("handleByokConnect");
    // Check executable imports, not incidental mentions in comments.
    expect(s).not.toMatch(/(?:from\s*["\x27][^"\x27]*gemini[^"\x27]*["\x27]|import\(\s*["\x27][^"\x27]*gemini[^"\x27]*["\x27]\s*\))/i);
    expect(s).not.toContain("UPSTASH");
  });
  it("server Better Auth uses Google-only sign-in and a dedicated postgres pool",()=>{
    const s=source("lib/auth.ts");
    expect(s).toContain('from "better-auth"');
    expect(s).toContain('from "pg"');
    expect(s).toContain("process.env.DATABASE_URL");
    expect(s).toContain("emailAndPassword: { enabled: false }");
    expect(s).toContain("prompt: \"select_account\"");
    expect(s).toContain("includeGrantedScopes: false");
  });
  it("sign-in page is server guarded and force dynamic",()=>{
    const s=source("app/sign-in/page.tsx");
    expect(s).toContain('dynamic = "force-dynamic"');
    expect(s).toContain("if(!dotLocalGoogleAuthStatus().ready) notFound()");
    expect(s).toContain("DotGoogleSignInPanel");
  });
  it("client UI signs in through Google and signs out via Better Auth",()=>{
    const s=source("components/DotGoogleSignInPanel.tsx");
    expect(s).toContain('"use client"');
    expect(s).toContain('from "better-auth/react"');
    expect(s).toContain('provider:"google"');
    expect(s).toContain("authClient.signOut()");
    expect(s).toContain("authClient.useSession()");
    expect(s).toContain('import { useRouter } from "next/navigation"');
    expect(s).toContain('router.replace("/sign-in")');
    expect(s).not.toContain("window.location.assign");
  });
  it("offline Explore remains accessible without sign-in",()=>{
    const s=source("components/DotGoogleSignInPanel.tsx");
    expect(s).toContain('href="/explore"');
    const home=source("app/page.tsx");
    expect(home).toContain("StudentHome");
  });
  it("dependency versions are explicit and lockfile regeneration required",()=>{
    const p=JSON.parse(source("package.json")) as {
      dependencies:Record<string,string>,
      devDependencies:Record<string,string>
    };
    expect(p.dependencies["better-auth"]).toBe("1.7.14");
    expect(p.dependencies.pg).toBe("8.23.1");
    expect(p.devDependencies["@types/pg"]).toBe("8.23.1");
  });
  it("never enables public BYOK credential APIs",()=>{
    expect(source("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(source("lib/byokPrivateHostComposition.ts")).toContain("BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false");
  });
});
