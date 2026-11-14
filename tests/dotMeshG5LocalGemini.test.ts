import {describe,it,expect,vi} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  parseDotMeshG5Proposal,parseDotMeshG5Json,
  DOT_MESH_G5_TASKS,DOT_MESH_G5_TOPICS,
  type DotMeshG5Topic,
} from "../lib/dotMeshG5PlanValidation";
import {
  DOT_MESH_G4_GEARBOX,DOT_MESH_G4_PULLEY,DOT_MESH_G4_PIPE,
  dotMeshG4Recipe,buildDotMeshG4Demo,
} from "../lib/dotMeshG4Examples";
import {
  compileDotMeshRecipe,
  type DotMeshRecipeV1,
} from "../lib/dotMeshG4Recipes";
import {
  generateDotMeshG5Recipe,dotMeshG5SystemInstruction,
} from "../lib/dotMeshG5Gemini";
import {handleDotMeshG5Http} from "../lib/dotMeshG5Http";
import {dotMeshG5Ready,dotMeshG5Readiness,requestDotMeshG5} from "../lib/dotMeshG5Client";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "../lib/dotAliveGeminiVisualSearch";

const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const path="/api/ai/mesh/generate";
const local="http://127.0.0.1:3000"+path;
const body=(topic:DotMeshG5Topic="gearbox",confirmCost=true)=>
  JSON.stringify({topic,confirmCost});
function request(input?:{
  method?:string;topic?:DotMeshG5Topic;confirmCost?:boolean;
  origin?:string;host?:string;contentType?:string;target?:string;
}):Request{
  const method=input?.method??"POST";
  return new Request(input?.target??local,{
    method,
    headers:{
      "host":input?.host??"127.0.0.1:3000",
      "origin":input?.origin??"http://127.0.0.1:3000",
      "content-type":input?.contentType??"application/json",
    },
    ...(method==="GET"?{}:{
      body:body(input?.topic,input?.confirmCost??true),
    }),
  });
}
const fixture=async(topic:DotMeshG5Topic)=>dotMeshG4Recipe(topic);
const enabled=()=>({
  enabled:true,isDevelopment:true,apiKey:"test-key",model:"gemini-test",
  gate:createDotAliveAiGate(),generate:fixture,
});

describe("DOT G5 — controlled Gemini mesh plan admission",()=>{
  it("accepts all G4 references via strict untrusted provider boundary",()=>{
    expect(DOT_MESH_G5_TOPICS).toEqual(["gearbox","pulley","pipe-network"]);
    for(const topic of DOT_MESH_G5_TOPICS){
      const reference=dotMeshG4Recipe(topic);
      const parsed=parseDotMeshG5Proposal(reference,topic);
      const json=parseDotMeshG5Json(JSON.stringify(reference),topic);
      expect(parsed).toEqual(reference);
      expect(json).toEqual(reference);
      expect(compileDotMeshRecipe(parsed).scene.particleCount).toBe(0);
      expect(buildDotMeshG4Demo(topic).scene.triangleCount).toBeGreaterThan(100);
      expect(DOT_MESH_G5_TASKS[topic]).toContain("?");
    }
  });

  it("rejects extra fields, foreign operations, arbitrary markup and identity changes",()=>{
    const extra={...DOT_MESH_G4_GEARBOX,sourceCode:"alert(1)"};
    expect(()=>parseDotMeshG5Proposal(extra,"gearbox"))
      .toThrow("unsupported or missing JSON field");
    const mismatched={...DOT_MESH_G4_GEARBOX,id:"pulley"};
    expect(()=>parseDotMeshG5Proposal(mismatched,"gearbox")).toThrow("identity");
    const badMarkup={...DOT_MESH_G4_GEARBOX,title:"<img src=x onerror=alert(1)>"};
    expect(()=>parseDotMeshG5Proposal(badMarkup,"gearbox")).toThrow("unsafe");
    const badShape=structuredClone(DOT_MESH_G4_GEARBOX) as unknown as
      {parts:Array<{shape:{kind:string}}>};
    badShape.parts[2].shape.kind="script";
    expect(()=>parseDotMeshG5Proposal(badShape,"gearbox")).toThrow("unknown mesh");
    const badPart={...DOT_MESH_G4_GEARBOX,
      parts:DOT_MESH_G4_GEARBOX.parts.map(p=>p.id==="drive-gear"
        ?{...p,ownerId:"missing-object"}:p)};
    expect(()=>parseDotMeshG5Proposal(badPart,"gearbox")).toThrow();
  });

  it("rejects mechanically incomplete but otherwise renderable proposals",()=>{
    const only2Gears={...DOT_MESH_G4_GEARBOX,
      parts:DOT_MESH_G4_GEARBOX.parts.filter(p=>p.id!=="output-gear")};
    expect(()=>parseDotMeshG5Proposal(only2Gears,"gearbox")).toThrow("meshing mechanics");
    const noCable={
      ...DOT_MESH_G4_PULLEY,
      parts:DOT_MESH_G4_PULLEY.parts.filter(p=>p.id!=="cable-arc"),
    };
    expect(()=>parseDotMeshG5Proposal(noCable,"pulley"))
      .toThrow("connected cable geometry");
    const noBranch={
      ...DOT_MESH_G4_PIPE,
      parts:DOT_MESH_G4_PIPE.parts.filter(p=>p.id!=="lower-walls"),
    };
    expect(()=>parseDotMeshG5Proposal(noBranch,"pipe-network"))
      .toThrow("connected hollow branches");
    const noContact={...DOT_MESH_G4_PULLEY,
      constraints:DOT_MESH_G4_PULLEY.constraints.filter(c=>c.kind!=="port-in-box")};
    expect(()=>parseDotMeshG5Proposal(noContact,"pulley"))
      .toThrow("connected cable geometry");
  });

  it("rejects stage violations, bad JSON, and nonfinite parameters",()=>{
    const impossible={...DOT_MESH_G4_GEARBOX,
      objects:DOT_MESH_G4_GEARBOX.objects.map(o=>
        o.id==="housing"?{...o,pivot:{x:475,y:190}}:o),
    };
    expect(()=>parseDotMeshG5Proposal(impossible,"gearbox")).toThrow();
    expect(()=>parseDotMeshG5Json("not-json","gearbox")).toThrow();
    expect(()=>parseDotMeshG5Json("x".repeat(19000),"gearbox")).toThrow();
    const nans={...DOT_MESH_G4_GEARBOX,
      parts:DOT_MESH_G4_GEARBOX.parts.map(p=>
        p.id==="drive-gear"&&p.shape.kind==="gear"
          ?{...p,shape:{...p.shape,module:NaN}}:p),
    };
    expect(()=>parseDotMeshG5Proposal(nans,"gearbox")).toThrow("numeric");
  });

  it("models only 2D parametric construction, with no triangle/code delegation",()=>{
    const prompt=dotMeshG5SystemInstruction("gearbox");
    expect(prompt).toContain("480x360");
    expect(prompt).toContain("triangle vertex/index buffers");
    expect(prompt).toContain('"format":"dot-mesh-recipe"');
    expect(prompt).toContain('"id":"gearbox"');
    expect(prompt).not.toContain("API KEY");
  });

  it("GET returns readiness without any billable provider call",async()=>{
    const generate=vi.fn(fixture);
    const deps={...enabled(),enabled:false,generate};
    const res=await handleDotMeshG5Http(request({method:"GET"}),deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      enabled:false,mode:"dot-mesh-recipe",locallyRestricted:true,
      configuredModel:"gemini-test",modelVerified:false,
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it("refuses production, disabled flags, foreign origins and missing confirmation",async()=>{
    const generate=vi.fn(fixture);
    const deps={...enabled(),generate};
    expect((await handleDotMeshG5Http(request(),{
      ...deps,isDevelopment:false,
    })).status).toBe(403);
    expect((await handleDotMeshG5Http(request(),{
      ...deps,enabled:false,
    })).status).toBe(403);
    expect((await handleDotMeshG5Http(request({
      origin:"http://evil.example",
    }),deps)).status).toBe(403);
    expect((await handleDotMeshG5Http(request({
      target:"https://example.com"+path,
    }),deps)).status).toBe(403);
    expect((await handleDotMeshG5Http(request({
      host:"evil.example",
    }),deps)).status).toBe(403);
    expect((await handleDotMeshG5Http(request({
      confirmCost:false,
    }),deps)).status).toBe(400);
    expect((await handleDotMeshG5Http(request({
      contentType:"text/plain",
    }),deps)).status).toBe(415);
    expect(generate).not.toHaveBeenCalled();
  });

  it("allows one explicitly approved server call and checks the returned scene again",async()=>{
    const generate=vi.fn(fixture);
    const gate=createDotAliveAiGate();
    const deps={...enabled(),gate,generate,now:()=>1000};
    const res=await handleDotMeshG5Http(request(),deps);
    expect(res.status).toBe(200);
    const output=await res.json();
    expect(output).toMatchObject({
      topic:"gearbox",source:"gemini",mode:"dot-mesh-recipe",
      modelGenerated:true,visualReviewRequired:true,
      scientificallyVerified:false,persisted:false,
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(gate.inFlight).toBe(false);
    expect(gate.nextAllowedAt).toBe(121000);
    expect((await handleDotMeshG5Http(request(),deps)).status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("redacts model errors and blocks invalid injected generator proposals",async()=>{
    const bad=vi.fn(async()=>({
      ...DOT_MESH_G4_GEARBOX,id:"unrelated",
    } as DotMeshRecipeV1));
    const res=await handleDotMeshG5Http(request(),{
      ...enabled(),generate:bad,
    });
    expect(res.status).toBe(502);
    const output=await res.json();
    expect(output.code).toBe("dot-plan-rejected");
    expect(JSON.stringify(output)).not.toContain("unrelated");
    const crash=await handleDotMeshG5Http(request(),{
      ...enabled(),generate:async()=>{throw new Error("SECRET_KEY_ABC");},
    });
    expect(crash.status).toBe(502);
    expect(JSON.stringify(await crash.json())).not.toContain("SECRET_KEY_ABC");
  });

  it("uses one direct Gemini request, with JSON only and a bounded response",async()=>{
    const answer=JSON.stringify(DOT_MESH_G4_GEARBOX);
    const fetchMock=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toBe(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent",
      );
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string,string>)["x-goog-api-key"]).toBe("test-key");
      const payload=JSON.parse(String(init?.body));
      expect(payload.generationConfig.responseMimeType).toBe("application/json");
      expect(payload.generationConfig.maxOutputTokens).toBeLessThanOrEqual(3500);
      expect(payload.tools).toBeUndefined();
      return new Response(JSON.stringify({
        candidates:[{finishReason:"STOP",content:{parts:[{text:answer}]}}],
      }),{status:200});
    });
    const generated=await generateDotMeshG5Recipe("gearbox",{
      apiKey:"test-key",model:"gemini-test",fetchImpl:fetchMock as typeof fetch,
    });
    expect(generated).toEqual(DOT_MESH_G4_GEARBOX);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const permittedKinds=new Set<string>([
      "gear","ring","disk","box","bar","tube-walls","arc","curve",
    ]);
    expect(generated.parts.every(p=>permittedKinds.has(p.shape.kind))).toBe(true);
  });

  it("never retries on provider failures or truncated/malformed responses",async()=>{
    const cases=[
      [400,"provider-400"],[403,"provider-403"],[429,"provider-429"],
      [500,"provider-500"],[502,"provider-502"],[503,"provider-503"],
      [504,"provider-504"],[599,"provider-5xx"],
    ] as const;
    for(const [status,expected] of cases){
      const fetchMock=vi.fn(async()=>new Response("secret provider body",{status}));
      await expect(generateDotMeshG5Recipe("gearbox",{
        apiKey:"test-key",model:"gemini-test",fetchImpl:fetchMock as typeof fetch,
      })).rejects.toMatchObject({code:expected});
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
    const fetchMock=vi.fn(async()=>new Response(JSON.stringify({
      candidates:[{finishReason:"MAX_TOKENS",content:{parts:[{text:"{}"}]}}],
    })));
    await expect(generateDotMeshG5Recipe("gearbox",{
      apiKey:"test-key",model:"gemini-test",fetchImpl:fetchMock as typeof fetch,
    })).rejects.toBeInstanceOf(DotAliveGeminiFailure);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("client readiness and billable click use separate GET/POST boundaries",async()=>{
    const localFetch=vi.fn(async(url:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(url)).toBe("/api/ai/mesh/generate");
      if(init?.method==="GET"){
        return Response.json({enabled:true,mode:"dot-mesh-recipe"});
      }
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body))).toEqual({
        topic:"pulley",confirmCost:true,
      });
      return Response.json({
        recipe:DOT_MESH_G4_PULLEY,topic:"pulley",source:"gemini",
        mode:"dot-mesh-recipe",modelGenerated:true,
        visualReviewRequired:true,
      });
    });
    expect(await dotMeshG5Ready(localFetch as typeof fetch)).toBe(true);
    expect(await requestDotMeshG5("pulley",localFetch as typeof fetch))
      .toEqual(DOT_MESH_G4_PULLEY);
    expect(localFetch).toHaveBeenCalledTimes(2);
  });

  it("shows configured model without querying Gemini and exposes sanitized 503 errors",async()=>{
    const readinessFetch=vi.fn(async()=>Response.json({
      enabled:true,mode:"dot-mesh-recipe",
      configuredModel:"gemini-test",modelVerified:false,
    }));
    expect(await dotMeshG5Readiness(readinessFetch as typeof fetch)).toEqual({
      enabled:true,configuredModel:"gemini-test",
    });
    expect(readinessFetch).toHaveBeenCalledTimes(1);
    const failedFetch=vi.fn(async()=>Response.json(
      {error:"Provider failed",code:"provider-503"},{status:502},
    ));
    await expect(requestDotMeshG5(
      "gearbox",failedFetch as typeof fetch,
    )).rejects.toThrow("provider-503");
    expect(failedFetch).toHaveBeenCalledTimes(1);
  });

  it("preserves homepage, G1–G4, BYOK and disabled-by-default feature flags",()=>{
    const home=read("components/DotAlivePreview.tsx");
    const client=read("components/DotMeshG5Session.tsx");
    const route=read("app/api/ai/mesh/generate/route.ts");
    const http=read("lib/dotMeshG5Http.ts");
    const byok=read("lib/byokPrivateHostComposition.ts");
    expect(home).toContain("G5 Gemini mesh pilot · Opt-in local testing");
    expect(home).toContain("G4 parametric construction · Offline mesh engine");
    expect(home).toContain("G3 target-driven robot · Offline mesh IK");
    expect(home).toContain("Real mesh + DOT particles · Offline engine demo");
    expect(client).toContain('mode:"mesh"');
    expect(client).toContain("I approve one potentially billable Gemini request");
    expect(route).toContain('DOT_MESH_G5_LOCAL_ENABLED==="true"');
    expect(route).toContain('NODE_ENV==="development"');
    expect(http).toContain('raw.confirmCost!==true');
    expect(byok).toContain("BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false");
    expect(client).not.toContain("GEMINI_API_KEY");
    expect(client).not.toContain("x-goog-api-key");
    expect(http).not.toContain("console.log(");
  });
});
