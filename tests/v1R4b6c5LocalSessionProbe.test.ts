import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it,vi } from "vitest";
import {
  DOT_SESSION_PROBE_PRODUCTION_ENABLED,
  handleDotLocalSessionProbe,
  type DotLocalSessionProbeConfig,
} from "../lib/dotLocalSessionProbeContract";

const url="http://localhost:3000/api/auth/session-check";
const req=(target=url,options?:RequestInit)=>new Request(target,{
  headers:{Host:new URL(target).host,...options?.headers},
  method:options?.method??"GET",
});
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const config=(verify:DotLocalSessionProbeConfig["verify"]):DotLocalSessionProbeConfig=>({
  enabled:true,trustedOrigin:"http://localhost:3000",verify,
});

describe("R4B6C5 localhost-only Better Auth session-status probe",()=>{
  it("cannot be enabled in production by this module",()=>{
    expect(DOT_SESSION_PROBE_PRODUCTION_ENABLED).toBe(false);
    const s=source("app/api/auth/session-check/route.ts");
    expect(s).toContain("dotLocalGoogleAuthStatus()");
    expect(s).toContain("enabled:status.ready");
  });

  it("never invokes auth when feature gate is disabled",async()=>{
    const verify=vi.fn(async()=>true);
    const result=await handleDotLocalSessionProbe(req(),{
      ...config(verify),enabled:false,
    });
    expect(result.status).toBe(404);
    expect(verify).not.toHaveBeenCalled();
    expect(await result.text()).toBe("");
  });

  it("requires exact configured localhost origin without trusting the browser",async()=>{
    const verify=vi.fn(async()=>true);
    for(const trustedOrigin of [
      "http://127.0.0.1:3000","http://localhost:3001",
      "https://localhost:3000","http://evil.example",
      "https://dot.example",
    ]){
      const result=await handleDotLocalSessionProbe(req(),{
        ...config(verify),trustedOrigin,
      });
      expect(result.status).toBe(404);
    }
    expect(verify).not.toHaveBeenCalled();
  });

  it("rejects cross-host requests and proxy-host spoofing before auth",async()=>{
    const verify=vi.fn(async()=>true);
    for(const target of [
      "http://127.0.0.1:3000/api/auth/session-check",
      "http://localhost:3001/api/auth/session-check",
      "https://localhost:3000/api/auth/session-check",
    ]) {
      expect((await handleDotLocalSessionProbe(req(target),config(verify))).status)
        .toBe(404);
    }
    const badHost=new Request(url,{headers:{Host:"evil.example"}});
    expect((await handleDotLocalSessionProbe(badHost,config(verify))).status)
      .toBe(404);
    expect(verify).not.toHaveBeenCalled();
  });

  it("rejects arbitrary paths, query parameters and fragments",async()=>{
    const verify=vi.fn(async()=>true);
    for(const target of [url+"/",url+"?user=admin",url+"?token=abc",
      "http://localhost:3000/api/auth/get-session",url+"#token"]){
      const result=await handleDotLocalSessionProbe(req(target),config(verify));
      expect(result.status).toBe(404);
    }
    expect(verify).not.toHaveBeenCalled();
  });

  it("allows only GET",async()=>{
    const verify=vi.fn(async()=>true);
    for(const method of ["POST","PUT","DELETE","PATCH","HEAD"]){
      const result=await handleDotLocalSessionProbe(req(url,{method}),config(verify));
      expect(result.status).toBe(404);
    }
    expect(verify).not.toHaveBeenCalled();
  });

  it("reports only authenticated false when server cannot resolve a session",async()=>{
    const result=await handleDotLocalSessionProbe(req(),config(async()=>false));
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({authenticated:false});
  });

  it("reports authenticated true for a fresh server-verified session",async()=>{
    const verify=vi.fn(async()=>true);
    const result=await handleDotLocalSessionProbe(req(),config(verify));
    expect(await result.json()).toEqual({authenticated:true});
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it("re-evaluates the authoritative session on EVERY request, including after logout",async()=>{
    let signedIn=true;
    const verify=vi.fn(async()=>signedIn);
    const cfg=config(verify);
    const first=await handleDotLocalSessionProbe(req(),cfg);
    expect(await first.json()).toEqual({authenticated:true});
    signedIn=false;
    const second=await handleDotLocalSessionProbe(req(),cfg);
    expect(await second.json()).toEqual({authenticated:false});
    expect(verify).toHaveBeenCalledTimes(2);
  });

  it("fails closed when the database verifier throws, without leaking secrets",async()=>{
    const result=await handleDotLocalSessionProbe(req(),config(async()=>{
      throw Error("DB_PASSWORD=do-not-print AUTH_COOKIE=secret");
    }));
    expect(result.status).toBe(200);
    const body=await result.text();
    expect(body).toBe('{"authenticated":false}');
    expect(body).not.toContain("secret");
    expect(body).not.toContain("do-not-print");
  });

  it("requires the verifier's exact true boolean; strings and objects cannot grant access",async()=>{
    for(const value of ["true",1,{authenticated:true},null,undefined]){
      const result=await handleDotLocalSessionProbe(req(),config(
        async()=>value as unknown as boolean,
      ));
      expect(await result.json()).toEqual({authenticated:false});
    }
  });

  it("disables caching and cross-origin resource reading",async()=>{
    const result=await handleDotLocalSessionProbe(req(),config(async()=>true));
    expect(result.headers.get("Cache-Control")).toContain("no-store");
    expect(result.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(result.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(result.headers.get("Vary")).toContain("Cookie");
  });

  it("route reads proof privately and never returns subject/email/session/token",()=>{
    const s=source("app/api/auth/session-check/route.ts");
    expect(s).toContain('runtime="nodejs"');
    expect(s).toContain('dynamic="force-dynamic"');
    expect(s).toContain("verifyDotLocalBetterAuthSession(");
    expect(s).toContain("randomBytes(32)");
    expect(s).toContain("return proof!==null");
    expect(s).not.toContain("handleByokConnect");
    expect(s).not.toContain("handleByokDisconnect");
    expect(s).not.toContain("GOOGLE_CLIENT_SECRET");
    expect(s).not.toContain("DATABASE_URL");
  });

  it("preserves disabled public BYOK credential endpoints",()=>{
    expect(source("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(source("lib/byokPrivateHostComposition.ts")).toContain("BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false");
  });
});
