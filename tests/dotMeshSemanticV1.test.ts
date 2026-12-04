import {describe,expect,it,vi} from "vitest";
import {
  DOT_MESH_SEMANTIC_FORMAT,
  parseDotMeshSemanticPlan,
  parseDotMeshSemanticJson,
  compileDotMeshSemanticPlan,
  dotMeshSemanticSystemInstruction,
  type DotMeshSemanticPlanV1,
} from "../lib/dotMeshSemanticV1";
import {parseDotMeshGeneralPlan} from "../lib/dotMeshGeneralPlan";
import {buildDotMeshSemanticPreview} from "../lib/dotMeshSemanticPreviews";
import {scoreDotMeshGeneralVisualQuality} from "../lib/dotMeshGeneralVisualQuality";
import {generateDotMeshGeneralPlan} from "../lib/dotMeshGeneralGemini";
import {handleDotMeshGeneralHttp} from "../lib/dotMeshGeneralHttp";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";

const QUESTION="How do neural networks work?";
const compact:DotMeshSemanticPlanV1={
  format:DOT_MESH_SEMANTIC_FORMAT,version:1,question:QUESTION,
  concepts:[
    {id:"input-layer",label:"Input neurons",role:"source"},
    {id:"hidden-layer",label:"Hidden layer",role:"process"},
    {id:"output-layer",label:"Output neurons",role:"result"},
  ],
  relations:[
    {from:"input-layer",to:"hidden-layer",kind:"flow"},
    {from:"hidden-layer",to:"output-layer",kind:"flow"},
  ],
  summary:"Signals pass through connected neurons where intermediate layers transform information.",
  limitation:"This diagram simplifies weights, learning, activation functions and network scale.",
};
const generic:DotMeshSemanticPlanV1={
  ...compact,
  question:"How does a simple processing pipeline work?",
  concepts:[
    {id:"source",label:"Input source",role:"source"},
    {id:"processor",label:"Processing stage",role:"process"},
    {id:"result",label:"Final output",role:"result"},
  ],
  relations:[
    {from:"source",to:"processor",kind:"flow"},
    {from:"processor",to:"result",kind:"flow"},
  ],
  summary:"A process transforms source information into a useful output.",
  limitation:"This is a conceptual diagram and omits implementation specifics.",
};
const candidate=(value:string)=>Response.json({
  candidates:[{finishReason:"STOP",content:{parts:[{text:value}]}}],
});
const opts=(fetchImpl:typeof fetch)=>({
  apiKey:"test-only-key",model:"test-gemini",fetchImpl,
});

describe("DOT Mesh hybrid semantic V1 — local compiler and one provider call",()=>{
  it("accepts exact, bounded compact concepts without mesh instructions",()=>{
    expect(parseDotMeshSemanticJson(JSON.stringify(compact),QUESTION))
      .toEqual(compact);
    const prompt=dotMeshSemanticSystemInstruction();
    expect(prompt).toContain("dot-mesh-semantic-v1");
    expect(prompt).toContain("dot-mesh-general-experience locally");
    expect(prompt).toContain("Do NOT generate mesh parts");
    expect(prompt).toContain("concepts, relations, summary, limitation");
    expect(prompt).toContain("Return ONLY final JSON");
    expect(prompt.length).toBeLessThan(4200);
  });

  it("builds real linked mesh geometry, local cue motion and existing validated output",()=>{
    const compiled=compileDotMeshSemanticPlan(generic);
    expect(compiled.plan.format).toBe("dot-mesh-general-experience");
    expect(compiled.plan.question).toBe(generic.question);
    expect(compiled.plan.recipe.objects).toHaveLength(4);
    expect(compiled.plan.recipe.parts.filter(p=>p.shape.kind==="bar"))
      .toHaveLength(2);
    expect(compiled.plan.recipe.ports).toHaveLength(4);
    expect(compiled.plan.recipe.constraints).toEqual([]);
    expect(compiled.plan.motions).toHaveLength(1);
    expect(compiled.plan.motions[0].objectId).toBe("dot-signal");
    expect(compiled.mesh.scene.particleCount).toBe(0);
    expect(compiled.mesh.scene.providerRequests).toBe(0);
    expect(compiled.mesh.scene.triangleCount).toBeGreaterThan(100);
    expect(compiled.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxX).toBeLessThanOrEqual(480);
    expect(compiled.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxY).toBeLessThanOrEqual(360);
    expect(compiled.pose("dot-signal",3200))
      .not.toEqual(compiled.pose("dot-signal",0));
    expect(scoreDotMeshGeneralVisualQuality(compiled).accepted).toBe(true);
    expect(parseDotMeshGeneralPlan(compiled.plan,generic.question).plan)
      .toEqual(compiled.plan);
  });

  it("constructs a useful bounded layout even with no requested relations",()=>{
    const disconnected={...generic,relations:[]};
    const compiled=compileDotMeshSemanticPlan(disconnected);
    expect(compiled.plan.recipe.ports).toHaveLength(0);
    expect(compiled.plan.recipe.parts.some(p=>p.shape.kind==="bar"))
      .toBe(false);
    expect(compiled.plan.motions[0].objectId).toBe("source");
    expect(compiled.pose("source",3200))
      .not.toEqual(compiled.pose("source",0));
    expect(scoreDotMeshGeneralVisualQuality(compiled).accepted).toBe(true);
  });

  it("builds a recognizable 3-3-2 neuron diagram without a new provider request",()=>{
    const scene=compileDotMeshSemanticPlan(compact);
    expect(scene.plan.recipe.objects).toHaveLength(4);
    expect(scene.plan.recipe.parts.filter(p=>p.shape.kind==="disk"))
      .toHaveLength(9);
    expect(scene.plan.recipe.parts.filter(p=>p.shape.kind==="bar"))
      .toHaveLength(15);
    expect(scene.plan.recipe.parts).toHaveLength(24);
    expect(scene.plan.recipe.ports).toHaveLength(8);
    expect(scene.plan.recipe.parts.some(p=>p.id==="signal-marker"))
      .toBe(true);
    expect(scene.plan.beats[0].caption).toContain("simplified neural network");
    expect(scene.mesh.scene.particleCount).toBe(0);
    expect(scene.mesh.scene.providerRequests).toBe(0);
    expect(scoreDotMeshGeneralVisualQuality(scene).accepted).toBe(true);
    expect(scene.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(scene.envelope.maxX).toBeLessThanOrEqual(480);
    expect(scene.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(scene.envelope.maxY).toBeLessThanOrEqual(360);
  });

  it("constructs balanced water-formation molecules instead of generic concept circles",()=>{
    const topic="How water is formed?";
    const scene=compileDotMeshSemanticPlan({
      format:DOT_MESH_SEMANTIC_FORMAT,version:1,question:topic,
      concepts:[
        {id:"hydrogen",label:"Hydrogen gas",role:"source"},
        {id:"oxygen",label:"Oxygen gas",role:"source"},
        {id:"reaction",label:"Chemical reaction",role:"process"},
        {id:"water",label:"Water molecules",role:"result"},
      ],
      relations:[
        {from:"hydrogen",to:"reaction",kind:"flow"},
        {from:"oxygen",to:"reaction",kind:"flow"},
        {from:"reaction",to:"water",kind:"flow"},
      ],
      summary:"Hydrogen combines with oxygen to produce water.",
      limitation:"This teaching model omits reaction conditions and energy.",
    });
    expect(scene.plan.recipe.objects).toHaveLength(5);
    expect(scene.plan.recipe.parts).toHaveLength(22);
    expect(scene.plan.recipe.ports).toHaveLength(12);
    expect(scene.plan.recipe.parts.filter(p=>p.shape.kind==="bar"))
      .toHaveLength(7);
    expect(scene.plan.recipe.parts.filter(p=>p.shape.kind==="disk"))
      .toHaveLength(14);
    expect(scene.plan.beats[2].caption).toContain("2 H₂ + O₂ → 2 H₂O");
    expect(scene.mesh.scene.particleCount).toBe(0);
    expect(scene.mesh.scene.providerRequests).toBe(0);
    expect(scoreDotMeshGeneralVisualQuality(scene).accepted).toBe(true);
    expect(scene.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(scene.envelope.maxX).toBeLessThanOrEqual(480);
    expect(scene.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(scene.envelope.maxY).toBeLessThanOrEqual(360);
  });

  it("offers both screenshot topics as authored, no-provider-call previews",()=>{
    const neural=buildDotMeshSemanticPreview("How do neural networks work?");
    const water=buildDotMeshSemanticPreview("How water is formed?");
    expect(neural).not.toBeNull();
    expect(water).not.toBeNull();
    expect(neural!.plan.recipe.parts.filter(p=>p.shape.kind==="bar"))
      .toHaveLength(15);
    expect(water!.plan.recipe.parts.filter(p=>p.id.startsWith("atom-")))
      .toHaveLength(12);
    expect(neural!.mesh.scene.providerRequests).toBe(0);
    expect(water!.mesh.scene.providerRequests).toBe(0);
    expect(buildDotMeshSemanticPreview("How does the heart work?"))
      .toBeNull();
  });

  it("handles the maximum five concepts and six relationships within all budgets",()=>{
    const ids=["alpha","beta","gamma","delta","epsilon"];
    const plan:DotMeshSemanticPlanV1={
      ...compact,
      concepts:ids.map((id,i)=>({
        id,label:"Named component "+(i+1),
        role:(["source","process","process","context","result"] as const)[i],
      })),
      relations:[
        {from:"alpha",to:"beta",kind:"flow"},
        {from:"beta",to:"gamma",kind:"flow"},
        {from:"gamma",to:"delta",kind:"sequence"},
        {from:"delta",to:"epsilon",kind:"sequence"},
        {from:"alpha",to:"delta",kind:"influence"},
        {from:"beta",to:"epsilon",kind:"link"},
      ],
    };
    const compiled=compileDotMeshSemanticPlan(plan);
    expect(compiled.plan.recipe.objects).toHaveLength(6);
    expect(compiled.plan.recipe.parts.length).toBeLessThanOrEqual(24);
    expect(compiled.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxX).toBeLessThanOrEqual(480);
    expect(compiled.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxY).toBeLessThanOrEqual(360);
  });

  it("fails closed for extra JSON keys, unknown geometry, bad IDs and references",()=>{
    const invalid:unknown[]=[
      {...compact,recipe:{parts:[]}},
      {...compact,concepts:[...compact.concepts,
        {id:"dot-signal",label:"Collision",role:"context"}]},
      {...compact,concepts:compact.concepts.map((c,i)=>
        i===0?{...c,shape:"arbitrary-code"}:c)},
      {...compact,concepts:compact.concepts.map((c,i)=>
        i===0?{...c,id:"Invalid ID"}:c)},
      {...compact,concepts:compact.concepts.map((c,i)=>
        i===0?{...c,role:"unsupported"}:c)},
      {...compact,relations:[{from:"input-layer",to:"not-here",kind:"flow"}]},
      {...compact,relations:[...compact.relations,compact.relations[0]]},
      {...compact,summary:"<script>unsafe</script>"},
      {...compact,question:"Wrong question"},
    ];
    for(const input of invalid){
      expect(()=>parseDotMeshSemanticPlan(input,QUESTION)).toThrow();
    }
    expect(()=>parseDotMeshSemanticJson("not JSON",QUESTION)).toThrow();
  });

  it("uses one mocked Gemini request for a semantic plan and returns fully constructed Mesh",async()=>{
    const upstream=vi.fn(async(_url:RequestInfo|URL,init?:RequestInit)=>{
      const body=JSON.parse(String(init?.body));
      expect(body.generationConfig.responseMimeType)
        .toBe("application/json");
      expect(body.generationConfig.maxOutputTokens)
        .toBeLessThanOrEqual(2400);
      expect(body.systemInstruction.parts[0].text)
        .toContain("dot-mesh-semantic-v1");
      expect(body.systemInstruction.parts[0].text)
        .not.toContain("JSON.stringify(reference.plan)");
      return candidate(JSON.stringify(compact));
    });
    const plan=await generateDotMeshGeneralPlan(QUESTION,
      opts(upstream as typeof fetch));
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(plan.format).toBe("dot-mesh-general-experience");
    expect(plan.recipe.parts.some(p=>p.shape.kind==="bar")).toBe(true);
    expect(parseDotMeshGeneralPlan(plan,QUESTION).mesh.scene.particleCount)
      .toBe(0);
  });

  it("rejects an invalid compact response with a safe code and no retry",async()=>{
    const invalid={...compact,concepts:[
      {...compact.concepts[0],id:"INVALID ID"},...compact.concepts.slice(1),
    ]};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(invalid)));
    await expect(generateDotMeshGeneralPlan(QUESTION,
      opts(upstream as typeof fetch))).rejects.toMatchObject({
        code:"dot-mesh-semantic-rejected",
      });
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("keeps the old local-only cost gate and gives the browser a validated legacy plan",async()=>{
    const upstream=vi.fn(async()=>candidate(JSON.stringify(compact)));
    const oneCall=async(q:string)=>{
      return generateDotMeshGeneralPlan(q,opts(upstream as typeof fetch));
    };
    const request=new Request("http://127.0.0.1:3000/api/ai/mesh/general",{
      method:"POST",
      headers:{
        host:"127.0.0.1:3000",origin:"http://127.0.0.1:3000",
        "content-type":"application/json",
      },
      body:JSON.stringify({question:QUESTION,confirmCost:true}),
    });
    const response=await handleDotMeshGeneralHttp(request,{
      enabled:true,development:true,
      apiKey:"fake-only-local",model:"gemini-test",
      gate:createDotAliveAiGate(),now:()=>1000,
      generate:oneCall,
    });
    expect(response.status).toBe(200);
    const result=await response.json();
    expect(result).toMatchObject({
      source:"gemini",mode:"dot-mesh-general-experience",
      meshOnly:true,engineValidated:true,engineExecuted:true,
    });
    expect(result.plan.recipe.parts.length).toBeGreaterThan(0);
    expect(upstream).toHaveBeenCalledTimes(1);
    const get=new Request("http://127.0.0.1:3000/api/ai/mesh/general",{
      headers:{host:"127.0.0.1:3000"},
    });
    const ready=await handleDotMeshGeneralHttp(get,{
      enabled:true,development:true,
      apiKey:"fake-only-local",model:"gemini-test",
    });
    expect(await ready.json()).toMatchObject({
      plannerMode:"semantic-v1",enabled:true,modelVerified:false,
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });
});
