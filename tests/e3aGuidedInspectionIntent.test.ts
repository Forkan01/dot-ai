import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreTeachingStepPreview } from "@/lib/exploreTeachingSequence";
import { createVisualObject } from "@/lib/visualObjects";
import type { VisualObject } from "@/lib/visualObjects";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const viewpoints=()=>getCircuitExploreViewpoints();
const sequence=()=>getCircuitExploreTeachingSequence();
const live=()=>lesson().scene.objects;
const intent=(stepIndex:number,objects:readonly VisualObject[]=live())=>
  createExploreGuidedInspectionIntent(
    sequence(),lesson(),viewpoints(),objects,stepIndex,800,600
  );
const inspect=(index:number)=>intent(index)!;

describe("E3-A RED — pure explicit guided-to-real-object inspection intent",()=>{
  it("returns null for overview instead of silently selecting a DOT object",()=>{
    expect(intent(0)).toBeNull();
  });
  it("provides a valid intent for the real Battery object",()=>{
    expect(inspect(1)).toEqual({
      lessonId:"circuit-components",stepId:"battery-step",stepIndex:1,
      objectId:"battery",objectLabel:"Battery",
      role:"Battery • energy source",
      question:"What role does the battery play in the circuit?",
    });
  });
  it("provides a valid intent for the real Switch object",()=>{
    const result=inspect(2);
    expect(result.objectId).toBe("switch");
    expect(result.objectLabel).toBe("Switch");
    expect(result.stepId).toBe("switch-step");
    expect(result.role).toBe("Switch • control component");
  });
  it("provides a valid intent for the real Bulb object",()=>{
    const result=inspect(3);
    expect(result.objectId).toBe("bulb");
    expect(result.objectLabel).toBe("Bulb");
    expect(result.stepId).toBe("bulb-step");
  });
  it("returns the exact seven trusted fields and no camera or editor command",()=>{
    const result=inspect(2);
    expect(Object.keys(result).sort()).toEqual([
      "lessonId","objectId","objectLabel","question",
      "role","stepId","stepIndex",
    ]);
    for(const key of ["camera","selected","geometry","scene","particles",
      "approval","undoReceipt","moveCommand","setViewport"]){
      expect(key in result).toBe(false);
    }
  });
  it("copies real E1 teaching role and question for all three object steps",()=>{
    const l=lesson();
    for (const i of [1,2,3]){
      const result=inspect(i);
      const authored=l.teaching.find(t=>t.objectId===result.objectId)!;
      expect(result.role).toBe(authored.role);
      expect(result.question).toBe(authored.question);
    }
  });
  it("matches accepted E2-C2 step preview IDs rather than guessing object identities",()=>{
    for(const i of [1,2,3]){
      const accepted=createExploreTeachingStepPreview(
        sequence(),lesson(),viewpoints(),live(),i,800,600
      );
      const result=inspect(i);
      expect(result.stepId).toBe(accepted.id);
      expect(result.objectId).toBe(accepted.objectId);
      expect(result.stepIndex).toBe(accepted.stepIndex);
    }
  });
  it("takes the label from the actual validated live DOT object",()=>{
    const result=inspect(1);
    expect(result.objectLabel).toBe(live().find(x=>x.id===result.objectId)?.label);
  });
  it("accepts legitimate moved Switch geometry without changing the intent identity",()=>{
    const moved=live().map(x=>x.id==="switch"
      ? createVisualObject({...x,position:{x:0.61,y:0.28},rotation:0.25}) : x);
    const original=inspect(2),after=intent(2,moved)!;
    expect(after).toEqual(original);
    expect(moved.find(x=>x.id==="switch")?.position.x).toBe(0.61);
  });
  it("detaches results from all input objects and returns a new result every time",()=>{
    const a=inspect(2), b=inspect(2);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a).not.toBe(live()[1]);
    expect(a).not.toBe(sequence().steps[2]);
  });
  it("does not mutate accepted E1 lesson, live scene, E2 views or E2-C2 sequence",()=>{
    const s=sequence(), l=lesson(), v=viewpoints(),objects=live();
    const before=JSON.stringify({s,l,v,objects});
    createExploreGuidedInspectionIntent(s,l,v,objects,2,800,600);
    expect(JSON.stringify({s,l,v,objects})).toBe(before);
  });
  it("handles frozen input data without mutating or retaining ownership",()=>{
    const s=sequence(), l=lesson(), v=viewpoints(),objects=live();
    Object.freeze(s.steps[2]);
    Object.freeze(s.steps);
    Object.freeze(s);
    Object.freeze(objects);
    expect(createExploreGuidedInspectionIntent(s,l,v,objects,2,800,600))
      .toEqual(inspect(2));
  });
  it("does not invoke fetch, browser animation, network or any scene editing",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      inspect(2);
      intent(0);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
  it("rejects negative, fractional, nonfinite, typed and out-of-range indexes",()=>{
    for(const index of [-1,1.5,4,NaN,Infinity,-Infinity,null,"2"]){
      expect(()=>intent(index as number)).toThrow(RangeError);
    }
  });
  it("validates and rejects invalid viewport dimensions even for overview",()=>{
    for(const [width,height] of [[0,600],[-1,600],
      [800,0],[Infinity,600],[800,NaN],[-Infinity,600]]){
      expect(()=>createExploreGuidedInspectionIntent(
        sequence(),lesson(),viewpoints(),live(),0,width,height
      )).toThrow(RangeError);
    }
  });
  it("rejects a mismatched lesson ID in the sequence",()=>{
    const bad={...sequence(),lessonId:"sun-earth-motion"};
    expect(()=>createExploreGuidedInspectionIntent(
      bad,lesson(),viewpoints(),live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects a cross-lesson or forged viewpoint set",()=>{
    const bad={...viewpoints(),lessonId:"sun-earth-motion"};
    expect(()=>createExploreGuidedInspectionIntent(
      sequence(),lesson(),bad,live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects an unknown or unsafe object reference in a teaching step",()=>{
    const source=sequence();
    for(const id of ["unknown","../battery","",null]){
      const bad={...source,steps:source.steps.map((x,i)=>i===2
        ? {...x,objectId:id} : x)} as typeof source;
      expect(()=>createExploreGuidedInspectionIntent(
        bad,lesson(),viewpoints(),live(),2,800,600
      )).toThrow(RangeError);
    }
  });
  it("rejects a spoofed or malformed teaching step title",()=>{
    const source=sequence();
    const bad={...source,steps:source.steps.map((x,i)=>i===2
      ? {...x,title:"<script>bad</script>"} : x)};
    expect(()=>createExploreGuidedInspectionIntent(
      bad,lesson(),viewpoints(),live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects mismatched or extra live objects before producing an intent",()=>{
    const objects=live(),additional=createVisualObject({
      id:"extra",label:"Extra",shape:"dot",
      position:{x:0.45,y:0.34},
    });
    for(const invalid of [
      objects.slice(1), [...objects].reverse(),[...objects,additional]
    ]){
      expect(()=>intent(2,invalid)).toThrow(RangeError);
    }
  });
  it("rejects spoofed live label or object identity",()=>{
    const objects=live();
    for(const change of [{label:"Wrong Switch"},{id:"other"}]){
      const bad=objects.map(x=>x.id==="switch"?{...x,...change}:x);
      expect(()=>intent(2,bad)).toThrow(RangeError);
    }
  });
  it("rejects nonfinite and offscene live object coordinates",()=>{
    for(const position of [{x:NaN,y:0.2},{x:1.01,y:0.3},
      {x:0.2,y:Infinity},{x:-0.02,y:0.5}]){
      const invalid=live().map(x=>x.id==="switch"
        ? {...x,position}:x);
      expect(()=>intent(2,invalid)).toThrow(RangeError);
    }
  });
  it("rejects live shape replacement or nonpositive scale",()=>{
    for(const changes of [{shape:"circle"},{scale:0}]){
      const invalid=live().map(x=>x.id==="switch"
        ? {...x,...changes} as VisualObject : x);
      expect(()=>intent(2,invalid)).toThrow(RangeError);
    }
  });
  it("refuses a forged teaching entry when the trusted lesson is invalid",()=>{
    const l=lesson();
    const bad={...l,teaching:l.teaching.map(x=>x.objectId==="switch"
      ? {...x,role:"<b>forged</b>"}:x)};
    expect(()=>createExploreGuidedInspectionIntent(
      sequence(),bad,viewpoints(),live(),2,800,600
    )).toThrow(RangeError);
  });
  it("has no selection, camera or Undo side effects on any valid invocation",()=>{
    const s=sequence(), l=lesson(),v=viewpoints(),objects=live();
    const state=JSON.stringify({s,l,v,objects});
    const result=createExploreGuidedInspectionIntent(s,l,v,objects,2,800,600);
    expect(result?.objectId).toBe("switch");
    expect(JSON.stringify({s,l,v,objects})).toBe(state);
  });
});
