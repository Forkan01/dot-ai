import { describe, expect, it, vi } from "vitest";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import {
  createExploreDotConstructionCue,
  sampleExploreDotConstruction,
  type ExploreConstructionLiveGroup,
  type ExploreDotConstructionCueV1,
} from "@/lib/exploreDotConstructionReveal";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const steps=()=>getCircuitExploreTeachingSequence();
const live=()=>lesson().scene.objects;
const cueAt=(index:number,objects=live())=>
  createExploreDotConstructionCue(steps(),lesson(),views(),objects,index,800,600);
const cue=()=>cueAt(2)!;
const object=()=>createVisualObject({
  id:"switch",label:"Switch",shape:"line",position:{x:0.5,y:0.5},scale:0.24,
});
const dot=(id:number,x:number,y:number,opacity=1):Dot=>({
  id,x,y,targetX:800-x,targetY:600-y,radius:2,opacity,
});
const group=():ExploreConstructionLiveGroup=>({
  objectId:"switch",
  dots:[
    dot(40,120,100,0.7),
    dot(7,100,120,0.8),
    dot(3,100,110,0.4),
    dot(12,100,110,0.6),
    dot(25,140,100,1),
  ],
});
const sample=(now:number,start=0,reduced=false)=>
  sampleExploreDotConstruction(cue(),object(),group(),start,now,reduced);
const unsafe=(input:unknown)=>input as ExploreDotConstructionCueV1;

describe("E3-F RED — trusted authored DOT construction cue",()=>{
  it("returns null for validated overview",()=>expect(cueAt(0)).toBeNull());
  it("creates Battery cue from E3-A trusted object intent",()=>{
    const intent=createExploreGuidedInspectionIntent(steps(),lesson(),views(),live(),1,800,600)!;
    expect(cueAt(1)).toEqual({
      lessonId:intent.lessonId,stepId:intent.stepId,objectId:intent.objectId,
      durationMs:1600,maxDots:8192,
    });
  });
  it("creates Switch cue tied to the actual authored guide",()=>{
    expect(cue()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",objectId:"switch",
      durationMs:1600,maxDots:8192,
    });
  });
  it("creates Bulb cue with no hardcoded DOT coordinates",()=>{
    expect(cueAt(3)).toEqual({
      lessonId:"circuit-components",stepId:"bulb-step",objectId:"bulb",
      durationMs:1600,maxDots:8192,
    });
  });
  it("returns exactly five detached fields",()=>{
    expect(Object.keys(cue()).sort()).toEqual([
      "durationMs","lessonId","maxDots","objectId","stepId",
    ]);
  });
  it("allows legitimately moved real scene objects",()=>{
    const moved=live().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.64,y:0.25}}):o);
    expect(cueAt(2,moved)).toEqual(cue());
  });
  it("returns fresh identical cues without mutating source records",()=>{
    const original=live(),before=JSON.stringify(original);
    const a=cueAt(2,original),b=cueAt(2,original);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(JSON.stringify(original)).toBe(before);
  });
  it("accepts frozen E2 teaching and live scene metadata",()=>{
    const s=steps(),l=lesson(),v=views(),o=Object.freeze(live());
    Object.freeze(s.steps);Object.freeze(s);
    expect(createExploreDotConstructionCue(s,l,v,o,2,800,600)).toEqual(cue());
  });
  it("rejects malformed, missing and out-of-range step indices",()=>{
    for(const index of [-1,4,1.2,NaN,Infinity,-Infinity,null,"2"]){
      expect(()=>cueAt(index as number)).toThrow(RangeError);
    }
  });
  it("rejects nonfinite, zero and negative viewport dimensions",()=>{
    for(const [w,h] of [[0,600],[800,0],[-1,600],[800,NaN],[Infinity,600]]){
      expect(()=>createExploreDotConstructionCue(
        steps(),lesson(),views(),live(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("rejects spoofed lesson or camera-viewpoint metadata",()=>{
    expect(()=>createExploreDotConstructionCue(
      {...steps(),lessonId:"sun-earth-motion"},lesson(),views(),live(),2,800,600
    )).toThrow(RangeError);
    expect(()=>createExploreDotConstructionCue(
      steps(),lesson(),{...views(),lessonId:"sun-earth-motion"},
      live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects added, removed, renamed and reordered live objects",()=>{
    const o=live(),extra=createVisualObject({id:"rogue",label:"Rogue",shape:"dot"});
    for(const invalid of [
      o.slice(1),[...o].reverse(),[...o,extra],
      o.map(x=>x.id==="switch"?{...x,label:"Spoofed"}:x),
      o.map(x=>x.id==="switch"?{...x,id:"fake-switch"}:x),
    ])expect(()=>cueAt(2,invalid)).toThrow(RangeError);
  });
  it("rejects invalid live shape geometry before producing a cue",()=>{
    const malformed=live().map(x=>x.id==="switch"
      ? {...x,position:{x:NaN,y:0.4}}:x);
    expect(()=>cueAt(0,malformed)).toThrow(RangeError);
  });
  it("has no network or browser dependency",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{cueAt(0);cueAt(1);cueAt(3);expect(spy).not.toHaveBeenCalled();}
    finally{spy.mockRestore();}
  });
});

describe("E3-F RED — spatial live-dot reveal sampler, read-only",()=>{
  it("reveals exactly one leftmost, topmost, smallest-ID dot at time zero",()=>{
    const frame=sample(0);
    expect(frame).toMatchObject({
      objectId:"switch",visibleCount:1,totalDots:5,complete:false,
    });
    expect(frame.dots?.map(d=>d.id)).toEqual([40,7,3,12,25]);
    expect(frame.dots?.map(d=>d.opacity)).toEqual([0,0,0.4,0,0]);
  });
  it("uses current x ascending, then y, then numeric ID for equal geometry",()=>{
    const result=sample(400);
    expect(result.visibleCount).toBe(2);
    expect(result.dots?.map(d=>d.opacity)).toEqual([0,0,0.4,0.6,0]);
  });
  it("shows the three earliest dots at exactly half duration",()=>{
    expect(sample(800).dots?.map(d=>d.opacity)).toEqual([0,0.8,0.4,0.6,0]);
  });
  it("shows the four earliest dots at three-quarter duration",()=>{
    expect(sample(1200).dots?.map(d=>d.opacity)).toEqual([0.7,0.8,0.4,0.6,0]);
  });
  it("reveals all original opacities before completion, without changing them",()=>{
    expect(sample(1599).dots?.map(d=>d.opacity)).toEqual([0.7,0.8,0.4,0.6,1]);
  });
  it("finishes at exactly 1600ms with no clone and all dots normal",()=>{
    expect(sample(1600)).toEqual({
      objectId:"switch",dots:null,visibleCount:5,totalDots:5,complete:true,
    });
  });
  it("never retains a display clone after the target duration",()=>{
    expect(sample(1601).dots).toBeNull();
    expect(sample(90000).complete).toBe(true);
  });
  it("uses supplied start time, not global clock or invocation count",()=>{
    expect(sample(400,400).visibleCount).toBe(1);
    expect(sample(1200,400).visibleCount).toBe(3);
    expect(sample(2000,400).complete).toBe(true);
  });
  it("returns no override and no visible dots before a future start",()=>{
    expect(sample(199,200)).toEqual({
      objectId:"switch",dots:null,visibleCount:0,totalDots:5,complete:false,
    });
  });
  it("ends immediately for an empty live target group",()=>{
    expect(sampleExploreDotConstruction(
      cue(),object(),{objectId:"switch",dots:[]},0,0
    )).toEqual({
      objectId:"switch",dots:null,visibleCount:0,totalDots:0,complete:true,
    });
  });
  it("ends instantly without opacity animation under reduced motion",()=>{
    for(const time of [0,400,800,1600]){
      expect(sample(time,0,true)).toEqual({
        objectId:"switch",dots:null,visibleCount:5,totalDots:5,complete:true,
      });
    }
  });
  it("accepts a group with one dot without inventing others",()=>{
    const one={objectId:"switch",dots:[dot(88,120,180,0.6)]};
    const frame=sampleExploreDotConstruction(cue(),object(),one,0,0);
    expect(frame).toMatchObject({visibleCount:1,totalDots:1,complete:false});
    expect(frame.dots?.map(d=>d.id)).toEqual([88]);
  });
  it("uses current live position, not target X or stale dot array order",()=>{
    const g=group(), before=JSON.stringify(g);
    const original=g.dots.map(d=>({...d}));
    original[4].x=90;original[4].targetX=900;
    const updated=sampleExploreDotConstruction(
      cue(),object(),{objectId:"switch",dots:original},0,0
    );
    expect(updated.dots?.find(d=>d.id===25)?.opacity).toBe(1);
    expect(updated.dots?.find(d=>d.id===3)?.opacity).toBe(0);
    expect(JSON.stringify(g)).toBe(before);
  });
  it("keeps original input dot array order even though visibility order is sorted",()=>{
    const ds=sample(400).dots!;
    expect(ds.map(d=>d.id)).toEqual([40,7,3,12,25]);
  });
  it("clones the entire active dot array without changing ID, geometry or targets",()=>{
    const g=group(),before=JSON.stringify(g);
    const frame=sampleExploreDotConstruction(cue(),object(),g,0,400);
    expect(frame.dots).not.toBe(g.dots);
    for(let i=0;i<g.dots.length;i++){
      expect(frame.dots?.[i]).not.toBe(g.dots[i]);
      for(const key of ["id","x","y","targetX","targetY","radius"] as const){
        expect(frame.dots?.[i][key]).toBe(g.dots[i][key]);
      }
    }
    expect(JSON.stringify(g)).toBe(before);
  });
  it("accepts fully frozen cue, object and group without writes",()=>{
    const c=Object.freeze(cue()),o=Object.freeze(object());
    const g=Object.freeze({
      objectId:"switch",dots:Object.freeze(group().dots.map(d=>Object.freeze(d))),
    });
    const first=sampleExploreDotConstruction(c,o,g,0,400);
    const second=sampleExploreDotConstruction(c,o,g,0,400);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.dots).not.toBe(second.dots);
  });
  it("preserves originally transparent dots rather than making them visible",()=>{
    const base=group().dots.map(d=>({...d}));
    base[2].opacity=0;
    const frame=sampleExploreDotConstruction(
      cue(),object(),{objectId:"switch",dots:base},0,0
    );
    expect(frame.dots?.[2].opacity).toBe(0);
  });
  it("rejects missing, forged, malformed or extra cue data",()=>{
    const c=cue();
    for(const variant of [
      null,[],{},false,{...c,durationMs:2000},{...c,maxDots:100},
      {...c,objectId:"../switch"},{...c,lessonId:"sun earth"},
      {...c,extra:1},
    ])expect(()=>sampleExploreDotConstruction(
      unsafe(variant),object(),group(),0,400
    )).toThrow(RangeError);
  });
  it("rejects malformed live object and mismatched ownership",()=>{
    for(const o of [
      null,{...object(),id:"bulb"},{...object(),scale:-1},
      {...object(),position:{x:NaN,y:0.5}},
    ])expect(()=>sampleExploreDotConstruction(
      cue(),o as ReturnType<typeof object>,group(),0,400
    )).toThrow(RangeError);
    expect(()=>sampleExploreDotConstruction(
      cue(),object(),{objectId:"battery",dots:group().dots},0,400
    )).toThrow(RangeError);
  });
  it("rejects invalid timestamps and non-boolean reduced-motion setting",()=>{
    for(const v of [-1,NaN,Infinity,null,"400"]){
      expect(()=>sampleExploreDotConstruction(cue(),object(),group(),v as number,400))
        .toThrow(RangeError);
      expect(()=>sampleExploreDotConstruction(cue(),object(),group(),0,v as number))
        .toThrow(RangeError);
    }
    for(const v of [null,1,"true"]){
      expect(()=>sampleExploreDotConstruction(cue(),object(),group(),0,400,v as unknown as boolean))
        .toThrow(RangeError);
    }
  });
  it("rejects duplicate live IDs and shared dot references",()=>{
    const a=group().dots[0];
    for(const bad of [[a,a],[a,{...a}]]){
      expect(()=>sampleExploreDotConstruction(
        cue(),object(),{objectId:"switch",dots:bad},0,400
      )).toThrow(RangeError);
    }
  });
  it("rejects invalid finite DOT coordinates, targets, radius and opacity",()=>{
    const variants=[
      {id:-1},{id:1.2},{x:NaN},{y:Infinity},{targetX:NaN},
      {targetY:Infinity},{radius:-1},{opacity:1.5},{opacity:-0.01},
    ];
    for(const patch of variants){
      const dots=group().dots.map(d=>({...d}));
      dots[4]={...dots[4],...patch};
      expect(()=>sampleExploreDotConstruction(
        cue(),object(),{objectId:"switch",dots},0,400,true
      )).toThrow(RangeError);
    }
  });
  it("rejects more than 8192 live DOT particles even under reduced motion",()=>{
    const many=Array.from({length:8193},(_,i)=>dot(i,i,120,1));
    expect(()=>sampleExploreDotConstruction(
      cue(),object(),{objectId:"switch",dots:many},0,400,true
    )).toThrow(RangeError);
  });
  it("does not call provider APIs, mutate source or use a global clock",()=>{
    const c=cue(),o=object(),g=group(),before=JSON.stringify({c,o,g});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const frame=sampleExploreDotConstruction(c,o,g,0,400);
      expect(frame.visibleCount).toBe(2);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify({c,o,g})).toBe(before);
    }finally{spy.mockRestore();}
  });
});
