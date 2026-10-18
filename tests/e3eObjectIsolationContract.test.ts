import { describe, expect, it, vi } from "vitest";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import {
  createExploreObjectIsolationCue,
  buildExploreObjectIsolationGroups,
  type ExploreObjectIsolationCueV1,
  type ExploreIsolationLiveGroup,
} from "@/lib/exploreObjectIsolation";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const teaching=()=>getCircuitExploreTeachingSequence();
const objects=()=>lesson().scene.objects;
const cueAt=(stepIndex:number,live=objects())=>createExploreObjectIsolationCue(
  teaching(),lesson(),views(),live,stepIndex,800,600
);
const cue=()=>cueAt(2)!;
const makeDot=(id:number,opacity=1):Dot=>({
  id,x:100+id,y:110+id,targetX:110+id,targetY:120+id,radius:3,opacity,
});
const groups=():ExploreIsolationLiveGroup[]=>[
  {objectId:"battery",dots:[makeDot(1,1),makeDot(2,0.8)]},
  {objectId:"switch",dots:[makeDot(3,0.5),makeDot(4,1)]},
  {objectId:"bulb",dots:[makeDot(5,0.25),makeDot(6,0)]},
];
const isolated=(liveGroups: readonly ExploreIsolationLiveGroup[]=groups(),liveObjects: readonly VisualObject[]=objects())=>
  buildExploreObjectIsolationGroups(cue(),liveObjects,liveGroups);
const forged=(item:unknown)=>item as ExploreObjectIsolationCueV1;

describe("E3-E RED — trusted guided Solo View cue",()=>{
  it("returns null for validated circuit overview",()=>expect(cueAt(0)).toBeNull());
  it("returns fixed five-field authored Battery cue",()=>{
    const i=createExploreGuidedInspectionIntent(teaching(),lesson(),views(),objects(),1,800,600)!;
    expect(cueAt(1)).toEqual({
      lessonId:i.lessonId,stepId:i.stepId,objectId:i.objectId,
      dimOpacity:0.16,maxDots:8192,
    });
  });
  it("returns fixed authored Switch cue without scene or particle snapshots",()=>{
    expect(cue()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",
      objectId:"switch",dimOpacity:0.16,maxDots:8192,
    });
  });
  it("returns fixed authored Bulb cue",()=>{
    expect(cueAt(3)).toEqual({
      lessonId:"circuit-components",stepId:"bulb-step",
      objectId:"bulb",dimOpacity:0.16,maxDots:8192,
    });
  });
  it("returns exactly five allowed keys",()=>{
    expect(Object.keys(cue()).sort()).toEqual([
      "dimOpacity","lessonId","maxDots","objectId","stepId",
    ]);
  });
  it("allows a legitimately moved, still-authored live object",()=>{
    const moved=objects().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.62,y:0.31}}):o);
    expect(cueAt(2,moved)).toEqual(cue());
  });
  it("returns independent cue objects without mutating original metadata",()=>{
    const a=cue(),b=cue();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    const live=objects(),before=JSON.stringify(live);
    cueAt(1,live);
    expect(JSON.stringify(live)).toBe(before);
  });
  it("handles frozen authored lesson and live object lists",()=>{
    const a=teaching(),l=lesson(),v=views(),o=objects();
    Object.freeze(a.steps);Object.freeze(a);Object.freeze(o);
    expect(createExploreObjectIsolationCue(a,l,v,o,2,800,600)).toEqual(cue());
  });
  it("rejects invalid, missing, fractional and nonfinite steps",()=>{
    for(const x of [-1,4,1.5,NaN,Infinity,-Infinity,"2",null]){
      expect(()=>cueAt(x as number)).toThrow(RangeError);
    }
  });
  it("rejects invalid viewport even for overview",()=>{
    for(const [w,h] of [[0,600],[800,0],[-1,600],[800,NaN],[Infinity,600]]){
      expect(()=>createExploreObjectIsolationCue(
        teaching(),lesson(),views(),objects(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("rejects mismatched lesson and authored viewpoint fixtures",()=>{
    expect(()=>createExploreObjectIsolationCue(
      {...teaching(),lessonId:"sun-earth-motion"},
      lesson(),views(),objects(),2,800,600
    )).toThrow(RangeError);
    expect(()=>createExploreObjectIsolationCue(
      teaching(),lesson(),{...views(),lessonId:"sun-earth-motion"},
      objects(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects removed, extra, relabeled and reordered real objects",()=>{
    const o=objects();
    const extra=createVisualObject({id:"rogue",label:"Rogue",shape:"dot"});
    for(const bad of [
      o.slice(1),[...o].reverse(),[...o,extra],
      o.map(x=>x.id==="switch"?{...x,label:"Imposter"}:x),
      o.map(x=>x.id==="switch"?{...x,id:"switch-fake"}:x),
    ])expect(()=>cueAt(2,bad)).toThrow(RangeError);
  });
  it("rejects invalid object positions and scale",()=>{
    const bad=objects().map(o=>o.id==="switch"
      ? {...o,position:{x:NaN,y:0.2}}:o);
    expect(()=>cueAt(2,bad)).toThrow(RangeError);
  });
  it("does not issue any provider fetch when creating a cue",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{cueAt(0);cueAt(1);cueAt(3);expect(spy).not.toHaveBeenCalled();}
    finally{spy.mockRestore();}
  });
});

describe("E3-E RED — read-only alpha isolation for real DOT groups",()=>{
  it("returns one detached outer array in original scene order",()=>{
    const g=groups(),result=isolated(g);
    expect(result).not.toBe(g);
    expect(result.map(x=>x.objectId)).toEqual(["battery","switch","bulb"]);
  });
  it("preserves the exact target group and dot-array references",()=>{
    const g=groups(),result=isolated(g);
    expect(result[1]).toBe(g[1]);
    expect(result[1].dots).toBe(g[1].dots);
    expect(result[1].dots[0]).toBe(g[1].dots[0]);
  });
  it("preserves every target DOT opacity without changes",()=>{
    const result=isolated();
    expect(result[1].dots.map(d=>d.opacity)).toEqual([0.5,1]);
  });
  it("fades other groups to exactly 16 percent of original opacity",()=>{
    const result=isolated();
    expect(result[0].dots.map(d=>d.opacity)).toEqual([0.16,0.128]);
    expect(result[2].dots.map(d=>d.opacity)).toEqual([0.04,0]);
  });
  it("clones every off-target group, dot array, and each off-target dot",()=>{
    const g=groups(),result=isolated(g);
    for(const i of [0,2]){
      expect(result[i]).not.toBe(g[i]);
      expect(result[i].dots).not.toBe(g[i].dots);
      for(let j=0;j<g[i].dots.length;j++){
        expect(result[i].dots[j]).not.toBe(g[i].dots[j]);
      }
    }
  });
  it("preserves off-target exact IDs, position, targets and radius",()=>{
    const g=groups(),result=isolated(g);
    for(const i of [0,2]){
      for(let j=0;j<g[i].dots.length;j++){
        const old=g[i].dots[j],next=result[i].dots[j];
        for(const key of ["id","x","y","targetX","targetY","radius"] as const){
          expect(next[key]).toBe(old[key]);
        }
      }
    }
  });
  it("does not mutate original group or DOT data",()=>{
    const g=groups(),o=objects(),before=JSON.stringify({g,o});
    isolated(g,o);
    expect(JSON.stringify({g,o})).toBe(before);
  });
  it("accepts deep-frozen source and returns mutable independent off-target dots",()=>{
    const g=Object.freeze(groups().map(x=>Object.freeze({
      objectId:x.objectId,dots:Object.freeze(x.dots.map(d=>Object.freeze(d))),
    })));
    const o=Object.freeze(objects());
    const result=isolated(g,o);
    expect(result[1]).toBe(g[1]);
    expect(result[0].dots[0]).not.toBe(g[0].dots[0]);
    expect(result[0].dots[0].opacity).toBe(0.16);
  });
  it("reads latest real opacity on each independent call; never stores stale clones",()=>{
    const g=groups(),first=isolated(g);
    const latest=g.map(x=>({objectId:x.objectId,dots:x.dots.map(d=>({...d}))}));
    latest[0].dots[0].opacity=0.5;
    const second=isolated(latest);
    expect(first[0].dots[0].opacity).toBe(0.16);
    expect(second[0].dots[0].opacity).toBe(0.08);
  });
  it("is deterministic and returns new clones on repeated calls",()=>{
    const g=groups(),one=isolated(g),two=isolated(g);
    expect(one).toEqual(two);
    expect(one).not.toBe(two);
    expect(one[0]).not.toBe(two[0]);
    expect(one[1]).toBe(two[1]);
  });
  it("rejects unknown, missing, extra or malformed isolation cue fields",()=>{
    const trusted=cue();
    for(const wrong of [
      null,false,{},[],{...trusted,dimOpacity:0.5},
      {...trusted,maxDots:100},{...trusted,objectId:"../switch"},
      {...trusted,lessonId:"sun earth"},{...trusted,unknown:true},
    ]) expect(()=>buildExploreObjectIsolationGroups(
      forged(wrong),objects(),groups()
    )).toThrow(RangeError);
  });
  it("rejects a target object not present in real scene",()=>{
    expect(()=>buildExploreObjectIsolationGroups(
      forged({...cue(),objectId:"other"}),objects(),groups()
    )).toThrow(RangeError);
  });
  it("rejects missing, duplicated or reordered live group ownership",()=>{
    const g=groups();
    for(const invalid of [
      g.slice(1),[...g].reverse(),[g[0],g[1],g[1]],
      [...g,{objectId:"rogue",dots:[]}],
      g.map((x,i)=>i===0?{...x,objectId:"bulb"}:x),
    ])expect(()=>isolated(invalid)).toThrow(RangeError);
  });
  it("rejects malformed live objects before drawing",()=>{
    const o=objects();
    for(const invalid of [
      o.slice(0,2),[...o].reverse(),
      o.map(x=>x.id==="switch"?{...x,scale:0}:x),
      o.map(x=>x.id==="switch"?{...x,position:{x:Infinity,y:0.3}}:x),
    ])expect(()=>isolated(groups(),invalid)).toThrow(RangeError);
  });
  it("rejects repeated or shared DOT IDs across any real groups",()=>{
    const g=groups();
    const dup=g.map(x=>({objectId:x.objectId,dots:[...x.dots]}));
    dup[2].dots[0]={...dup[2].dots[0],id:3};
    expect(()=>isolated(dup)).toThrow(RangeError);
    dup[2].dots[0]=dup[0].dots[0];
    expect(()=>isolated(dup)).toThrow(RangeError);
  });
  it("rejects nonfinite or invalid x, y, targets, radius and opacity",()=>{
    for(const bad of [
      {x:NaN},{y:Infinity},{targetX:NaN},{targetY:-Infinity},
      {radius:-0.1},{opacity:1.5},{opacity:-0.1},
    ]){
      const g=groups().map(x=>({objectId:x.objectId,dots:x.dots.map(d=>({...d}))}));
      g[0].dots[0]={...g[0].dots[0],...bad};
      expect(()=>isolated(g)).toThrow(RangeError);
    }
  });
  it("rejects invalid data even in isolated target group",()=>{
    const g=groups().map(x=>({objectId:x.objectId,dots:x.dots.map(d=>({...d}))}));
    g[1].dots[0].opacity=Infinity;
    expect(()=>isolated(g)).toThrow(RangeError);
  });
  it("rejects unowned empty/forged group records before returning any groups",()=>{
    const g=groups();
    const malformed=[g[0],null,g[2]] as unknown as ExploreIsolationLiveGroup[];
    expect(()=>isolated(malformed)).toThrow(RangeError);
  });
  it("rejects cumulative particle budget exceeding 8192 dots",()=>{
    const g=groups();
    const many=Array.from({length:8193},(_,id)=>makeDot(id));
    expect(()=>isolated([
      {objectId:"battery",dots:many},g[1],g[2],
    ])).toThrow(RangeError);
  });
  it("supports zero dots in a non-target group without generating a fake dot",()=>{
    const g=groups();
    const result=isolated([{objectId:"battery",dots:[]},g[1],g[2]]);
    expect(result[0].dots).toEqual([]);
    expect(result[1]).toBe(g[1]);
  });
  it("does not call a provider or mutate scene when isolating",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    const g=groups(),before=JSON.stringify(g);
    try{
      isolated(g);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify(g)).toBe(before);
    }finally{spy.mockRestore();}
  });
});
