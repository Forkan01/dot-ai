import { describe, expect, it } from "vitest";
import {
  checkV1LocalSite, parsePort, V1_STATIC_PAGES, V1_DENIED_AI_PATHS,
} from "../scripts/v1-local-smoke.mjs";

function simulatedServer({badPath="", status=200, missingMarker="", mime="text/html"}={}) {
  const calls=[];
  const request=async (input,init)=>{
    const url=new URL(input);
    calls.push({url,init});
    if (url.hostname!=="127.0.0.1" || url.protocol!=="http:") {
      throw new Error("Unexpected non-loopback request");
    }
    if(init.method==="POST") {
      const isDenied=badPath===url.pathname;
      return new Response("{}",{status:isDenied?status:403,headers:{"content-type":"application/json"}});
    }
    const route=V1_STATIC_PAGES.find(x=>x.path===url.pathname+url.search);
    if(!route)throw new Error("Unknown test fixture route");
    const fragments=route.markers.filter(m=>m!==missingMarker);
    const failing=badPath===route.path;
    return new Response(fragments.join(" "),{
      status:failing?status:200,
      headers:{"content-type":failing?mime:"text/html"},
    });
  };
  return {request,calls};
}
describe("V1-R2 loopback-only production HTTP smoke harness (offline mocks)",()=>{
  it("selects only a numeric loopback port",()=>{
    expect(parsePort()).toBe(3000);
    expect(parsePort("--port=3001")).toBe(3001);
    for(const input of ["--port=0","--port=65536","--port=abc","http://evil.example","--host=0.0.0.0","--port=03000"])
      expect(()=>parsePort(input)).toThrow();
  });
  it("does not accept an invalid programmatic port",async()=>{
    for(const port of [0,-1,65536,NaN,3.3,"3000"]) {
      await expect(checkV1LocalSite({port,request:async()=>{throw Error("must not be called");}})).rejects.toThrow();
    }
  });
  it("covers home, both classic topics, adaptive, infographic, studio and 3 denied APIs",async()=>{
    const server=simulatedServer();
    const checks=await checkV1LocalSite({request:server.request});
    expect(checks).toHaveLength(9);
    expect(checks.filter(x=>x.check==="html")).toHaveLength(6);
    expect(checks.filter(x=>x.check==="api-denied")).toHaveLength(3);
    expect(server.calls.map(x=>x.url.pathname+x.url.search)).toEqual([
      ...V1_STATIC_PAGES.map(x=>x.path),...V1_DENIED_AI_PATHS,
    ]);
  });
  it("never follows redirects, makes remote calls or sends a provider-valid payload",async()=>{
    const server=simulatedServer();
    await checkV1LocalSite({port:3456,request:server.request});
    expect(server.calls.every(c=>c.url.origin==="http://127.0.0.1:3456")).toBe(true);
    expect(server.calls.every(c=>c.init.redirect==="manual")).toBe(true);
    for(const call of server.calls.filter(x=>x.init.method==="POST")){
      expect(call.init.body).toBe("{}");
      expect(call.url.pathname).toMatch(/^\/api\/ai\//);
    }
  });
  it("refuses server-side redirects even when they point to an allowed location",async()=>{
    const server=simulatedServer({badPath:"/",status:302});
    await expect(checkV1LocalSite({request:server.request})).rejects.toThrow("expected 200");
  });
  it("rejects any missing main experience marker",async()=>{
    const missing=V1_STATIC_PAGES[3].markers[0];
    const server=simulatedServer({missingMarker:missing});
    await expect(checkV1LocalSite({request:server.request})).rejects.toThrow("missing expected marker");
  });
  it("rejects an HTML page with a bad response content type",async()=>{
    const server=simulatedServer({badPath:"/",mime:"application/json"});
    await expect(checkV1LocalSite({request:server.request})).rejects.toThrow("expected an HTML response");
  });
  it("requires production AI routes to return 403, not 200 or 405",async()=>{
    for(const status of [200,401,405,500]){
      const server=simulatedServer({badPath:"/api/ai/plan",status});
      await expect(checkV1LocalSite({request:server.request})).rejects.toThrow("is not denied");
    }
  });
  it("propagates a failed local request rather than printing a green status",async()=>{
    await expect(checkV1LocalSite({request:async()=>{throw Error("Connection refused");}}))
      .rejects.toThrow("Connection refused");
  });
  it("does not treat page checks or 403 responses as proof of private hosting or interactivity",()=>{
    expect(V1_STATIC_PAGES.every(r=>r.path.startsWith("/"))).toBe(true);
    expect(V1_DENIED_AI_PATHS).toHaveLength(3);
    // Manual browser interactions and hosting authentication must be checked separately.
  });
});
