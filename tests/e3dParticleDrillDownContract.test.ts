import { describe, expect, it, vi } from "vitest";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import { clientPointToStudentScene } from "@/lib/studentCanvasViewport";
import {
  createExploreParticleDrillDownCue,
  pickExploreLiveParticle,
  type ExploreParticleDrillDownCueV1,
} from "@/lib/exploreParticleDrillDown";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const sequence=()=>getCircuitExploreTeachingSequence();
const live=()=>lesson().scene.objects;
const cueAt=(index:number,objects=live())=>
  createExploreParticleDrillDownCue(
    sequence(),lesson(),views(),objects,index,800,600
  );
const cue=()=>cueAt(2)!;
const object=()=>createVisualObject({
  id:"switch",label:"Switch",shape:"line",position:{x:0.5,y:0.5},scale:0.24,
});
const dots=():Dot[]=>[
  {id:101,x:100,y:100,targetX:112,targetY:100,radius:2,opacity:0.8},
  {id:102,x:135,y:100,targetX:145,targetY:105,radius:3,opacity:1},
];
const group=()=>({objectId:"switch",dots:dots()});
const pick=(x:number,y=100,zoom=1)=>
  pickExploreLiveParticle(cue(),object(),group(),{x,y},800,600,zoom);
const unsafe=(v:unknown)=>v as ExploreParticleDrillDownCueV1;

describe("E3-D RED — validated authored particle drill-down cue",()=>{
  it("returns null at validated circuit overview",()=>{
    expect(cueAt(0)).toBeNull();
  });
  it("creates Battery cue using accepted E3-A live identity",()=>{
    const trusted=createExploreGuidedInspectionIntent(
      sequence(),lesson(),views(),live(),1,800,600
    )!;
    expect(cueAt(1)).toEqual({
      lessonId:trusted.lessonId,stepId:trusted.stepId,
      objectId:trusted.objectId,tolerancePx:12,maxDots:8192,
    });
  });
  it("creates Switch cue with fixed finite bounds",()=>{
    expect(cue()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",
      objectId:"switch",tolerancePx:12,maxDots:8192,
    });
  });
  it("creates Bulb cue from authored metadata",()=>{
    expect(cueAt(3)).toEqual({
      lessonId:"circuit-components",stepId:"bulb-step",
      objectId:"bulb",tolerancePx:12,maxDots:8192,
    });
  });
  it("has exactly five fields and no particle references or camera command",()=>{
    expect(Object.keys(cue()).sort()).toEqual([
      "lessonId","maxDots","objectId","stepId","tolerancePx",
    ]);
  });
  it("supports legitimately moved live objects without forging coordinates",()=>{
    const moved=live().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.66,y:0.24}}):o);
    expect(cueAt(2,moved)).toEqual(cue());
  });
  it("returns independent detached cues without changing caller data",()=>{
    const a=cue(),b=cue();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    const before=JSON.stringify(live());
    cueAt(1);
    expect(JSON.stringify(live())).toBe(before);
  });
  it("accepts frozen authored steps and live object lists",()=>{
    const s=sequence(),l=lesson(),v=views(),o=live();
    Object.freeze(s.steps);
    Object.freeze(s);
    Object.freeze(o);
    expect(createExploreParticleDrillDownCue(s,l,v,o,2,800,600)).toEqual(cue());
  });
  it("rejects invalid step indices and nonfinite viewport sizes",()=>{
    for(const index of [-1,4,1.5,NaN,Infinity,-Infinity,"2",null]){
      expect(()=>cueAt(index as number)).toThrow(RangeError);
    }
    for(const [w,h] of [[0,600],[800,0],[Infinity,600],[800,NaN]]){
      expect(()=>createExploreParticleDrillDownCue(
        sequence(),lesson(),views(),live(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("rejects forged lesson/viewpoint references",()=>{
    expect(()=>createExploreParticleDrillDownCue(
      {...sequence(),lessonId:"sun-earth-motion"},
      lesson(),views(),live(),2,800,600
    )).toThrow(RangeError);
    expect(()=>createExploreParticleDrillDownCue(
      sequence(),lesson(),{...views(),lessonId:"sun-earth-motion"},
      live(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects added, removed, reordered or relabeled live objects",()=>{
    const o=live();
    const extra=createVisualObject({id:"rogue",label:"Rogue",shape:"dot"});
    for(const bad of [
      o.slice(1),[...o].reverse(),[...o,extra],
      o.map(e=>e.id==="switch"?{...e,label:"Forged"}:e),
      o.map(e=>e.id==="switch"?{...e,id:"switch-forged"}:e),
    ]) expect(()=>cueAt(2,bad)).toThrow(RangeError);
  });
  it("rejects invalid actual object geometry even at overview",()=>{
    const malformed=live().map(e=>e.id==="switch"
      ? {...e,position:{x:NaN,y:0.5}}:e);
    expect(()=>cueAt(0,malformed)).toThrow(RangeError);
  });
  it("uses no provider or DOM calls for trusted cue creation",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      cueAt(0);cueAt(1);cueAt(3);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});

describe("E3-D RED — nearest real live DOT picking and snapshot",()=>{
  it("returns the exact live hit dot ID and real current coordinates",()=>{
    expect(pick(100)).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",objectId:"switch",
      dotId:101,x:100,y:100,targetX:112,targetY:100,
      radius:2,opacity:0.8,groupDotCount:2,
    });
  });
  it("returns the nearest live dot, not the first dot in the array",()=>{
    expect(pick(134)?.dotId).toBe(102);
    expect(pick(101)?.dotId).toBe(101);
  });
  it("breaks exact distance ties by the smaller stable numeric dot ID",()=>{
    const equal=[
      {id:999,x:90,y:100,targetX:90,targetY:100,radius:2,opacity:1},
      {id:8,x:110,y:100,targetX:110,targetY:100,radius:2,opacity:1},
    ];
    for(const ds of [equal,[...equal].reverse()]){
      const result=pickExploreLiveParticle(
        cue(),object(),{objectId:"switch",dots:ds},{x:100,y:100},800,600,1
      );
      expect(result?.dotId).toBe(8);
    }
  });
  it("returns null when the pointer misses all real target dots",()=>{
    expect(pick(500,500)).toBeNull();
  });
  it("does not fabricate a dot for an empty target group",()=>{
    expect(pickExploreLiveParticle(
      cue(),object(),{objectId:"switch",dots:[]},
      {x:100,y:100},800,600,1
    )).toBeNull();
  });
  it("uses 12 display-pixel tolerance at zoom 1",()=>{
    const one=[{id:7,x:100,y:100,targetX:100,targetY:100,radius:2,opacity:1}];
    expect(pickExploreLiveParticle(
      cue(),object(),{objectId:"switch",dots:one},
      {x:113,y:100},800,600,1
    )?.dotId).toBe(7);
    expect(pickExploreLiveParticle(
      cue(),object(),{objectId:"switch",dots:one},
      {x:115,y:100},800,600,1
    )).toBeNull();
  });
  it("reduces intrinsic hit tolerance at higher camera zoom",()=>{
    expect(pick(113,100,1)?.dotId).toBe(101);
    expect(pick(113,100,3)).toBeNull();
  });
  it("uses the accepted inverse camera mapping before pointer picking",()=>{
    const point=clientPointToStudentScene(
      230,190,{left:10,top:20,width:800,height:600},
      800,600,{zoom:2,offsetX:20,offsetY:-30}
    );
    expect(point.x).toBeCloseTo(100, 10);
    expect(point.y).toBeCloseTo(100, 10);
    expect(pickExploreLiveParticle(
      cue(),object(),group(),point,800,600,2
    )?.dotId).toBe(101);
  });
  it("uses the larger actual glyph radius of a one-particle Dot primitive",()=>{
    const one=[{id:17,x:100,y:100,targetX:100,targetY:100,radius:1,opacity:1}];
    const oneDot=createVisualObject({
      id:"switch",label:"Switch",shape:"dot",position:{x:0.125,y:1/6},
    });
    const hit=pickExploreLiveParticle(
      cue(),oneDot,{objectId:"switch",dots:one},
      {x:122,y:100},800,600,1
    );
    expect(hit).toMatchObject({dotId:17,radius:12});
    const miss=pickExploreLiveParticle(
      cue(),object(),{objectId:"switch",dots:one},
      {x:122,y:100},800,600,1
    );
    expect(miss).toBeNull();
  });
  it("reports only the exact eleven detached snapshot fields",()=>{
    expect(Object.keys(pick(100)!).sort()).toEqual([
      "dotId","groupDotCount","lessonId","objectId","opacity","radius",
      "stepId","targetX","targetY","x","y",
    ]);
  });
  it("uses live current position rather than target during an existing transition",()=>{
    const g=group();
    g.dots[0].x=155;
    g.dots[0].targetX=700;
    const result=pickExploreLiveParticle(
      cue(),object(),g,{x:155,y:100},800,600,1
    );
    expect(result).toMatchObject({dotId:101,x:155,targetX:700});
  });
  it("never changes actual IDs, positions, target coordinates, camera or scene",()=>{
    const c=cue(),o=object(),g=group(),point={x:100,y:100};
    const previous=JSON.stringify({c,o,g,point});
    const result=pickExploreLiveParticle(c,o,g,point,800,600,1);
    expect(result?.dotId).toBe(101);
    expect(JSON.stringify({c,o,g,point})).toBe(previous);
    expect(result).not.toBe(g.dots[0]);
  });
  it("handles frozen dot groups and yields independent detached snapshots",()=>{
    const c=Object.freeze(cue()),o=Object.freeze(object());
    const frozenDots=Object.freeze(dots().map(d=>Object.freeze(d)));
    const g=Object.freeze({objectId:"switch",dots:frozenDots});
    const a=pickExploreLiveParticle(c,o,g,{x:100,y:100},800,600,1);
    const b=pickExploreLiveParticle(c,o,g,{x:100,y:100},800,600,1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
  it("rejects malformed, missing, extra, forged or non-object cues",()=>{
    const source=cue();
    for(const value of [
      {...source,tolerancePx:30},
      {...source,maxDots:100},
      {...source,objectId:"../escape"},
      {...source,stepId:"invalid step"},
      {...source,extra:"untrusted"},
      {objectId:"switch"},null,[],false,2,
    ]){
      expect(()=>pickExploreLiveParticle(
        unsafe(value),object(),group(),{x:100,y:100},800,600,1
      )).toThrow(RangeError);
    }
  });
  it("rejects object and group ownership mismatch",()=>{
    expect(()=>pickExploreLiveParticle(
      cue(),{...object(),id:"bulb"},group(),{x:100,y:100},800,600,1
    )).toThrow(RangeError);
    expect(()=>pickExploreLiveParticle(
      cue(),object(),{...group(),objectId:"battery"},
      {x:100,y:100},800,600,1
    )).toThrow(RangeError);
  });
  it("rejects duplicated IDs or duplicate DOT object references",()=>{
    const real=dots();
    for(const invalid of [[real[0],{...real[0]}],[real[0],real[0]]]){
      expect(()=>pickExploreLiveParticle(
        cue(),object(),{objectId:"switch",dots:invalid},
        {x:100,y:100},800,600,1
      )).toThrow(RangeError);
    }
  });
  it("rejects invalid live dot coordinate, target, radius and opacity",()=>{
    for(const patch of [
      {id:-1},{id:1.25},{x:NaN},{y:Infinity},{targetX:NaN},
      {targetY:Infinity},{radius:-1},{opacity:1.1},{opacity:-0.1},
    ]){
      const incorrect=dots().map((d,i)=>i===1?{...d,...patch}:d);
      expect(()=>pickExploreLiveParticle(
        cue(),object(),{objectId:"switch",dots:incorrect},
        {x:100,y:100},800,600,1
      )).toThrow(RangeError);
    }
  });
  it("rejects more than 8192 DOT particles in the target group",()=>{
    const huge=Array.from({length:8193},(_,id)=>({
      id,x:100,y:100,targetX:100,targetY:100,radius:2,opacity:1,
    }));
    expect(()=>pickExploreLiveParticle(
      cue(),object(),{objectId:"switch",dots:huge},
      {x:100,y:100},800,600,1
    )).toThrow(RangeError);
  });
  it("rejects invalid canvas point, viewport, zoom and nonfinite object geometry",()=>{
    for(const [w,h] of [[0,600],[800,0],[Infinity,600],[800,NaN]]){
      expect(()=>pickExploreLiveParticle(
        cue(),object(),group(),{x:100,y:100},w,h,1
      )).toThrow(RangeError);
    }
    for(const zoom of [-1,0,0.4,3.1,NaN,Infinity]){
      expect(()=>pickExploreLiveParticle(
        cue(),object(),group(),{x:100,y:100},800,600,zoom
      )).toThrow(RangeError);
    }
    for(const point of [{x:NaN,y:100},{x:0,y:Infinity},null]){
      expect(()=>pickExploreLiveParticle(
        cue(),object(),group(),point as {x:number;y:number},800,600,1
      )).toThrow(RangeError);
    }
    expect(()=>pickExploreLiveParticle(
      cue(),{...object(),scale:-1},group(),
      {x:100,y:100},800,600,1
    )).toThrow(RangeError);
  });
  it("never calls network, modifies canonical dots or invents semantic physics",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(pick(100)?.dotId).toBe(101);
      expect(pick(550)).toBeNull();
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
