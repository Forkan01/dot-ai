import { describe, expect, it, vi } from "vitest";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import {
  createExploreDotMotionCue,
  sampleExploreDotMotion,
  type ExploreDotMotionCueV1,
} from "@/lib/exploreDotMotion";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const steps=()=>getCircuitExploreTeachingSequence();
const live=()=>lesson().scene.objects;
const makeCue=(index:number,objects=live())=>
  createExploreDotMotionCue(steps(),lesson(),views(),objects,index,800,600);
const cue=()=>makeCue(2)!;
const shape=()=>createVisualObject({
  id:"switch",label:"Switch",shape:"line",position:{x:0.5,y:0.5},scale:0.5
});
const dots=():Dot[]=>[
  {id:17,x:420,y:300,targetX:421,targetY:303,radius:3,opacity:0.8},
  {id:18,x:400,y:300,targetX:399,targetY:298,radius:2,opacity:1},
];
const sample=(at:number,start=0,reduce=false)=>sampleExploreDotMotion(
  cue(),shape(),dots(),800,600,start,at,reduce
);
const bad=(value:unknown)=>value as ExploreDotMotionCueV1;

describe("E3-C RED — trusted authored DOT motion cue",()=>{
  it("returns null for validated overview and does not choose a default object",()=>{
    expect(makeCue(0)).toBeNull();
  });
  it("creates the Battery cue from the accepted E3-A real-object intent",()=>{
    const i=createExploreGuidedInspectionIntent(steps(),lesson(),views(),live(),1,800,600)!;
    expect(makeCue(1)).toEqual({
      lessonId:i.lessonId,stepId:i.stepId,objectId:i.objectId,durationMs:1200,amplitudePx:8
    });
  });
  it("creates correct Switch cue bound to authored trusted target",()=>{
    expect(cue()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",
      objectId:"switch",durationMs:1200,amplitudePx:8
    });
  });
  it("creates correct Bulb cue and never hardcodes its coordinates",()=>{
    expect(makeCue(3)).toEqual({
      lessonId:"circuit-components",stepId:"bulb-step",
      objectId:"bulb",durationMs:1200,amplitudePx:8
    });
  });
  it("returns exactly five cue fields without edits, shape or dot snapshots",()=>{
    expect(Object.keys(cue()).sort()).toEqual([
      "amplitudePx","durationMs","lessonId","objectId","stepId",
    ]);
  });
  it("works with a legitimately moved live Switch and preserves cue identity",()=>{
    const moved=live().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.62,y:0.23}}) : o);
    expect(makeCue(2,moved)).toEqual(cue());
  });
  it("returns detached cue records and does not write source objects",()=>{
    const inputs={steps:steps(),lesson:lesson(),views:views(),live:live()};
    const before=JSON.stringify(inputs);
    const first=createExploreDotMotionCue(
      inputs.steps,inputs.lesson,inputs.views,inputs.live,2,800,600
    );
    const second=createExploreDotMotionCue(
      inputs.steps,inputs.lesson,inputs.views,inputs.live,2,800,600
    );
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(JSON.stringify(inputs)).toBe(before);
  });
  it("validates frozen teaching step and scene arrays without mutation",()=>{
    const s=steps(),l=lesson(),v=views(),objects=live();
    Object.freeze(s.steps);
    Object.freeze(s);
    Object.freeze(objects);
    expect(createExploreDotMotionCue(s,l,v,objects,2,800,600)).toEqual(cue());
  });
  it("rejects invalid step indices and mismatched authored lesson metadata",()=>{
    for(const index of [-1,4,1.5,NaN,Infinity,-Infinity,null,"2"]){
      expect(()=>makeCue(index as number)).toThrow(RangeError);
    }
    expect(()=>createExploreDotMotionCue(
      {...steps(),lessonId:"sun-earth-motion"},lesson(),views(),live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects invalid live ID, label, shape, order and object counts",()=>{
    const original=live();
    const added=createVisualObject({id:"rogue",label:"Rogue",shape:"dot"});
    for(const variant of [
      [...original].reverse(), original.slice(1), [...original,added],
      original.map(o=>o.id==="switch"?{...o,id:"switch-fake"}:o),
      original.map(o=>o.id==="switch"?{...o,label:"Spoofed"}:o),
      original.map(o=>o.id==="switch"?{...o,shape:"circle" as const}:o),
    ]){
      expect(()=>makeCue(2,variant)).toThrow(RangeError);
    }
  });
  it("rejects offscene, nonfinite geometry and invalid viewport",()=>{
    const invalid=live().map(o=>o.id==="switch"
      ? {...o,position:{x:NaN,y:0.5}}:o);
    expect(()=>makeCue(2,invalid)).toThrow(RangeError);
    for(const [w,h] of [[0,600],[800,0],[Infinity,600],[800,NaN]]){
      expect(()=>createExploreDotMotionCue(
        steps(),lesson(),views(),live(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("has no fetch/provider/DOM dependence for authoring a motion cue",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try { makeCue(1);makeCue(2);makeCue(0);expect(spy).not.toHaveBeenCalled(); }
    finally {spy.mockRestore();}
  });
});

describe("E3-C RED — pure render-only DOT motion sampler",()=>{
  it("does not replace live dots at zero elapsed",()=>{
    expect(sample(0)).toEqual({objectId:"switch",dots:null,complete:false});
  });
  it("pushes current right-hand dot outward by 8 pixels at 300ms",()=>{
    const frame=sample(300);
    expect(frame.complete).toBe(false);
    expect(frame.dots?.[0]).toMatchObject({id:17,x:428,y:300,targetX:421,targetY:303});
  });
  it("uses a deterministic +x direction for an exactly centered dot",()=>{
    expect(sample(300).dots?.[1]).toMatchObject({id:18,x:408,y:300});
  });
  it("returns to the actual live position at 600ms without stale replay",()=>{
    expect(sample(600)).toEqual({objectId:"switch",dots:null,complete:false});
  });
  it("moves inward 8 pixels at 900ms and preserves target coordinates",()=>{
    expect(sample(900).dots?.[0]).toMatchObject({
      id:17,x:412,y:300,targetX:421,targetY:303,radius:3,opacity:0.8
    });
  });
  it("restores current real dots and completes exactly at 1200ms",()=>{
    expect(sample(1200)).toEqual({objectId:"switch",dots:null,complete:true});
  });
  it("never leaves a stale display clone after completing",()=>{
    expect(sample(1201)).toEqual({objectId:"switch",dots:null,complete:true});
    expect(sample(5000)).toEqual({objectId:"switch",dots:null,complete:true});
  });
  it("uses caller-provided start time, not Date.now or frame count",()=>{
    expect(sample(1300,1000).dots?.[0].x).toBe(428);
    expect(sample(1600,1000).dots).toBeNull();
    expect(sample(1900,1000).dots?.[0].x).toBe(412);
  });
  it("keeps baseline before start without prematurely completing",()=>{
    expect(sample(999,1000)).toEqual({
      objectId:"switch",dots:null,complete:false
    });
  });
  it("scales displacement responsively using original 800x600 geometry",()=>{
    // 400x300: center (200,150), current dot exactly 20px to the right.
    const halfDots:Dot[]=[{
      id:17,x:220,y:150,targetX:221,targetY:152,radius:3,opacity:0.8,
    }];
    const result=sampleExploreDotMotion(
      cue(),shape(),halfDots,400,300,0,300
    );
    expect(result.dots?.[0]).toMatchObject({x:224,y:150});
  });
  it("uses current live dot positions even when targets are distant",()=>{
    const current=dots();
    current[0].x=450;
    current[0].targetX=780;
    const frame=sampleExploreDotMotion(cue(),shape(),current,800,600,0,300);
    expect(frame.dots?.[0].x).toBe(458);
    expect(frame.dots?.[0].targetX).toBe(780);
  });
  it("clones array and dot records, retaining order, ID, target, radius, opacity",()=>{
    const original=dots(),before=JSON.stringify(original);
    const frame=sampleExploreDotMotion(cue(),shape(),original,800,600,0,300);
    expect(frame.dots).not.toBe(original);
    expect(frame.dots).toHaveLength(original.length);
    for(let i=0;i<original.length;i++){
      expect(frame.dots?.[i]).not.toBe(original[i]);
      for(const key of ["id","targetX","targetY","radius","opacity"] as const){
        expect(frame.dots?.[i][key]).toBe(original[i][key]);
      }
    }
    expect(JSON.stringify(original)).toBe(before);
  });
  it("accepts frozen cue, object, dots and returns independent samples",()=>{
    const c=Object.freeze(cue()),o=Object.freeze(shape());
    const ds=Object.freeze(dots().map(d=>Object.freeze(d)));
    const first=sampleExploreDotMotion(c,o,ds,800,600,0,300);
    const second=sampleExploreDotMotion(c,o,ds,800,600,0,300);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.dots).not.toBe(second.dots);
  });
  it("respects reduced motion and never emits movement",()=>{
    for(const time of [0,300,900,1200]){
      expect(sample(time,0,true)).toEqual({objectId:"switch",dots:null,complete:true});
    }
  });
  it("rejects forged/missing/extra cue keys and mismatched object ID",()=>{
    const c=cue();
    for(const wrong of [
      {...c,durationMs:1201},{...c,amplitudePx:100},{...c,objectId:"../switch"},
      {...c,extra:1},null,{},[],false,
    ]){
      expect(()=>sampleExploreDotMotion(
        bad(wrong),shape(),dots(),800,600,0,300
      )).toThrow(RangeError);
    }
    const mismatch=createVisualObject({...shape(),id:"bulb"});
    expect(()=>sampleExploreDotMotion(c,mismatch,dots(),800,600,0,300))
      .toThrow(RangeError);
  });
  it("rejects invalid viewport, time and reduced motion before drawing",()=>{
    for(const [w,h] of [[0,600],[800,0],[NaN,600],[Infinity,600]]){
      expect(()=>sampleExploreDotMotion(cue(),shape(),dots(),w,h,0,300))
        .toThrow(RangeError);
    }
    for(const t of [-1,NaN,Infinity,-Infinity,null,"300"]){
      expect(()=>sampleExploreDotMotion(cue(),shape(),dots(),800,600,t as number,300))
        .toThrow(RangeError);
      expect(()=>sampleExploreDotMotion(cue(),shape(),dots(),800,600,0,t as number))
        .toThrow(RangeError);
    }
    for(const flag of [null,1,"true"]){
      expect(()=>sampleExploreDotMotion(cue(),shape(),dots(),800,600,0,300,flag as unknown as boolean))
        .toThrow(RangeError);
    }
  });
  it("rejects invalid target groups atomically, even with reduced motion",()=>{
    const base=dots();
    for(const invalid of [
      [base[0],{...base[0]}],
      [{...base[0],x:NaN}],
      [{...base[0],targetY:Infinity}],
      [{...base[0],opacity:2}],
      [{...base[0],radius:-1}],
    ]){
      expect(()=>sampleExploreDotMotion(cue(),shape(),invalid,800,600,0,300,true))
        .toThrow(RangeError);
    }
  });
  it("accepts empty dot group without inventing a particle",()=>{
    const frame=sampleExploreDotMotion(cue(),shape(),[],800,600,0,300);
    expect(frame).toEqual({objectId:"switch",dots:null,complete:false});
  });
  it("does not use fetch, mutate or relabel DOT live scene and particle records",()=>{
    const original=dots(),o=shape(),c=cue();
    const before=JSON.stringify({original,o,c});
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const result=sampleExploreDotMotion(c,o,original,800,600,0,300);
      expect(result.dots?.[0].x).toBe(428);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify({original,o,c})).toBe(before);
    }finally{spy.mockRestore();}
  });
});
