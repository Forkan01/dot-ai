import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreLesson } from "@/lib/exploreLessonContract";
import { createExploreViewpointSet } from "@/lib/exploreViewpointContract";
import { createExploreTeachingSequence } from "@/lib/exploreTeachingSequence";
import {
  buildExploreAiPlanningRequest,
  parseExploreAiPlanningResponse,
  previewExploreAiPlanningResponse,
  type ExploreAiPlanningRequestV1,
} from "@/lib/exploreAiPlanningContract";

const candidateId="candidate-circuit-lesson";
const request=()=>buildExploreAiPlanningRequest(
  "Propose a clear beginner lesson explaining a simple conceptual circuit.",
  "propose-lesson"
);
const proposal=()=>{
  const authored=getExploreLessonFixture("circuit-components")!;
  const lesson={
    ...authored,id:candidateId,
    scene:{...authored.scene,id:"candidate-circuit-scene"},
  };
  const viewpoints={...getCircuitExploreViewpoints(),lessonId:candidateId};
  const sequence={...getCircuitExploreTeachingSequence(),lessonId:candidateId};
  return {
    format:"dot-explore-ai-proposal" as const,
    version:1 as const,
    kind:"propose-lesson" as const,
    summary:"Candidate conceptual circuit lesson",
    evidenceStatus:"unverified" as const,
    lesson,viewpoints,sequence,
  };
};
const response=(input:unknown=proposal())=>JSON.stringify(input);
const parse=(input:unknown=proposal())=>
  parseExploreAiPlanningResponse(response(input),request());
const unsafeRequest=(item:unknown)=>item as ExploreAiPlanningRequestV1;
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("E4-A RED — complete new authored Explore lesson bundle proposal",()=>{
  it("validates a complete new scene, viewpoints and teaching sequence together",()=>{
    expect(parse()).toEqual(proposal());
  });
  it("preserves the strict proposal kind/version and explicit unverified provenance",()=>{
    expect(parse()).toMatchObject({
      format:"dot-explore-ai-proposal",version:1,
      kind:"propose-lesson",evidenceStatus:"unverified",
    });
  });
  it("returns exactly eight trusted top-level fields",()=>{
    expect(Object.keys(parse()).sort()).toEqual([
      "evidenceStatus","format","kind","lesson","sequence",
      "summary","version","viewpoints",
    ]);
  });
  it("does not emit editable scene commands or particle group allocations",()=>{
    for(const forbidden of [
      "commands","script","autoApply","execute","nextDotId",
      "renderGroups","selectedObjectId","approvalReceipt",
    ])expect(Object.keys(parse())).not.toContain(forbidden);
  });
  it("uses the already accepted E1/A E2/A E2/C2 validators on the bundle",()=>{
    const data=proposal();
    expect(createExploreLesson(data.lesson)).toEqual(data.lesson);
    expect(createExploreViewpointSet(data.viewpoints,data.lesson))
      .toEqual(data.viewpoints);
    expect(createExploreTeachingSequence(
      data.sequence,data.lesson,data.viewpoints
    )).toEqual(data.sequence);
    expect(parse()).toEqual(data);
  });
  it("detaches source lesson, semantic objects, camera views and teaching steps",()=>{
    const data=proposal();
    const actual=parse(data);
    if(actual.kind!=="propose-lesson")throw new Error("Wrong proposal type");
    expect(actual.lesson).not.toBe(data.lesson);
    expect(actual.lesson.scene).not.toBe(data.lesson.scene);
    expect(actual.lesson.scene.objects[0]).not.toBe(data.lesson.scene.objects[0]);
    expect(actual.viewpoints.views[0]).not.toBe(data.viewpoints.views[0]);
    expect(actual.sequence.steps[0]).not.toBe(data.sequence.steps[0]);
  });
  it("creates independent equal proposals for repeat mocked model responses",()=>{
    const a=parse(),b=parse();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    if(a.kind!=="propose-lesson"||b.kind!=="propose-lesson")throw new Error();
    expect(a.lesson).not.toBe(b.lesson);
    expect(a.viewpoints).not.toBe(b.viewpoints);
    expect(a.sequence).not.toBe(b.sequence);
  });
  it("provides a separate review-only preview, not an applied scene",()=>{
    const preview=previewExploreAiPlanningResponse(response(),request());
    expect(preview.requiresApproval).toBe(true);
    expect(preview.warning.toLowerCase()).toContain("unverified");
    expect(preview.warning.toLowerCase()).toContain("review");
    expect(preview.proposal.kind).toBe("propose-lesson");
    expect(Object.keys(preview).sort()).toEqual([
      "proposal","requiresApproval","warning",
    ]);
  });
  it("keeps the current accepted authored circuit fixture unchanged",()=>{
    const before=JSON.stringify(getExploreLessonFixture("circuit-components"));
    parse();
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(before);
  });
  it("rejects collisions with existing Sun/Earth and Circuit fixture IDs",()=>{
    for(const id of ["sun-earth-motion","circuit-components"]){
      const p=proposal();
      expect(()=>parse({...p,lesson:{...p.lesson,id}})).toThrow(RangeError);
    }
  });
  it("rejects mismatched IDs across viewpoint, lesson and sequence",()=>{
    const p=proposal();
    for(const bad of [
      {...p,viewpoints:{...p.viewpoints,lessonId:"circuit-components"}},
      {...p,sequence:{...p.sequence,lessonId:"circuit-components"}},
      {...p,lesson:{...p.lesson,id:"other-lesson"}},
    ])expect(()=>parse(bad)).toThrow(RangeError);
  });
  it("rejects unsupported 3D, inside scene or nested anatomy shapes",()=>{
    const p=proposal(),objects=p.lesson.scene.objects;
    for(const changed of [
      {...objects[0],shape:"sphere"},
      {...objects[0],shape:"cutaway"},
      {...objects[0],parts:[{id:"fake-internal-atom"}]},
    ])expect(()=>parse({
      ...p,lesson:{...p.lesson,scene:{...p.lesson.scene,
        objects:[changed,...objects.slice(1)]}},
    })).toThrow(RangeError);
  });
  it("rejects missing or forged object references and duplicate IDs",()=>{
    const p=proposal(),objects=p.lesson.scene.objects;
    for(const newObjects of [
      [...objects].reverse(),
      objects.slice(1),
      [{...objects[0],id:"battery"}, {...objects[1],id:"battery"},objects[2]],
    ])expect(()=>parse({...p,lesson:{...p.lesson,scene:{
      ...p.lesson.scene,objects:newObjects,
    }}})).toThrow(RangeError);
  });
  it("rejects invalid normalized object coordinates and scale",()=>{
    const p=proposal();
    for(const values of [
      {position:{x:5,y:0.5}},
      {position:{x:NaN,y:0.5}},
      {scale:-1},
      {rotation:Infinity},
    ]){
      const changed={...p.lesson.scene.objects[0],...values};
      expect(()=>parse({...p,lesson:{...p.lesson,scene:{
        ...p.lesson.scene,objects:[changed,...p.lesson.scene.objects.slice(1)],
      }}})).toThrow(RangeError);
    }
  });
  it("rejects per-object and total particle budgets outside E1 limits",()=>{
    const p=proposal();
    for(const changed of [
      {...p.lesson.dotCounts[0],count:0},
      {...p.lesson.dotCounts[0],count:129},
      {...p.lesson.dotCounts[0],objectId:"ghost"},
    ]){
      expect(()=>parse({...p,lesson:{...p.lesson,dotCounts:[
        changed,...p.lesson.dotCounts.slice(1),
      ]}})).toThrow(RangeError);
    }
  });
  it("rejects invalid teaching object IDs, omissions and executable explanations",()=>{
    const p=proposal();
    for(const teaching of [
      p.lesson.teaching.slice(1),
      [{...p.lesson.teaching[0],objectId:"fictional"},...p.lesson.teaching.slice(1)],
      [{...p.lesson.teaching[0],explanation:"<script>execute</script>"},...p.lesson.teaching.slice(1)],
    ])expect(()=>parse({...p,lesson:{...p.lesson,teaching}})).toThrow(RangeError);
  });
  it("rejects unknown or impossible relation reference and relation kinds",()=>{
    const p=proposal();
    for(const relations of [
      [],
      [{...p.lesson.relations[0],to:"ghost"},...p.lesson.relations.slice(1)],
      [{...p.lesson.relations[0],kind:"inside"},...p.lesson.relations.slice(1)],
      [{...p.lesson.relations[0],from:"battery",to:"battery"},...p.lesson.relations.slice(1)],
    ])expect(()=>parse({...p,lesson:{...p.lesson,relations}})).toThrow(RangeError);
  });
  it("rejects invalid viewpoint object IDs, camera bounds and extra internals",()=>{
    const p=proposal(),views=p.viewpoints.views;
    for(const changed of [
      {...views[1],focusObjectId:"ghost"},
      {...views[1],zoom:4},
      {...views[1],kind:"inside"},
      {...views[1],dotCameraCommand:"select"},
    ])expect(()=>parse({...p,viewpoints:{...p.viewpoints,
      views:[views[0],changed]}})).toThrow(RangeError);
  });
  it("rejects invalid first overview or missing focus viewpoints",()=>{
    const p=proposal(),views=p.viewpoints.views;
    for(const nextViews of [
      [views[1],views[0]],
      [views[0]],
      [{...views[0],zoom:2},views[1]],
    ])expect(()=>parse({...p,viewpoints:{
      ...p.viewpoints,views:nextViews,
    }})).toThrow(RangeError);
  });
  it("rejects invalid overview teaching step and fabricated object steps",()=>{
    const p=proposal(),steps=p.sequence.steps;
    for(const altered of [
      {...steps[0],objectId:"battery"},
      {...steps[0],viewpointId:"fake"},
      {...steps[0],summary:""},
    ])expect(()=>parse({...p,sequence:{
      ...p.sequence,steps:[altered,...steps.slice(1)],
    }})).toThrow(RangeError);
  });
  it("rejects a teaching step linked to a focus camera for another object",()=>{
    const p=proposal(),steps=p.sequence.steps;
    const altered={...steps[2],objectId:"bulb"};
    expect(()=>parse({...p,sequence:{...p.sequence,steps:[
      ...steps.slice(0,2),altered,...steps.slice(3),
    ]}})).toThrow(RangeError);
  });
  it("rejects extra or missing envelope keys including tool/execute flags",()=>{
    const p=proposal();
    for(const extra of [
      {...p,autoApply:true},
      {...p,apiKey:"secret"},
      {...p,approved:true},
      {...p,modelUrl:"https://provider.example"},
      {...p,evidenceStatus:"verified"},
    ])expect(()=>parse(extra)).toThrow(RangeError);
    const {sequence,...missing}=p;
    expect(sequence.steps.length).toBeGreaterThan(1);
    expect(()=>parse(missing)).toThrow(RangeError);
  });
  it("rejects unsupported, mismatched plan version, mode and type",()=>{
    const p=proposal();
    for(const bad of [
      {...p,kind:"explain-object"},
      {...p,format:"dot-ai-plan"},
      {...p,version:2},
      {...p,summary:"<script>alert(1)</script>"},
    ])expect(()=>parse(bad)).toThrow(RangeError);
  });
  it("rejects malformed raw output, fences, arrays, null and oversize",()=>{
    const tick=String.fromCharCode(96).repeat(3);
    for(const raw of [
      "", "not a plan", "[]", "null",
      tick+"json\n"+response()+"\n"+tick,
      "x".repeat(32769),
    ])expect(()=>parseExploreAiPlanningResponse(raw,request()))
      .toThrow(RangeError);
  });
  it("rejects forged or contradictory request context while parsing a new lesson",()=>{
    const p=proposal(),r=request();
    for(const forged of [
      null,{},[],{...r,mode:"explain-object"},
      {...r,lessonId:"circuit-components"},
      {...r,objectId:"battery"},
      {...r,extra:"unsafe"},
    ])expect(()=>parseExploreAiPlanningResponse(
      response(p),unsafeRequest(forged)
    )).toThrow(RangeError);
  });
  it("does not mutate frozen candidate plans or their source E1/E2 data",()=>{
    const p=proposal(),before=JSON.stringify(p);
    Object.freeze(p.lesson.scene.objects);
    Object.freeze(p.lesson.relations);
    Object.freeze(p.viewpoints.views);
    Object.freeze(p.sequence.steps);
    Object.freeze(p);
    const result=parse(p);
    expect(result.kind).toBe("propose-lesson");
    expect(JSON.stringify(p)).toBe(before);
  });
  it("runs completely offline with no fetch, network or model request",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const value=parse();
      expect(value.kind).toBe("propose-lesson");
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});

describe("E4-A RED — accepted Explore runtime and provider boundary remain frozen",()=>{
  it("keeps StudentExplore free of any E4-A module import or provider calls",()=>{
    const s=source("components/StudentExplore.tsx");
    expect(s).not.toContain('from "@/lib/exploreAiPlanningContract"');
    expect(s).not.toContain("/api/ai/explore");
    expect((s.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("preserves one canvas renderer/loop and E3-G particle interactions",()=>{
    const s=source("components/SolarSystemCanvas.tsx");
    expect((s.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((s.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    for(const part of [
      "pickExploreLiveParticle(","measureExploreLiveDotPair(",
      "sampleExploreDotConstruction(","buildExploreObjectIsolationGroups(",
    ])expect(s).toContain(part);
    expect(s).not.toContain("exploreAiPlanningContract");
  });
  it("keeps the existing generic T20 proposal protocol separate",()=>{
    const s=source("lib/aiCommandAdapter.ts");
    expect(s).toContain('format: "dot-ai-plan"');
    expect(s).toContain("previewDotAiPlan(");
    expect(s).not.toContain("dot-explore-ai-proposal");
  });
  it("keeps T21 real provider gateway explicitly opt-in/local only",()=>{
    const s=source("app/api/ai/plan/route.ts");
    expect(s).toContain('process.env.DOT_AI_LOCAL_API_ENABLED === "true"');
    expect(s).toContain('process.env.NODE_ENV === "development"');
    expect(s).toContain("process.env.OPENAI_API_KEY");
    expect(s).not.toContain("exploreAiPlanningContract");
  });
  it("leaves frozen Infographic and Studio pages untouched by E4-A",()=>{
    expect(source("app/infographic/page.tsx")).toContain("Infographic");
    expect(source("app/studio/page.tsx")).toContain("Studio");
  });
});
