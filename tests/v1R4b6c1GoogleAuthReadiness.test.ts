import {describe,expect,it,vi} from "vitest";
import {
  checkDotGoogleAuthReadiness,DOT_GOOGLE_OAUTH_LIVE,
  type DotGoogleAuthPreflightInput,
} from "../lib/dotGoogleAuthReadiness";

const base=():DotGoogleAuthPreflightInput=>({
  enabled:true,environment:"development",baseUrl:"http://localhost:3000",
  authSecret:"SYNTHETIC_"+"x".repeat(40),
  googleClientId:"1234567890-synthetic-testing.apps.googleusercontent.com",
  googleClientSecret:"SYNTHETIC_CLIENT_SECRET_NOT_REAL",
  databaseUrl:"postgresql://testuser:testpassword@localhost:5432/dot_auth",
});
describe("R4B6C1 Google OAuth readiness gate — no provider access",()=>{
  it("does not install a live Google OAuth route or enable BYOK",()=>{
    expect(DOT_GOOGLE_OAUTH_LIVE).toBe(false);
    const r=checkDotGoogleAuthReadiness(base());
    expect(r.authRoutesInstalled).toBe(false);
    expect(r.primaryDatabaseRequired).toBe(true);
  });
  it("accepts a complete synthetic localhost configuration as configuration-ready",()=>{
    const r=checkDotGoogleAuthReadiness(base());
    expect(r.ready).toBe(true);
    expect(r.issues).toEqual([]);
    expect(r.callbackUrl).toBe("http://localhost:3000/api/auth/callback/google");
  });
  it("accepts separate HTTPS production origin and PostgreSQL as configured",()=>{
    const r=checkDotGoogleAuthReadiness({
      ...base(),environment:"production",
      baseUrl:"https://dot.example",
      databaseUrl:"postgresql://user:fake@regional.example:5432/auth?sslmode=require",
    });
    expect(r.ready).toBe(true);
    expect(r.callbackUrl).toBe("https://dot.example/api/auth/callback/google");
  });
  it("requires explicit enablement and never implies routes are installed",()=>{
    for(const enabled of [undefined,false,"true",1]){
      const r=checkDotGoogleAuthReadiness({...base(),enabled});
      expect(r.ready).toBe(false);
      expect(r.issues).toContain("DISABLED");
      expect(r.authRoutesInstalled).toBe(false);
    }
  });
  it("fails closed on unsupported modes",()=>{
    const r=checkDotGoogleAuthReadiness({...base(),environment:"staging"});
    expect(r.ready).toBe(false);
    expect(r.issues).toContain("UNSUPPORTED_ENVIRONMENT");
  });
  it("forbids non-HTTPS production and all production loopback URLs",()=>{
    for(const baseUrl of ["http://dot.example","http://localhost:3000",
      "https://127.0.0.1:3000","https://localhost:3000"]){
      const r=checkDotGoogleAuthReadiness({...base(),
        environment:"production",baseUrl,
        databaseUrl:"postgres://user:pass@remote.example/auth",
      });
      expect(r.ready).toBe(false);
      expect(r.issues).toContain("INVALID_BASE_URL");
    }
  });
  it("forbids arbitrary development HTTP hosts and wildcards",()=>{
    for(const baseUrl of ["http://dot.example","http://0.0.0.0:3000",
      "http://evil.example:3000","ftp://localhost:3000"]){
      expect(checkDotGoogleAuthReadiness({...base(),baseUrl}).ready).toBe(false);
    }
  });
  it("forbids origin query strings, hash, userinfo or custom paths",()=>{
    for(const baseUrl of ["http://localhost:3000/evil",
      "http://localhost:3000/?token=foo",
      "http://localhost:3000/#bar",
      "http://u:p@localhost:3000"]){
      expect(checkDotGoogleAuthReadiness({...base(),baseUrl}).ready).toBe(false);
    }
  });
  it("requires a full server-only Google Client ID shape",()=>{
    for(const googleClientId of ["", "123", "abc.apps.googleusercontent.com",
      "fake.example", "123.apps.googleusercontent.com","123-x@evil"]){
      const r=checkDotGoogleAuthReadiness({...base(),googleClientId});
      expect(r.issues).toContain("INVALID_GOOGLE_CLIENT_ID");
    }
  });
  it("rejects missing or weak server and Google client secrets",()=>{
    for(const authSecret of ["","short",null,"SYNTHETIC secret with whitespace"]){
      expect(checkDotGoogleAuthReadiness({...base(),authSecret}).issues)
        .toContain("INVALID_AUTH_SECRET");
    }
    for(const googleClientSecret of ["","short",null,"a b c"]){
      expect(checkDotGoogleAuthReadiness({...base(),googleClientSecret}).issues)
        .toContain("INVALID_GOOGLE_CLIENT_SECRET");
    }
  });
  it("requires separate primary SQL database, not a scratch Upstash Redis URL",()=>{
    for(const databaseUrl of [null,"",
      "https://literate-jaybird-243635.upstash.io",
      "redis://localhost:6379","sqlite:./auth.db",
      "postgresql://localhost:5432/auth"]){
      expect(checkDotGoogleAuthReadiness({...base(),databaseUrl}).issues)
        .toContain("PRIMARY_SQL_DATABASE_REQUIRED");
    }
  });
  it("forbids localhost DB hosts in production",()=>{
    const r=checkDotGoogleAuthReadiness({...base(),environment:"production",
      baseUrl:"https://dot.example",
    });
    expect(r.issues).toContain("PRIMARY_SQL_DATABASE_REQUIRED");
  });
  it("never exposes OAuth client secrets, database passwords or auth secret",()=>{
    const value=base();
    const rendered=JSON.stringify(checkDotGoogleAuthReadiness(value));
    expect(rendered).not.toContain(value.authSecret);
    expect(rendered).not.toContain(value.googleClientSecret);
    expect(rendered).not.toContain("testpassword");
    expect(rendered).not.toContain("databaseUrl");
  });
  it("never contacts OAuth provider, Redis or SQL during readiness check",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      expect(checkDotGoogleAuthReadiness(base()).ready).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
