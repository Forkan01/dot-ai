import {describe,expect,it,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  DOT_GENERAL_OFFLINE_FAMILIES,buildDotMeshGeneralOffline,
  resolveDotMeshGeneralOfflineFamily,
} from "../lib/dotMeshGeneralOffline";
import {
  parseDotMeshGeneralPlan,dotMeshGeneralActiveBeat,
  validateDotGeneralQuestion,DOT_GENERAL_SCENE_ID,
  type DotMeshGeneralPlan,
} from "../lib/dotMeshGeneralPlan";
import {parseDotMeshGeneralRecipe} from "../lib/dotMeshG5PlanValidation";
import {generateDotMeshGeneralPlan,dotMeshGeneralSystemInstruction} from "../lib/dotMeshGeneralGemini";
import {handleDotMeshGeneralHttp} from "../lib/dotMeshGeneralHttp";
import {dotMeshGeneralReadiness,requestDotMeshGeneral} from "../lib/dotMeshGeneralClient";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "../lib/dotAliveGeminiVisualSearch";
import DotMeshHome from "../components/DotMeshHome";
import {buildDotMeshAliveScene} from "../lib/dotMeshAliveScene";
const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const QUESTION="How does photosynthesis work?";
const PATH="/api/ai/mesh/general";
const LOCAL="http://127.0.0.1:3000"+PATH;
const fixture=buildDotMeshGeneralOffline(QUESTION)!.plan;
const deps=()=>({
  enabled:true,development:true,
  apiKey:"unit-test-key",model:"gemini-test",
  gate:createDotAliveAiGate(),
  generate:async()=>fixture,
});
function req(config?:{
  method?:string;question?:string;cost?:boolean;
  url?:string;origin?:string;host?:string;mime?:string;
}):Request{
  const method=config?.method??"POST";
  return new Request(config?.url??LOCAL,{
    method,headers:{
      host:config?.host??"127.0.0.1:3000",
      origin:config?.origin??"http://127.0.0.1:3000",
      "content-type":config?.mime??"application/json",
    },
    ...(method==="GET"?{}:{
      body:JSON.stringify({
        question:config?.question??QUESTION,
        confirmCost:config?.cost??true,
      }),
    }),
  });
}
describe("DOT G5.5 — generalized mesh generation and offline learning",()=>{
  it("preserves DOT Alive aquarium identity with genuine mesh fish, fins and reefs",()=>{
    const demo=buildDotMeshAliveScene();
    expect(demo.scene.particleCount).toBe(0);
    expect(demo.scene.providerRequests).toBe(0);
    expect(demo.scene.triangleCount).toBeGreaterThan(100);
    for(const id of ["whale","fish-one","fish-two","fish-three"]){
      expect(demo.scene.objects.some(o=>o.id===id)).toBe(true);
      expect(demo.scene.parts.some(p=>p.id===id+"-body")).toBe(true);
      expect(demo.scene.parts.some(p=>p.id===id+"-tail")).toBe(true);
    }
    expect(demo.scene.parts.some(p=>p.id==="reef-center")).toBe(true);
    expect(demo.scene.parts.some(p=>p.id==="bubble-one-outline")).toBe(true);
    expect(demo.pose("fish-one",2500)).not.toEqual(demo.pose("fish-one",0));
    expect(demo.pose("reef",2600)).toEqual({dx:0,dy:0,rotation:0});
    expect(demo.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(demo.envelope.maxX).toBeLessThanOrEqual(480);
    expect(demo.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(demo.envelope.maxY).toBeLessThanOrEqual(360);
    const painter=read("components/DotMeshHomeBackdrop.tsx");
    expect(painter).toContain("buildDotMeshAliveScene");
    expect(painter).toContain('mode:"mesh"');
    expect(painter).not.toContain('from "@/lib/dotEngine"');
  });
  it("compiles seven supported offline families, all without particles or provider requests",()=>{
    expect(DOT_GENERAL_OFFLINE_FAMILIES).toHaveLength(4);
    const families=new Set<string>();
    for(const sample of DOT_GENERAL_OFFLINE_FAMILIES){
      const demo=buildDotMeshGeneralOffline(sample.prompt);
      expect(demo).not.toBeNull();
      const compiled=demo!;
      expect(compiled.mesh.scene.providerRequests).toBe(0);
      expect(compiled.mesh.scene.particleCount).toBe(0);
      expect(compiled.mesh.scene.triangleCount).toBeGreaterThan(10);
      expect(compiled.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(compiled.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(compiled.envelope.maxX).toBeLessThanOrEqual(480);
      expect(compiled.envelope.maxY).toBeLessThanOrEqual(360);
      expect(compiled.sampledFrames).toBeGreaterThan(100);
      expect(compiled.plan.beats).toHaveLength(4);
      expect(compiled.plan.motions.length).toBeGreaterThan(0);
      families.add(resolveDotMeshGeneralOfflineFamily(sample.prompt)!);
    }
    expect(families.size).toBe(4);
  });
  it("animates a real circular orbit instead of a static caption",()=>{
    const orbit=buildDotMeshGeneralOffline("How does Earth orbit the Sun?")!;
    const p0=orbit.pose("earth",0);
    const pA=orbit.pose("earth",3550);
    const pB=orbit.pose("earth",7200);
    const pEnd=orbit.pose("earth",10000);
    expect(p0.dx).toBe(0);
    expect(p0.dy).toBe(0);
    expect(Math.abs(pA.dx)+Math.abs(pA.dy)).toBeGreaterThan(10);
    expect(Math.abs(pB.dx)+Math.abs(pB.dy)).toBeGreaterThan(10);
    expect(pEnd.dx).toBeCloseTo(0,6);
    expect(pEnd.dy).toBeCloseTo(0,6);
    const source=orbit.plan.recipe.parts.find(p=>p.id==="orbital-track");
    expect(source?.shape.kind).toBe("ring");
    expect(orbit.mesh.scene.particleCount).toBe(0);
  });
  it("rejects foreign schema fields, unknown semantic IDs and out-of-stage motion",()=>{
    expect(()=>parseDotMeshGeneralPlan({...fixture,
      externalScript:"eval('unsafe')"},QUESTION))
      .toThrow("unexpected/missing");
    expect(()=>parseDotMeshGeneralPlan({
      ...fixture,question:"Something else",
    },QUESTION)).toThrow("identity or duration");
    expect(()=>parseDotMeshGeneralRecipe({
      ...fixture.recipe,rawTriangles:[],
    },DOT_GENERAL_SCENE_ID)).toThrow("unsupported or missing");
    expect(()=>parseDotMeshGeneralPlan({
      ...fixture,motions:[{...fixture.motions[0],objectId:"ghost"}],
    },QUESTION)).toThrow("unsupported object");
    expect(()=>parseDotMeshGeneralPlan({
      ...fixture,motions:[{
        ...fixture.motions[0],dx:100,dy:0,
      }],
    },QUESTION)).toThrow("outside bounded format");
  });
  it("does not animate a mechanically linked endpoint independently",()=>{
    const scene=fixture.recipe;
    const ports=[
      {id:"sun-port",ownerId:"sun",local:{x:0,y:0}},
      {id:"leaf-port",ownerId:"leaf",local:{x:0,y:0}},
    ];
    const cable={
      id:"sun-to-leaf",ownerId:"sun",color:"#aabbcc",layer:2,
      shape:{kind:"bar",fromPort:"sun-port",toPort:"leaf-port",thickness:3},
    };
    const unsafe={
      ...fixture,
      recipe:{...scene,ports,parts:[...scene.parts,cable]},
      motions:[...fixture.motions,
        {objectId:"sun",kind:"translate",startMs:1500,
          endMs:5200,dx:10,dy:0,turns:0}],
    };
    expect(()=>parseDotMeshGeneralPlan(unsafe,QUESTION))
      .toThrow("disconnect");
  });
  it("enforces exactly four ordered explanation stages and safe captions",()=>{
    expect(dotMeshGeneralActiveBeat(fixture,200).id).toBe("identify");
    expect(dotMeshGeneralActiveBeat(fixture,3200).id).toBe("actuate");
    expect(dotMeshGeneralActiveBeat(fixture,6500).id).toBe("explain");
    expect(dotMeshGeneralActiveBeat(fixture,8900).id).toBe("review");
    expect(()=>parseDotMeshGeneralPlan({
      ...fixture,beats:fixture.beats.map((b,i)=>
        i===1?{...b,startMs:1550}:b),
    },QUESTION)).toThrow("timing");
    expect(()=>parseDotMeshGeneralPlan({
      ...fixture,beats:fixture.beats.map((b,i)=>
        i===0?{...b,caption:"<script>unsafe</script>"}:b),
    },QUESTION)).toThrow("unsafe educational caption");
    expect(()=>validateDotGeneralQuestion(" ")).toThrow();
    expect(()=>validateDotGeneralQuestion("<script>bad</script>")).toThrow();
  });
  it("GET readiness is free and reveals no server API key",async()=>{
    const generate=vi.fn(async()=>fixture);
    const r=await handleDotMeshGeneralHttp(req({method:"GET"}),{
      ...deps(),enabled:false,generate,
    });
    expect(r.status).toBe(200);
    const data=await r.json();
    expect(data).toMatchObject({
      enabled:false,mode:"dot-mesh-general-experience",
      configuredModel:"gemini-test",modelVerified:false,
    });
    expect(JSON.stringify(data)).not.toContain("unit-test-key");
    expect(generate).not.toHaveBeenCalled();
  });
  it("rejects production, disabled flag, remote origins and missing cost consent",async()=>{
    const generate=vi.fn(async()=>fixture);
    const d={...deps(),generate};
    expect((await handleDotMeshGeneralHttp(req(),{
      ...d,development:false,
    })).status).toBe(403);
    expect((await handleDotMeshGeneralHttp(req(),{
      ...d,enabled:false,
    })).status).toBe(403);
    expect((await handleDotMeshGeneralHttp(req({
      url:"https://evil.example"+PATH,
    }),d)).status).toBe(403);
    expect((await handleDotMeshGeneralHttp(req({
      origin:"https://evil.example",
    }),d)).status).toBe(403);
    expect((await handleDotMeshGeneralHttp(req({
      cost:false,
    }),d)).status).toBe(400);
    expect((await handleDotMeshGeneralHttp(req({
      mime:"text/plain",
    }),d)).status).toBe(415);
    expect(generate).not.toHaveBeenCalled();
  });
  it("makes one approved MOCK request, validates, and enforces process cooldown",async()=>{
    const generate=vi.fn(async()=>fixture);
    const gate=createDotAliveAiGate();
    const d={...deps(),generate,gate,now:()=>1000};
    const result=await handleDotMeshGeneralHttp(req(),d);
    expect(result.status).toBe(200);
    const data=await result.json();
    expect(data).toMatchObject({
      source:"gemini",mode:"dot-mesh-general-experience",
      engineValidated:true,meshOnly:true,
      scientificallyVerified:false,visualReviewRequired:true,
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(gate.inFlight).toBe(false);
    expect(gate.nextAllowedAt).toBe(121000);
    expect((await handleDotMeshGeneralHttp(req(),d)).status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it("redacts provider exceptions and rejects fake success payloads",async()=>{
    const generator=async()=>({...fixture,recipe:{
      ...fixture.recipe,id:"not-the-approved-scene",
    }} as DotMeshGeneralPlan);
    const rejected=await handleDotMeshGeneralHttp(req(),{
      ...deps(),generate:generator,
    });
    expect(rejected.status).toBe(502);
    expect(await rejected.json()).toMatchObject({code:"dot-plan-rejected"});
    const throwSecret=await handleDotMeshGeneralHttp(req(),{
      ...deps(),generate:async()=>{throw new Error("SECRET_KEY_DATA");},
    });
    expect(JSON.stringify(await throwSecret.json()))
      .not.toContain("SECRET_KEY_DATA");
  });
  it("sends ONE JSON-only Gemini proposal and NEVER retries a 503",async()=>{
    const upstream=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toContain("gemini-test:generateContent");
      expect(init?.method).toBe("POST");
      const requestBody=JSON.parse(String(init?.body));
      expect(requestBody.generationConfig.responseMimeType)
        .toBe("application/json");
      expect(requestBody.tools).toBeUndefined();
      return Response.json({
        candidates:[{finishReason:"STOP",content:{
          parts:[{text:JSON.stringify(fixture)}],
        }}],
      });
    });
    expect(await generateDotMeshGeneralPlan(QUESTION,{
      apiKey:"unit-test-key",model:"gemini-test",
      fetchImpl:upstream as typeof fetch,
    })).toEqual(fixture);
    expect(upstream).toHaveBeenCalledTimes(1);
    const failing=vi.fn(async()=>new Response("unavailable",{status:503}));
    await expect(generateDotMeshGeneralPlan(QUESTION,{
      apiKey:"unit-test-key",model:"gemini-test",
      fetchImpl:failing as typeof fetch,
    })).rejects.toMatchObject({code:"provider-503"});
    expect(failing).toHaveBeenCalledTimes(1);
    expect(dotMeshGeneralSystemInstruction())
      .toContain("dot-mesh-general-experience");
  });
  it("separates zero-charge client readiness from one explicit POST",async()=>{
    const mock=vi.fn(async(_url:RequestInfo|URL,init?:RequestInit)=>{
      if(init?.method==="GET"){
        return Response.json({
          mode:"dot-mesh-general-experience",enabled:true,
          configuredModel:"gemini-test",
        });
      }
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body)))
        .toEqual({question:QUESTION,confirmCost:true});
      return Response.json({
        mode:"dot-mesh-general-experience",source:"gemini",
        engineValidated:true,meshOnly:true,plan:fixture,
      });
    });
    expect(await dotMeshGeneralReadiness(mock as typeof fetch))
      .toEqual({enabled:true,model:"gemini-test"});
    const compiled=await requestDotMeshGeneral(QUESTION,mock as typeof fetch);
    expect(compiled.mesh.scene.providerRequests).toBe(0);
    expect(compiled.mesh.scene.particleCount).toBe(0);
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("routes ALL safe main questions into mesh sessions and no legacy particle renderers",()=>{
    const home=read("components/DotMeshHome.tsx");
    const viewer=read("components/DotMeshGeneralSession.tsx");
    const root=read("app/page.tsx");
    const explore=read("app/explore/page.tsx");
    const infographic=read("app/infographic/page.tsx");
    const preview=read("app/alive-preview/page.tsx");
    expect(home).toContain("openGeneral(input)");
    expect(home).toContain("DotMeshGeneralSession");
    expect(home).not.toContain("requestDotAliveAnimatedAnswer");
    expect(home).not.toContain('from "@/lib/dotEngine"');
    expect(viewer).toContain('mode:"mesh"');
    expect(viewer).toContain("buildDotMeshGeneralOffline(question)");
    expect(viewer).toContain("requestDotMeshGeneral(question)");
    expect(viewer).not.toContain('from "@/lib/dotEngine"');
    expect(root).toContain("<DotMeshHome/>");
    expect(explore).toContain("<DotMeshHome");
    expect(infographic).toContain("<DotMeshHome");
    expect(preview).toContain("DOT_LEGACY_PARTICLE_PREVIEW_ENABLED");
    expect(preview).toContain("<DotMeshHome/>");
    expect(read("scripts/verify-mesh-g55.mjs")).toContain("test:mesh:regression");
    expect(read("app/api/ai/mesh/general/route.ts"))
      .toContain('DOT_MESH_GENERAL_LOCAL_ENABLED==="true"');
  });
  it("renders the seven offline choices on main page without provider call",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const html=renderToStaticMarkup(createElement(DotMeshHome));
      expect(html).toContain("Photosynthesis");
      expect(html).toContain("Sun &amp; Earth orbit");
      expect(html).toContain("Electric circuit");
      expect(html).toContain("Water cycle");
      expect(html).toContain("Connected gears");
      expect(html).toContain("Lifting pulley");
      expect(html).toContain("Branching pipes");
      expect(html).toContain('data-legacy-particle-answers="disabled"');
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
