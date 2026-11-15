import {describe,it,expect,vi} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  dotMeshG53Reference,parseDotMeshG53Proposal,
  parseDotMeshG53Json,dotMeshG53OfflineVariation,
  type DotMeshG53Proposal,
} from "../lib/dotMeshG53UnifiedPlan";
import {dotMeshG4GearboxVariant} from "../lib/dotMeshG4Examples";
import {
  sampleDotMeshG51Frame,
  type DotMeshG51Plan,
} from "../lib/dotMeshG51Animation";
import {
  dotMeshG53SystemInstruction,generateDotMeshG53Experience,
} from "../lib/dotMeshG53Gemini";
import {handleDotMeshG53Http} from "../lib/dotMeshG53Http";
import {
  dotMeshG53Readiness,requestDotMeshG53Experience,
} from "../lib/dotMeshG53Client";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "../lib/dotAliveGeminiVisualSearch";
import type {DotMeshG5Topic} from "../lib/dotMeshG5PlanValidation";

const topics=["gearbox","pulley","pipe-network"] as const;
const path="/api/ai/mesh/experience";
const URL_LOCAL="http://127.0.0.1:3000"+path;
const fixture=async(topic:DotMeshG5Topic)=>dotMeshG53Reference(topic);
const deps=()=>({
  enabled:true,isDevelopment:true,
  apiKey:"server-key-for-test",model:"gemini-test",
  gate:createDotAliveAiGate(),generate:fixture,
});
const file=(name:string)=>readFileSync(resolve(process.cwd(),name),"utf8");
function request(args?:{
  method?:string;topic?:DotMeshG5Topic;confirmCost?:boolean;
  origin?:string;host?:string;target?:string;mime?:string;
}):Request{
  const method=args?.method??"POST";
  return new Request(args?.target??URL_LOCAL,{
    method,
    headers:{
      host:args?.host??"127.0.0.1:3000",
      origin:args?.origin??"http://127.0.0.1:3000",
      "content-type":args?.mime??"application/json",
    },
    ...(method==="GET"?{}:{
      body:JSON.stringify({
        topic:args?.topic??"gearbox",
        confirmCost:args?.confirmCost??true,
      }),
    }),
  });
}
describe("DOT Mesh G5.3 — one validated geometry + animation experience",()=>{
  it("accepts all three known-valid references atomically and without particles",()=>{
    for(const topic of topics){
      const sample=dotMeshG53Reference(topic);
      const admitted=parseDotMeshG53Proposal(sample,topic);
      expect(admitted.proposal).toEqual(sample);
      expect(admitted.geometryChanged).toBe(false);
      expect(admitted.appearanceChanged).toBe(false);
      expect(admitted.motionChanged).toBe(false);
      expect(admitted.explanationChanged).toBe(false);
      expect(admitted.animationChanged).toBe(false);
      expect(parseDotMeshG53Json(JSON.stringify(sample),topic).proposal)
        .toEqual(sample);
      expect(admitted.compiled.checkedFrames).toBeGreaterThan(50);
      expect(admitted.compiled.geometry.scene.particleCount).toBe(0);
      expect(admitted.compiled.geometry.scene.providerRequests).toBe(0);
      expect(admitted.compiled.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(admitted.compiled.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(admitted.compiled.envelope.maxX).toBeLessThanOrEqual(480);
      expect(admitted.compiled.envelope.maxY).toBeLessThanOrEqual(360);
    }
  });
  it("renders free, non-AI unified variations through the same geometry-motion gate",()=>{
    for(const topic of topics){
      const variant=dotMeshG53OfflineVariation(topic);
      expect(variant.geometryChanged).toBe(true);
      expect(variant.compiled.geometry.scene.providerRequests).toBe(0);
      expect(variant.compiled.geometry.scene.particleCount).toBe(0);
      expect(variant.compiled.checkedFrames).toBeGreaterThan(50);
      const frame=sampleDotMeshG51Frame(variant.compiled,6200);
      expect(frame.scene.triangleCount).toBeGreaterThan(100);
    }
    expect(dotMeshG53OfflineVariation("gearbox").motionChanged).toBe(true);
    expect(dotMeshG53OfflineVariation("pulley").motionChanged).toBe(true);
    expect(dotMeshG53OfflineVariation("pipe-network").motionChanged).toBe(false);
  });
  it("recompiles a genuinely changed 18-tooth gear geometry with compatible motion",()=>{
    const changed:DotMeshG53Proposal={
      ...dotMeshG53Reference("gearbox"),
      geometry:dotMeshG4GearboxVariant(18),
    };
    const accepted=parseDotMeshG53Proposal(changed,"gearbox");
    expect(accepted.geometryChanged).toBe(true);
    expect(accepted.appearanceChanged).toBe(false);
    expect(accepted.motionChanged).toBe(true);
    expect(accepted.explanationChanged).toBe(false);
    expect(accepted.animationChanged).toBe(true);
    const drive=accepted.compiled.geometry.scene.parts
      .find(p=>p.id==="drive-gear");
    expect(drive?.mesh.vertices.length).toBeGreaterThan(50);
    const state=sampleDotMeshG51Frame(accepted.compiled,3500);
    const driveRotation=state.pose("drive",3500).rotation;
    const idlerRotation=state.pose("idler",3500).rotation;
    expect(driveRotation).toBeGreaterThan(0);
    expect(idlerRotation).toBeLessThan(0);
    expect(driveRotation*18+idlerRotation*24).toBeCloseTo(0,8);
  });
  it("accepts model-modified pulley travel/captions against the exact proposed mesh",()=>{
    const baseline=dotMeshG53Reference("pulley");
    const animation:DotMeshG51Plan={
      ...baseline.animation,
      operation:{...baseline.animation.operation,kind:"pulley-lift",
        distance:30} as DotMeshG51Plan["operation"],
      beats:baseline.animation.beats.map((b,i)=>i===1
        ?{...b,caption:"Pulling downward raises the connected load while cable length remains fixed."}:b),
    };
    const geometry={
      ...baseline.geometry,
      parts:baseline.geometry.parts.map(p=>p.id==="weight"
        ?{...p,color:"#aa8866"}:p),
    };
    const result=parseDotMeshG53Proposal({
      ...baseline,geometry,animation,
    },"pulley");
    expect(result.geometryChanged).toBe(false);
    expect(result.appearanceChanged).toBe(true);
    expect(result.motionChanged).toBe(true);
    expect(result.explanationChanged).toBe(true);
    expect(result.animationChanged).toBe(true);
    const moved=sampleDotMeshG51Frame(result.compiled,6200);
    expect(moved.metrics.handleDy).toBeCloseTo(30,8);
    expect(moved.metrics.loadDy!).toBeLessThan(-20);
    expect(moved.metrics.leftCableLength!+moved.metrics.rightCableLength!)
      .toBeCloseTo(moved.metrics.totalCableLength!,8);
  });
  it("rejects unsafe fields, incorrect topics and incomplete two-part proposals",()=>{
    const gear=dotMeshG53Reference("gearbox");
    expect(()=>parseDotMeshG53Proposal({
      ...gear,execute:"JavaScript",
    },"gearbox")).toThrow("unexpected or missing");
    expect(()=>parseDotMeshG53Proposal({
      ...gear,animation:undefined,
    },"gearbox")).toThrow();
    expect(()=>parseDotMeshG53Proposal({
      ...gear,topic:"pipe-network",
    },"gearbox")).toThrow("version or topic");
    expect(()=>parseDotMeshG53Json("not JSON","gearbox"))
      .toThrow("outside JSON budget");
    expect(()=>parseDotMeshG53Json("x".repeat(31000),"gearbox"))
      .toThrow("outside JSON budget");
  });
  it("rejects a statically compilable pulley whose moving wrap is disconnected",()=>{
    const base=dotMeshG53Reference("pulley");
    const badParts=base.geometry.parts.map(p=>
      p.id==="cable-arc"&&p.shape.kind==="arc"
        ?{...p,shape:{...p.shape,center:{x:10,y:0}}}
        :p);
    const unconnected={
      ...base,geometry:{...base.geometry,parts:badParts},
    };
    expect(()=>parseDotMeshG53Proposal(unconnected,"pulley"))
      .toThrow("cable wrap is disconnected");
  });
  it("rejects geometry whose operational IDs no longer match animation targets",()=>{
    const base=dotMeshG53Reference("gearbox");
    const bad={
      ...base,geometry:{
        ...base.geometry,
        objects:base.geometry.objects.map(o=>
          o.id==="drive"?{...o,id:"input"}:o),
      },
    };
    expect(()=>parseDotMeshG53Proposal(bad,"gearbox")).toThrow();
    const badAnimation={
      ...base,animation:{
        ...base.animation,
        operation:{...base.animation.operation,
          idlerId:"invented-part"},
      },
    };
    expect(()=>parseDotMeshG53Proposal(badAnimation,"gearbox"))
      .toThrow("motion targets unknown");
  });
  it("rejects missing pipe branches and invalid stage boundaries",()=>{
    const pipe=dotMeshG53Reference("pipe-network");
    const noUpper={
      ...pipe,geometry:{...pipe.geometry,
        parts:pipe.geometry.parts.filter(p=>p.id!=="upper-walls")},
    };
    expect(()=>parseDotMeshG53Proposal(noUpper,"pipe-network")).toThrow();
    const badBeat={...pipe,animation:{
      ...pipe.animation,
      beats:pipe.animation.beats.map((b,i)=>i===2
        ?{...b,endMs:7400}:b),
    }};
    expect(()=>parseDotMeshG53Proposal(badBeat,"pipe-network"))
      .toThrow("time stages invalid");
  });
  it("has a genuinely combined prompt with one reference schema and no raw code",()=>{
    const prompt=dotMeshG53SystemInstruction("pulley");
    expect(prompt).toContain("geometry (G4 parametric mesh recipe) AND animation");
    expect(prompt).toContain('"format":"dot-mesh-experience"');
    expect(prompt).toContain("Never return raw mesh vertices");
  });
  it("GET reports availability without contacting Gemini",async()=>{
    const generate=vi.fn(fixture);
    const r=await handleDotMeshG53Http(request({method:"GET"}),{
      ...deps(),enabled:false,generate,
    });
    expect(r.status).toBe(200);
    const body=await r.json();
    expect(body).toMatchObject({
      mode:"dot-mesh-experience",enabled:false,
      locallyRestricted:true,modelVerified:false,
      configuredModel:"gemini-test",
    });
    expect(JSON.stringify(body)).not.toContain("server-key-for-test");
    expect(generate).not.toHaveBeenCalled();
  });
  it("denies production, disabled gate, remote origin, missing approval and wrong JSON type",async()=>{
    const generate=vi.fn(fixture);
    const d={...deps(),generate};
    expect((await handleDotMeshG53Http(request(),{
      ...d,isDevelopment:false,
    })).status).toBe(403);
    expect((await handleDotMeshG53Http(request(),{
      ...d,enabled:false,
    })).status).toBe(403);
    expect((await handleDotMeshG53Http(request({
      target:"https://elsewhere.invalid"+path,
    }),d)).status).toBe(403);
    expect((await handleDotMeshG53Http(request({
      origin:"https://evil.invalid",
    }),d)).status).toBe(403);
    expect((await handleDotMeshG53Http(request({
      host:"evil.invalid",
    }),d)).status).toBe(403);
    expect((await handleDotMeshG53Http(request({
      confirmCost:false,
    }),d)).status).toBe(400);
    expect((await handleDotMeshG53Http(request({
      mime:"text/plain",
    }),d)).status).toBe(415);
    expect(generate).not.toHaveBeenCalled();
  });
  it("accepts exactly one consented mock request with a cooldown and second validation",async()=>{
    const generate=vi.fn(fixture);
    const gate=createDotAliveAiGate();
    const d={...deps(),generate,gate,now:()=>1000};
    const r=await handleDotMeshG53Http(request(),d);
    expect(r.status).toBe(200);
    const data=await r.json();
    expect(data).toMatchObject({
      mode:"dot-mesh-experience",source:"gemini",
      topic:"gearbox",modelProposedGeometry:true,
      modelProposedAnimation:true,engineValidated:true,
      visualReviewRequired:true,geometryChanged:false,
      appearanceChanged:false,motionChanged:false,
      explanationChanged:false,animationChanged:false,
      persisted:false,
    });
    expect(data.experience).toEqual(dotMeshG53Reference("gearbox"));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(gate.inFlight).toBe(false);
    expect(gate.nextAllowedAt).toBe(121000);
    expect((await handleDotMeshG53Http(request(),d)).status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it("rejects injected invalid generator output and redacts internal exceptions",async()=>{
    const bad=async()=>({
      ...dotMeshG53Reference("gearbox"),
      animation:{...dotMeshG53Reference("gearbox").animation,
        operation:{kind:"eval",payload:"do bad things"}},
    } as unknown as DotMeshG53Proposal);
    const a=await handleDotMeshG53Http(request(),{
      ...deps(),generate:bad,
    });
    expect(a.status).toBe(502);
    expect(await a.json()).toMatchObject({code:"dot-plan-rejected"});
    const b=await handleDotMeshG53Http(request(),{
      ...deps(),generate:async()=>{
        throw new Error("HIDDEN_API_KEY_VALUE");
      },
    });
    expect(b.status).toBe(502);
    expect(JSON.stringify(await b.json())).not.toContain("HIDDEN_API_KEY_VALUE");
  });
  it("makes exactly one direct Gemini call returning both halves, no retries",async()=>{
    const source=dotMeshG53Reference("gearbox");
    const fetchMock=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toBe(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent",
      );
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string,string>)["x-goog-api-key"])
        .toBe("server-key-for-test");
      const p=JSON.parse(String(init?.body));
      expect(p.generationConfig.responseMimeType).toBe("application/json");
      expect(p.generationConfig.maxOutputTokens).toBeLessThanOrEqual(7500);
      expect(p.tools).toBeUndefined();
      return Response.json({
        candidates:[{finishReason:"STOP",
          content:{parts:[{text:JSON.stringify(source)}]}}],
      });
    });
    const result=await generateDotMeshG53Experience("gearbox",{
      apiKey:"server-key-for-test",model:"gemini-test",
      fetchImpl:fetchMock as typeof fetch,
    });
    expect(result).toEqual(source);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("does not retry on provider unavailability, incomplete or invalid outputs",async()=>{
    const unavailable=vi.fn(async()=>new Response("provider error",{status:503}));
    await expect(generateDotMeshG53Experience("pulley",{
      apiKey:"server-key-for-test",model:"gemini-test",
      fetchImpl:unavailable as typeof fetch,
    })).rejects.toMatchObject({code:"provider-503"});
    expect(unavailable).toHaveBeenCalledTimes(1);
    const malformed=vi.fn(async()=>Response.json({
      candidates:[{finishReason:"MAX_TOKENS",
        content:{parts:[{text:'{"unfinished":true}'}]}}],
    }));
    await expect(generateDotMeshG53Experience("pulley",{
      apiKey:"server-key-for-test",model:"gemini-test",
      fetchImpl:malformed as typeof fetch,
    })).rejects.toBeInstanceOf(DotAliveGeminiFailure);
    expect(malformed).toHaveBeenCalledTimes(1);
  });
  it("uses zero-charge client readiness then only direct POST with fresh validation",async()=>{
    const sample=dotMeshG53Reference("pipe-network");
    const mock=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toBe(path);
      if(init?.method==="GET"){
        return Response.json({
          mode:"dot-mesh-experience",enabled:true,
          configuredModel:"gemini-test",modelVerified:false,
        });
      }
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body))).toEqual({
        topic:"pipe-network",confirmCost:true,
      });
      return Response.json({
        mode:"dot-mesh-experience",topic:"pipe-network",
        source:"gemini",modelProposedGeometry:true,
        modelProposedAnimation:true,engineValidated:true,
        visualReviewRequired:true,experience:sample,
      });
    });
    expect(await dotMeshG53Readiness(mock as typeof fetch))
      .toEqual({enabled:true,configuredModel:"gemini-test"});
    const accepted=await requestDotMeshG53Experience(
      "pipe-network",mock as typeof fetch,
    );
    expect(accepted.proposal).toEqual(sample);
    expect(accepted.compiled.geometry.scene.providerRequests).toBe(0);
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("preserves G5 geometry, G5.1 offline and G5.2 animation flows",()=>{
    const home=file("components/DotAlivePreview.tsx");
    const viewer=file("components/DotMeshG51Session.tsx");
    const route=file("app/api/ai/mesh/experience/route.ts");
    const oldG5=file("app/api/ai/mesh/generate/route.ts");
    const oldG52=file("app/api/ai/mesh/animation-plan/route.ts");
    const http=file("lib/dotMeshG53Http.ts");
    expect(home).toContain("G5.3 unified AI visuals · Opt-in local testing");
    expect(home).toContain("G5.2 Gemini animation planner · Opt-in local testing");
    expect(home).toContain("G5.1 animated mechanisms · Offline mesh planner");
    expect(home).toContain("G5 Gemini mesh pilot · Opt-in local testing");
    expect(home).toContain('variant="unified-pilot"');
    expect(viewer).toContain("Geometry ");
    expect(viewer).toContain("Appearance ");
    expect(viewer).toContain("Motion ");
    expect(viewer).toContain("Explanation ");
    expect(viewer).toContain("I approve one potentially billable Gemini");
    expect(viewer).toContain("Preview a local variation · Free / No API");
    expect(viewer).toContain("Offline local variation · NOT Gemini");
    expect(route).toContain('DOT_MESH_G53_LOCAL_ENABLED==="true"');
    expect(route).toContain('NODE_ENV==="development"');
    expect(http).toContain("raw.confirmCost!==true");
    expect(oldG5).toContain('DOT_MESH_G5_LOCAL_ENABLED==="true"');
    expect(oldG52).toContain('DOT_MESH_G52_LOCAL_ENABLED==="true"');
    expect(viewer).not.toContain("GEMINI_API_KEY");
    expect(viewer).not.toContain("x-goog-api-key");
  });
});
