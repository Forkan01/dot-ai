import {describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  DOT_MESH_G51_PLANS,
  compileDotMeshG51Animation,sampleDotMeshG51Frame,
  type DotMeshG51Plan,
} from "../lib/dotMeshG51Animation";
import {dotMeshG4Recipe} from "../lib/dotMeshG4Examples";
import {parseDotMeshG52Proposal,parseDotMeshG52Json} from "../lib/dotMeshG52PlanValidation";
import {dotMeshG52Prompt,generateDotMeshG52Plan} from "../lib/dotMeshG52Gemini";
import {handleDotMeshG52Http} from "../lib/dotMeshG52Http";
import {dotMeshG52Readiness,requestDotMeshG52Animation} from "../lib/dotMeshG52Client";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "../lib/dotAliveGeminiVisualSearch";
import type {DotMeshG5Topic} from "../lib/dotMeshG5PlanValidation";

const topics=["gearbox","pulley","pipe-network"] as const;
const path="/api/ai/mesh/animation-plan";
const local="http://127.0.0.1:3000"+path;
const read=(file:string)=>readFileSync(resolve(process.cwd(),file),"utf8");
const fixture=async(topic:DotMeshG5Topic)=>DOT_MESH_G51_PLANS[topic];
const deps=()=>({
  enabled:true,isDevelopment:true,
  apiKey:"test-server-key",model:"gemini-test",
  gate:createDotAliveAiGate(),generate:fixture,
});
const req=(input?:{
  method?:string;origin?:string;target?:string;
  host?:string;confirmCost?:boolean;topic?:DotMeshG5Topic;
  mime?:string;
})=>{
  const method=input?.method??"POST";
  return new Request(input?.target??local,{
    method,headers:{
      host:input?.host??"127.0.0.1:3000",
      origin:input?.origin??"http://127.0.0.1:3000",
      "content-type":input?.mime??"application/json",
    },
    ...(method==="GET"?{}:{
      body:JSON.stringify({
        topic:input?.topic??"gearbox",
        confirmCost:input?.confirmCost??true,
      }),
    }),
  });
};

describe("DOT G5.2 — controlled Gemini animation planning",()=>{
  it("accepts three authored V1 reference plans without new geometry",()=>{
    for(const topic of topics){
      const plan=DOT_MESH_G51_PLANS[topic];
      const accepted=parseDotMeshG52Proposal(plan,topic);
      expect(accepted.plan).toEqual(plan);
      expect(accepted.compiled.plan).toEqual(plan);
      expect(parseDotMeshG52Json(JSON.stringify(plan),topic).plan)
        .toEqual(plan);
      expect(accepted.compiled.geometry.scene.providerRequests).toBe(0);
      expect(accepted.compiled.geometry.scene.particleCount).toBe(0);
      expect(accepted.compiled.checkedFrames).toBeGreaterThan(55);
      expect(accepted.compiled.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(accepted.compiled.envelope.maxX).toBeLessThanOrEqual(480);
      expect(accepted.compiled.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(accepted.compiled.envelope.maxY).toBeLessThanOrEqual(360);
    }
  });
  it("permits bounded model variation without granting arbitrary motion access",()=>{
    const reference=DOT_MESH_G51_PLANS.pulley;
    const pulleyOperation=reference.operation;
    if(pulleyOperation.kind!=="pulley-lift"){
      throw new Error("Expected the authored pulley motion operation");
    }
    const changed:DotMeshG51Plan={
      ...reference,
      operation:{...pulleyOperation,distance:30},
      beats:reference.beats.map((beat,i)=>({
        ...beat,
        caption:i===1
          ?"The grip moves down while the attached mass rises.":beat.caption,
      })),
    };
    const compiled=parseDotMeshG52Proposal(changed,"pulley");
    const original=compileDotMeshG51Animation(dotMeshG4Recipe("pulley"),reference);
    const at=sampleDotMeshG51Frame(compiled.compiled,6200);
    const before=sampleDotMeshG51Frame(original,6200);
    expect(compiled.plan.operation.kind).toBe("pulley-lift");
    expect(at.metrics.handleDy).toBeCloseTo(30,8);
    expect(before.metrics.handleDy).toBeCloseTo(24,8);
    expect(at.metrics.loadDy!).toBeLessThan(before.metrics.loadDy!);
    expect(at.metrics.leftCableLength!+at.metrics.rightCableLength!)
      .toBeCloseTo(at.metrics.totalCableLength!,8);
    expect(compiled.compiled.envelope.maxY).toBeLessThanOrEqual(360);
  });
  it("rejects novel/extra fields, foreign IDs, changed timings, markup and invalid distances",()=>{
    const gear=DOT_MESH_G51_PLANS.gearbox;
    const pulley=DOT_MESH_G51_PLANS.pulley;
    expect(()=>parseDotMeshG52Proposal({...gear,onFrame:"eval('code')"},"gearbox"))
      .toThrow("unsupported or missing");
    const foreign={...gear,operation:{
      ...gear.operation,idlerId:"wrong-id",
    }};
    expect(()=>parseDotMeshG52Proposal(foreign,"gearbox"))
      .toThrow("motion targets unknown");
    expect(()=>parseDotMeshG52Proposal({...gear,topic:"pulley"},"gearbox"))
      .toThrow("identity");
    const changedTime={...gear,
      beats:gear.beats.map((b,i)=>i===1?{...b,startMs:1400}:b)};
    expect(()=>parseDotMeshG52Proposal(changedTime,"gearbox"))
      .toThrow("time stages invalid");
    const injected={...gear,
      beats:gear.beats.map((b,i)=>i===1?{...b,caption:"<svg>malicious</svg>"}:b)};
    expect(()=>parseDotMeshG52Proposal(injected,"gearbox"))
      .toThrow("invalid explanation caption");
    const huge={...pulley,operation:{
      ...pulley.operation,kind:"pulley-lift",distance:45,
    }};
    expect(()=>parseDotMeshG52Proposal(huge,"pulley"))
      .toThrow("travel outside range");
    const invalid={...pulley,operation:{
      ...pulley.operation,kind:"pulley-lift",distance:NaN,
    }};
    expect(()=>parseDotMeshG52Proposal(invalid,"pulley"))
      .toThrow("travel outside range");
    const fields={...gear,operation:{...gear.operation,script:"javascript"}};
    expect(()=>parseDotMeshG52Proposal(fields,"gearbox"))
      .toThrow("unsupported or missing");
    expect(()=>parseDotMeshG52Json("not JSON","gearbox"))
      .toThrow("outside size budget");
    expect(()=>parseDotMeshG52Json("z".repeat(5500),"gearbox"))
      .toThrow("outside size budget");
  });
  it("offers a zero-billing readiness GET with model name only",async()=>{
    const generate=vi.fn(fixture);
    const response=await handleDotMeshG52Http(req({method:"GET"}),{
      ...deps(),enabled:false,generate,
    });
    expect(response.status).toBe(200);
    const data=await response.json();
    expect(data).toMatchObject({
      mode:"dot-mesh-animation",enabled:false,
      locallyRestricted:true,modelVerified:false,
      configuredModel:"gemini-test",
    });
    expect(JSON.stringify(data)).not.toContain("test-server-key");
    expect(generate).not.toHaveBeenCalled();
  });
  it("blocks production, missing flags, remote hosts and nonconsensual POST",async()=>{
    const generate=vi.fn(fixture),d={...deps(),generate};
    expect((await handleDotMeshG52Http(req(),{...d,enabled:false})).status).toBe(403);
    expect((await handleDotMeshG52Http(req(),{...d,isDevelopment:false})).status).toBe(403);
    expect((await handleDotMeshG52Http(req({target:"https://example.org"+path}),d)).status).toBe(403);
    expect((await handleDotMeshG52Http(req({origin:"http://attacker.example"}),d)).status).toBe(403);
    expect((await handleDotMeshG52Http(req({host:"attacker.example"}),d)).status).toBe(403);
    expect((await handleDotMeshG52Http(req({confirmCost:false}),d)).status).toBe(400);
    expect((await handleDotMeshG52Http(req({mime:"text/plain"}),d)).status).toBe(415);
    expect(generate).not.toHaveBeenCalled();
  });
  it("makes exactly one consented mocked call and enforces cooldown",async()=>{
    const generate=vi.fn(fixture),gate=createDotAliveAiGate();
    const d={...deps(),generate,gate,now:()=>2000};
    const response=await handleDotMeshG52Http(req(),d);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      topic:"gearbox",mode:"dot-mesh-animation",
      source:"gemini",modelGeneratedPlan:true,engineExecuted:true,
      visualReviewRequired:true,scientificallyVerified:false,persisted:false,
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(gate.inFlight).toBe(false);
    expect(gate.nextAllowedAt).toBe(122000);
    const again=await handleDotMeshG52Http(req(),d);
    expect(again.status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it("recompiles and rejects invalid generator output even when injected",async()=>{
    const broken=async()=>({...DOT_MESH_G51_PLANS.pulley,
      operation:{kind:"eval",source:"danger"},
    } as unknown as DotMeshG51Plan);
    const r=await handleDotMeshG52Http(req({topic:"pulley"}),{
      ...deps(),generate:broken,
    });
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({code:"dot-plan-rejected"});
    const fail=await handleDotMeshG52Http(req(),{
      ...deps(),generate:async()=>{throw new Error("SECRET_SERVER_KEY");},
    });
    expect(fail.status).toBe(502);
    expect(JSON.stringify(await fail.json())).not.toContain("SECRET_SERVER_KEY");
  });
  it("sends one schema-guided Gemini call, uses JSON mode and validates response",async()=>{
    const source=DOT_MESH_G51_PLANS.gearbox;
    const fetchMock=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toContain("/models/gemini-test:generateContent");
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string,string>)["x-goog-api-key"])
        .toBe("test-server-key");
      const p=JSON.parse(String(init?.body));
      expect(p.generationConfig.responseMimeType).toBe("application/json");
      expect(p.generationConfig.maxOutputTokens).toBeLessThanOrEqual(1900);
      expect(p.tools).toBeUndefined();
      return Response.json({
        candidates:[{finishReason:"STOP",
          content:{parts:[{text:JSON.stringify(source)}]}}],
      });
    });
    expect(await generateDotMeshG52Plan("gearbox",{
      apiKey:"test-server-key",model:"gemini-test",
      fetchImpl:fetchMock as typeof fetch,
    })).toEqual(source);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const prompt=dotMeshG52Prompt("pipe-network");
    expect(prompt).toContain("dot-mesh-animation");
    expect(prompt).toContain("not a pressure/flow/velocity simulation");
  });
  it("never retries on provider 5xx, incomplete responses or invalid returned JSON",async()=>{
    const f1=vi.fn(async()=>new Response("provider error",{status:503}));
    await expect(generateDotMeshG52Plan("pulley",{
      apiKey:"test-server-key",model:"gemini-test",
      fetchImpl:f1 as typeof fetch,
    })).rejects.toMatchObject({code:"provider-503"});
    expect(f1).toHaveBeenCalledTimes(1);
    const f2=vi.fn(async()=>Response.json({
      candidates:[{finishReason:"MAX_TOKENS",
        content:{parts:[{text:"{}"}]}}],
    }));
    await expect(generateDotMeshG52Plan("pulley",{
      apiKey:"test-server-key",model:"gemini-test",
      fetchImpl:f2 as typeof fetch,
    })).rejects.toBeInstanceOf(DotAliveGeminiFailure);
    expect(f2).toHaveBeenCalledTimes(1);
  });
  it("separates readiness GET and explicit POST on the client",async()=>{
    const mocked=vi.fn(async(url:RequestInfo|URL,options?:RequestInit)=>{
      expect(String(url)).toBe(path);
      if(options?.method==="GET"){
        return Response.json({enabled:true,mode:"dot-mesh-animation",
          configuredModel:"gemini-test"});
      }
      expect(options?.method).toBe("POST");
      expect(JSON.parse(String(options?.body)))
        .toEqual({topic:"pipe-network",confirmCost:true});
      return Response.json({
        topic:"pipe-network",mode:"dot-mesh-animation",
        source:"gemini",modelGeneratedPlan:true,
        visualReviewRequired:true,plan:DOT_MESH_G51_PLANS["pipe-network"],
      });
    });
    expect(await dotMeshG52Readiness(mocked as typeof fetch))
      .toEqual({enabled:true,configuredModel:"gemini-test"});
    const result=await requestDotMeshG52Animation(
      "pipe-network",mocked as typeof fetch,
    );
    expect(result).toEqual(DOT_MESH_G51_PLANS["pipe-network"]);
    expect(mocked).toHaveBeenCalledTimes(2);
  });
  it("keeps legacy G5 geometry and G5.1 offline work isolated",()=>{
    const home=read("components/DotAlivePreview.tsx");
    const viewer=read("components/DotMeshG51Session.tsx");
    const http=read("lib/dotMeshG52Http.ts");
    const route=read("app/api/ai/mesh/animation-plan/route.ts");
    const g5=read("app/api/ai/mesh/generate/route.ts");
    expect(home).toContain("G5.2 Gemini animation planner · Opt-in local testing");
    expect(home).toContain("G5.1 animated mechanisms · Offline mesh planner");
    expect(home).toContain("G5 Gemini mesh pilot · Opt-in local testing");
    expect(viewer).toContain('variant==="gemini-pilot"');
    expect(viewer).toContain("I approve one potentially billable Gemini animation-plan request");
    expect(http).toContain("raw.confirmCost!==true");
    expect(route).toContain('DOT_MESH_G52_LOCAL_ENABLED==="true"');
    expect(route).toContain('NODE_ENV==="development"');
    expect(g5).toContain('DOT_MESH_G5_LOCAL_ENABLED==="true"');
    expect(viewer).not.toContain("GEMINI_API_KEY");
    expect(viewer).not.toContain("x-goog-api-key");
  });
});
