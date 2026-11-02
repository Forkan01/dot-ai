import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
import {
  denyDotReservedByokPath,
  DOT_BYOK_HTTP_ROUTE_FAMILY_ENABLED,
} from "../lib/dotByokRouteReservation";

const proxy=readFileSync(resolve(process.cwd(),"proxy.ts"),"utf8");

describe("R4B6C9 reserved BYOK route family is denied until a reviewed release",()=>{
  it("keeps the credential route feature hard-off independent of environment",()=>{
    expect(DOT_BYOK_HTTP_ROUTE_FAMILY_ENABLED).toBe(false);
    expect(proxy).toContain("denyDotReservedByokPath(request.nextUrl.pathname)");
    expect(proxy).toContain('status:404');
  });

  it("blocks the BYOK root and all connect/status/disconnect/generate subpaths",()=>{
    for(const path of [
      "/api/byok","/api/byok/",
      "/api/byok/connect","/api/byok/status",
      "/api/byok/disconnect","/api/byok/generate",
      "/api/byok/some-new-route","/api/byok/nested/route",
    ])expect(denyDotReservedByokPath(path)).toBe(true);
  });

  it("denies encoded slash, double encoding and upper case variants",()=>{
    for(const path of [
      "/API/BYOK/CONNECT",
      "/api%2fbyok%2fconnect",
      "/api%252fbyok%252fconnect",
      "/api/%62yok/connect",
      "/api/%2562yok/connect",
      "/api%5cbyok%5cconnect",
      "/api\\byok\\connect",
    ])expect(denyDotReservedByokPath(path)).toBe(true);
  });

  it("rejects malformed percent escaping instead of allowing a request",()=>{
    for(const path of ["/api/%ZZ","/api/byok/%","/%E0%A4%A"]){
      expect(denyDotReservedByokPath(path)).toBe(true);
    }
  });

  it("does not intercept the student homepage or offline Explore",()=>{
    for(const path of [
      "/","/explore","/infographic","/studio",
      "/api/ai/explore","/api/auth/session-check",
      "/sign-in","/profile",
    ])expect(denyDotReservedByokPath(path)).toBe(false);
  });

  it("does not treat adjacent path segments as the reserved route",()=>{
    for(const path of [
      "/api/byok-preview","/api/byoking","/api/byokish",
      "/api/byo","/api/by","/apibyok/status",
    ])expect(denyDotReservedByokPath(path)).toBe(false);
  });

  it("rejects invalid or oversized path input without throwing",()=>{
    for(const bad of [null,undefined,123,{},"relative/api/byok",
      "/"+("a".repeat(2100))]){
      expect(denyDotReservedByokPath(bad)).toBe(true);
    }
  });

  it("keeps the production preview block and private auth denial intact",()=>{
    expect(proxy).toContain("denyDotPreviewInProduction(request.nextUrl.pathname");
    expect(proxy).not.toContain("handleByokConnect");
    expect(proxy).not.toContain("handleByokDisconnect");
    expect(proxy).not.toContain("handleByokStatus");
    expect(readFileSync(resolve(process.cwd(),"lib/dotLocalGoogleAuthGate.ts"),"utf8"))
      .toContain("DOT_GOOGLE_AUTH_PRODUCTION_ENABLED=false");
  });

  it("the BYOK HTTP handlers remain uninstalled",()=>{
    const handler=readFileSync(resolve(process.cwd(),"lib/byokHttpContract.ts"),"utf8");
    expect(handler).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    const newHost=readFileSync(resolve(process.cwd(),"lib/dotByokAuthenticatedHost.ts"),"utf8");
    expect(newHost).toContain("DOT_AUTHENTICATED_BYOK_ROUTES_LIVE=false");
  });
});
