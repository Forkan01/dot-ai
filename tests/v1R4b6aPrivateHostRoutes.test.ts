import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
import {
  BYOK_PRIVATE_HOST_AUTH_LIVE,
  DOT_INTERNAL_PREVIEW_ROUTES,
  denyDotPreviewInProduction,isDotInternalPreviewRoute,
} from "../lib/v1PrivateHostRoutePolicy";

const file=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("V1-R4B6A private-host preparation — internal preview route isolation",()=>{
  it("keeps site-level account authentication explicitly disabled",()=>{
    expect(BYOK_PRIVATE_HOST_AUTH_LIVE).toBe(false);
  });
  it("blocks all 12 existing development preview routes in production",()=>{
    expect(DOT_INTERNAL_PREVIEW_ROUTES).toHaveLength(12);
    for(const route of DOT_INTERNAL_PREVIEW_ROUTES) {
      expect(isDotInternalPreviewRoute(route)).toBe(true);
      expect(denyDotPreviewInProduction(route,"production")).toBe(true);
    }
  });
  it("blocks preview subpaths, casing changes and trailing slash",()=>{
    for(const p of ["/ac-preview/","/am-c3d-preview/anything","/AM-C3C-PREVIEW","/Ad-Preview/"]) {
      expect(denyDotPreviewInProduction(p,"production")).toBe(true);
    }
  });
  it("defends against encoded preview route names",()=>{
    for(const p of [
      "/%61c-preview","/am-%63%33d-preview","/%2561c-preview",
      "/ac-preview%2Fdetails","/%ZZ", 
    ]){
      expect(denyDotPreviewInProduction(p,"production")).toBe(true);
    }
  });
  it("does not block local desktop review of internal previews",()=>{
    for(const p of DOT_INTERNAL_PREVIEW_ROUTES){
      expect(denyDotPreviewInProduction(p,"development")).toBe(false);
      expect(denyDotPreviewInProduction(p,"test")).toBe(false);
    }
  });
  it("preserves the student-facing homepage and offline Explore",()=>{
    for(const p of ["/","/explore","/explore/lesson","/infographic","/studio"]){
      expect(denyDotPreviewInProduction(p,"production")).toBe(false);
    }
  });
  it("does not silently activate the historical /api/ai endpoints",()=>{
    for(const p of ["/api/ai/explore","/api/ai/plan","/api/ai/infographic"]){
      expect(isDotInternalPreviewRoute(p)).toBe(false);
    }
    // These older API routes already have their own disabled-by-default
    // guards and are not made accessible by the proxy.
    for(const p of ["app/api/ai/explore/route.ts","app/api/ai/plan/route.ts"]){
      expect(file(p)).toContain("development");
    }
  });
  it("does not use regex prefix matching that hides unrelated public pages",()=>{
    for(const p of ["/academy-preview","/am-previewed","/ac-previewing",
      "/am-c3-previewable","/am-c3d-preview-notes"]){
      expect(isDotInternalPreviewRoute(p)).toBe(false);
    }
  });
  it("production proxy uses the pure path policy before Next rendering",()=>{
    const source=file("proxy.ts");
    expect(source).toContain('from "next/server"');
    expect(source).toContain("denyDotPreviewInProduction(request.nextUrl.pathname");
    expect(source).toContain("status:404");
    expect(source).toContain('"Cache-Control":"no-store, max-age=0"');
    expect(source).toContain('matcher:"/:path*"');
  });
  it("proxy does not extract insecure user identity from request headers",()=>{
    const source=file("proxy.ts");
    for(const bad of ["x-user","x-forwarded-user","x-forwarded-for","localStorage",
      "sessionStorage","Set-Cookie","apiKey","process.env.UPSTASH"]){
      expect(source).not.toContain(bad);
    }
  });
  it("BYOK credentials remain disabled at routing layer",()=>{
    // No /app/api/byok/* routes may appear until real login, rate limiting
    // and a separate production secrets review are completed.
    const source=file("proxy.ts");
    expect(source).not.toContain("handleByokConnect");
    expect(source).not.toContain("handleByokDisconnect");
    expect(source).not.toContain("handleByokStatus");
    expect(file("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
  });
  it("denies malformed paths without accidentally authorizing a credential",()=>{
    expect(isDotInternalPreviewRoute("%ZZ")).toBe(false);
    expect(isDotInternalPreviewRoute("/%ZZ")).toBe(true);
    expect(BYOK_PRIVATE_HOST_AUTH_LIVE).toBe(false);
  });
});
