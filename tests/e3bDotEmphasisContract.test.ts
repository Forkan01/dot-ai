import { describe, expect, it, vi } from "vitest";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import {
  createExploreDotEmphasisCue,
  sampleExploreDotEmphasis,
  type ExploreDotEmphasisCueV1,
} from "@/lib/exploreDotEmphasis";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const sequence=()=>getCircuitExploreTeachingSequence();
const live=()=>lesson().scene.objects;
const cue=(i:number,objects=live())=>createExploreDotEmphasisCue(
  sequence(),lesson(),views(),objects,i,800,600
);
const pulse=()=>cue(2)!;
const sample=(at:number,start=0,reducedMotion=false)=>
  sampleExploreDotEmphasis(pulse(),start,at,reducedMotion);
const bad=(value:unknown)=>value as ExploreDotEmphasisCueV1;

describe("E3-B RED — authored DOT dot-color emphasis contract",()=>{
  it("returns null at circuit overview after validating the lesson",()=>{
    expect(cue(0)).toBeNull();
  });
  it("creates the bounded Battery cue from accepted E3-A intent",()=>{
    const actual=cue(1)!;
    expect(actual).toEqual({
      lessonId:"circuit-components",
      stepId:"battery-step",objectId:"battery",durationMs:960,cycles:2,
    });
  });
  it("creates the bounded Switch cue using real lesson object ID",()=>{
    const result=pulse();
    const inspection=createExploreGuidedInspectionIntent(
      sequence(),lesson(),views(),live(),2,800,600
    );
    expect(result.objectId).toBe(inspection?.objectId);
    expect(result.stepId).toBe(inspection?.stepId);
  });
  it("creates the bounded Bulb cue from authored object metadata",()=>{
    expect(cue(3)).toEqual({
      lessonId:"circuit-components",
      stepId:"bulb-step",objectId:"bulb",durationMs:960,cycles:2,
    });
  });
  it("returns exactly five cue fields, no DOT movement/edit/selection/camera data",()=>{
    expect(Object.keys(pulse()).sort()).toEqual([
      "cycles","durationMs","lessonId","objectId","stepId",
    ]);
  });
  it("does not hardcode original coordinates when Switch was legitimately moved",()=>{
    const moved=live().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.65,y:0.25}}):o);
    expect(cue(2,moved)).toEqual(pulse());
  });
  it("returns detached authored data on every valid click",()=>{
    const a=pulse(),b=pulse();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a).not.toBe(sequence().steps[2]);
  });
  it("accepts frozen validated lesson and fixture inputs without mutation",()=>{
    const s=sequence(),l=lesson(),v=views(),objects=live();
    const before=JSON.stringify({s,l,v,objects});
    Object.freeze(s.steps);
    Object.freeze(s);
    Object.freeze(objects);
    expect(createExploreDotEmphasisCue(s,l,v,objects,2,800,600)).toEqual(pulse());
    expect(JSON.stringify({s,l,v,objects})).toBe(before);
  });
  it("rejects invalid, unknown, fractional and nonfinite teaching step index",()=>{
    for(const i of [-1,1.5,4,NaN,Infinity,-Infinity,"2",null]){
      expect(()=>cue(i as number)).toThrow(RangeError);
    }
  });
  it("rejects mismatched lesson or viewpoint sets before cue creation",()=>{
    expect(()=>createExploreDotEmphasisCue(
      {...sequence(),lessonId:"sun-earth-motion"},
      lesson(),views(),live(),2,800,600
    )).toThrow(RangeError);
    expect(()=>createExploreDotEmphasisCue(
      sequence(),lesson(),{...views(),lessonId:"sun-earth-motion"},
      live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects added, removed and rearranged live scene objects",()=>{
    const original=live(),rogue=createVisualObject({
      id:"rogue",label:"Rogue",shape:"dot",position:{x:0.5,y:0.5}
    });
    for(const objects of [
      original.slice(1),[...original].reverse(),[...original,rogue],
    ]) expect(()=>cue(2,objects)).toThrow(RangeError);
  });
  it("rejects spoofed live shapes, labels and IDs",()=>{
    for(const change of [
      {label:"Switch forged"},{id:"switch-clone"},{shape:"circle"},
    ]){
      const changed=live().map(o=>o.id==="switch"
        ?({...o,...change} as typeof o):o);
      expect(()=>cue(2,changed)).toThrow(RangeError);
    }
  });
  it("rejects offscene, nonfinite and impossible live geometry",()=>{
    for(const change of [
      {position:{x:-0.1,y:0.4}},
      {position:{x:0.5,y:Infinity}},
      {position:{x:NaN,y:0.3}},
      {scale:0},
    ]){
      const changed=live().map(o=>o.id==="switch"
        ? {...o,...change}:o);
      expect(()=>cue(2,changed)).toThrow(RangeError);
    }
  });
  it("rejects invalid viewport dimensions even at overview",()=>{
    for(const [w,h] of [[0,600],[-10,600],[800,0],[Infinity,600],[800,NaN]]){
      expect(()=>createExploreDotEmphasisCue(
        sequence(),lesson(),views(),live(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("rejects forged, unsafe or markup-containing authored step data",()=>{
    const s=sequence();
    const malformed={...s,steps:s.steps.map((x,i)=>i===2
      ? {...x,id:"../switch"}:x)};
    expect(()=>createExploreDotEmphasisCue(
      malformed,lesson(),views(),live(),2,800,600
    )).toThrow(RangeError);
  });
  it("does not use fetch or a provider when creating a highlight cue",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      cue(1);cue(0);cue(3);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });

  it("samples the baseline color at start without an active override",()=>{
    expect(sample(0)).toEqual({objectId:"switch",color:null,complete:false});
  });
  it("reaches cyan at the exact first pulse peak, 240ms",()=>{
    expect(sample(240)).toEqual({
      objectId:"switch",color:"#22D3EE",complete:false,
    });
  });
  it("returns to baseline after first pulse, 480ms",()=>{
    expect(sample(480)).toEqual({objectId:"switch",color:null,complete:false});
  });
  it("reaches cyan again for the second peak at 720ms",()=>{
    expect(sample(720)).toEqual({
      objectId:"switch",color:"#22D3EE",complete:false,
    });
  });
  it("restores baseline and reports completion at exactly 960ms",()=>{
    expect(sample(960)).toEqual({objectId:"switch",color:null,complete:true});
  });
  it("never emits a late color override after completion",()=>{
    expect(sample(961)).toEqual({objectId:"switch",color:null,complete:true});
    expect(sample(5000)).toEqual({objectId:"switch",color:null,complete:true});
  });
  it("holds baseline before start without completing",()=>{
    expect(sampleExploreDotEmphasis(pulse(),500,499)).toEqual({
      objectId:"switch",color:null,complete:false,
    });
  });
  it("uses the caller-provided monotonic start timestamp",()=>{
    expect(sampleExploreDotEmphasis(pulse(),1000,1240).color).toBe("#22D3EE");
    expect(sampleExploreDotEmphasis(pulse(),1000,1480).color).toBeNull();
    expect(sampleExploreDotEmphasis(pulse(),1000,1960).complete).toBe(true);
  });
  it("emits bounded six-digit hex colors between baseline and cyan",()=>{
    for(const t of [30,60,120,175,300,420,520,650,850]){
      const v=sample(t);
      expect(v.complete).toBe(false);
      expect(v.color).toMatch(/^#[0-9A-F]{6}$/);
      expect(v.color).not.toBe("#FFFFFF");
    }
  });
  it("reduced motion disables flashing and immediately completes",()=>{
    for(const t of [0,240,720,960]){
      expect(sample(t,0,true)).toEqual({
        objectId:"switch",color:null,complete:true,
      });
    }
  });
  it("rejects malformed cue fields and unknown cue properties",()=>{
    const source=pulse();
    for(const changes of [
      {durationMs:1200},{durationMs:0},{cycles:1},{cycles:3},
      {stepId:"../unsafe"},{objectId:""},{lessonId:"sun earth"},
      {extra:"bad"},
    ]){
      expect(()=>sampleExploreDotEmphasis(bad({...source,...changes}),0,240))
        .toThrow(RangeError);
    }
  });
  it("rejects missing fields, primitive, null and array cues",()=>{
    const {objectId: _removed,...missing}=pulse();
    void _removed;
    for(const input of [null,false,{},[],missing]){
      expect(()=>sampleExploreDotEmphasis(bad(input),0,240))
        .toThrow(RangeError);
    }
  });
  it("rejects invalid, negative and nonfinite time arguments",()=>{
    for(const time of [-1,NaN,Infinity,-Infinity,"0",null]){
      expect(()=>sampleExploreDotEmphasis(pulse(),time as number,240))
        .toThrow(RangeError);
      expect(()=>sampleExploreDotEmphasis(pulse(),0,time as number))
        .toThrow(RangeError);
    }
  });
  it("rejects malformed reduced-motion arguments",()=>{
    for(const flag of [null,1,"true",{},[]]){
      expect(()=>sampleExploreDotEmphasis(pulse(),0,240,flag as boolean))
        .toThrow(RangeError);
    }
  });
  it("samples without changing cue, lesson, objects, particles or external state",()=>{
    const x=pulse(),a=JSON.stringify(x);
    const before=JSON.stringify({lesson:lesson(),live:live(),views:views()});
    const result=sampleExploreDotEmphasis(x,0,240);
    expect(result.color).toBe("#22D3EE");
    expect(JSON.stringify(x)).toBe(a);
    expect(JSON.stringify({lesson:lesson(),live:live(),views:views()})).toBe(before);
  });
  it("accepts frozen cue data and returns independent samples",()=>{
    const x=Object.freeze(pulse());
    const a=sampleExploreDotEmphasis(x,0,240);
    const b=sampleExploreDotEmphasis(x,0,240);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(Object.keys(a).sort()).toEqual(["color","complete","objectId"]);
  });
});
