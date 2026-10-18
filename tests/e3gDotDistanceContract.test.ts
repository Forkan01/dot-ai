import { describe, expect, it, vi } from "vitest";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import {
  createExploreParticleDrillDownCue,
  pickExploreLiveParticle,
} from "@/lib/exploreParticleDrillDown";
import { clientPointToStudentScene } from "@/lib/studentCanvasViewport";
import {
  createExploreDotDistanceCue,
  measureExploreLiveDotPair,
  type ExploreDotDistanceCueV1,
  type ExploreDotDistanceLiveGroup,
} from "@/lib/exploreDotDistance";

const lesson=()=>getExploreLessonFixture("circuit-components")!;
const views=()=>getCircuitExploreViewpoints();
const teaching=()=>getCircuitExploreTeachingSequence();
const objects=()=>lesson().scene.objects;
const cueAt=(step:number,live=objects())=>createExploreDotDistanceCue(
  teaching(),lesson(),views(),live,step,800,600
);
const cue=()=>cueAt(2)!;
const object=()=>createVisualObject({
  id:"switch",label:"Switch",shape:"line",position:{x:0.5,y:0.5},scale:0.24,
});
const dot=(id:number,x:number,y:number,opacity=1):Dot=>({
  id,x,y,targetX:x+77,targetY:y-17,radius:2,opacity,
});
const group=():ExploreDotDistanceLiveGroup=>({
  objectId:"switch",dots:[
    dot(101,100,100,0.8),dot(202,130,140,1),
    dot(303,100,100,0.5),dot(404,200,120,0.2),
  ],
});
const measure=(first=101,second=202,g=group(),zoom=1)=>
  measureExploreLiveDotPair(cue(),object(),g,first,second,800,600,zoom);
const unsafe=(data:unknown)=>data as ExploreDotDistanceCueV1;

describe("E3-G RED — reuse trusted authored E3-D cue",()=>{
  it("returns null only at the validated circuit overview",()=>{
    expect(cueAt(0)).toBeNull();
  });
  it("returns exactly the accepted E3-D Battery cue",()=>{
    const expected=createExploreParticleDrillDownCue(
      teaching(),lesson(),views(),objects(),1,800,600
    );
    expect(cueAt(1)).toEqual(expected);
  });
  it("returns exactly the E3-D Switch cue, without dot references",()=>{
    expect(cue()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",objectId:"switch",
      tolerancePx:12,maxDots:8192,
    });
  });
  it("returns the accepted E3-D Bulb cue",()=>{
    expect(cueAt(3)).toEqual(createExploreParticleDrillDownCue(
      teaching(),lesson(),views(),objects(),3,800,600
    ));
  });
  it("emits precisely five trusted immutable-by-convention fields",()=>{
    expect(Object.keys(cue()).sort()).toEqual([
      "lessonId","maxDots","objectId","stepId","tolerancePx",
    ]);
  });
  it("supports live scene objects moved by legitimate editor interactions",()=>{
    const moved=objects().map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.64,y:0.25}}):o);
    expect(cueAt(2,moved)).toEqual(cue());
  });
  it("creates detached independent cues without mutating authored state",()=>{
    const original=objects(),before=JSON.stringify(original);
    const a=cueAt(2,original),b=cueAt(2,original);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(JSON.stringify(original)).toBe(before);
  });
  it("accepts frozen authored lesson and list data",()=>{
    const s=teaching(),l=lesson(),v=views(),o=Object.freeze(objects());
    Object.freeze(s.steps);Object.freeze(s);
    expect(createExploreDotDistanceCue(s,l,v,o,2,800,600)).toEqual(cue());
  });
  it("rejects invalid, fractional, missing and out-of-range guide steps",()=>{
    for(const index of [-1,4,2.5,NaN,Infinity,-Infinity,null,"2"]){
      expect(()=>cueAt(index as number)).toThrow(RangeError);
    }
  });
  it("rejects invalid viewport even for the overview",()=>{
    for(const [w,h] of [[0,600],[800,0],[-1,600],[Infinity,600],[800,NaN]]){
      expect(()=>createExploreDotDistanceCue(
        teaching(),lesson(),views(),objects(),0,w,h
      )).toThrow(RangeError);
    }
  });
  it("rejects spoofed authored lesson or camera viewpoints",()=>{
    expect(()=>createExploreDotDistanceCue(
      {...teaching(),lessonId:"sun-earth-motion"},
      lesson(),views(),objects(),2,800,600
    )).toThrow(RangeError);
    expect(()=>createExploreDotDistanceCue(
      teaching(),lesson(),{...views(),lessonId:"sun-earth-motion"},
      objects(),2,800,600
    )).toThrow(RangeError);
  });
  it("rejects added, removed, reordered and relabeled live objects",()=>{
    const o=objects(),extra=createVisualObject({id:"rogue",label:"Rogue",shape:"dot"});
    for(const bad of [
      o.slice(1),[...o].reverse(),[...o,extra],
      o.map(x=>x.id==="switch"?{...x,label:"Forged"}:x),
      o.map(x=>x.id==="switch"?{...x,id:"impostor"}:x),
    ])expect(()=>cueAt(2,bad)).toThrow(RangeError);
  });
  it("rejects malformed geometry before returning any guided cue",()=>{
    const malformed=objects().map(x=>x.id==="switch"
      ? {...x,position:{x:NaN,y:0.3}}:x);
    expect(()=>cueAt(0,malformed)).toThrow(RangeError);
  });
  it("never requests network data when authoring a cue",()=>{
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    try{
      cueAt(0);cueAt(1);cueAt(3);
      expect(fetchSpy).not.toHaveBeenCalled();
    }finally{fetchSpy.mockRestore();}
  });
});

describe("E3-G RED — geometric distance between two real live dots",()=>{
  it("computes exact current x/y delta and canvas-pixel distance",()=>{
    expect(measure()).toEqual({
      lessonId:"circuit-components",stepId:"switch-step",objectId:"switch",
      firstDotId:101,secondDotId:202,
      firstX:100,firstY:100,secondX:130,secondY:140,
      dx:30,dy:40,distancePx:50,
    });
  });
  it("returns exactly 12 detached fields",()=>{
    expect(Object.keys(measure()).sort()).toEqual([
      "distancePx","dx","dy","firstDotId","firstX","firstY","lessonId",
      "objectId","secondDotId","secondX","secondY","stepId",
    ]);
  });
  it("reversing dot IDs preserves distance but reverses deltas",()=>{
    const f=measure(101,202),b=measure(202,101);
    expect(b.distancePx).toBe(f.distancePx);
    expect(b.dx).toBe(-f.dx);
    expect(b.dy).toBe(-f.dy);
    expect(b.firstDotId).toBe(202);
  });
  it("permits two different dot IDs at exactly the same canvas coordinates",()=>{
    const result=measure(101,303);
    expect(result.distancePx).toBe(0);
    expect(result.dx).toBe(0);
    expect(result.dy).toBe(0);
  });
  it("rejects measuring one dot ID twice as a completed pair",()=>{
    expect(()=>measure(101,101)).toThrow(RangeError);
  });
  it("measures true current positions, never target X/Y",()=>{
    const before=group(),dots=before.dots.map(d=>({...d}));
    dots[1].x=100;dots[1].y=120;
    dots[1].targetX=800;dots[1].targetY=900;
    const distance=measureExploreLiveDotPair(
      cue(),object(),{objectId:"switch",dots},101,202,800,600,1
    );
    expect(distance).toMatchObject({dx:0,dy:20,distancePx:20,secondX:100,secondY:120});
  });
  it("supports noninteger finite live coordinates without rounding geometry",()=>{
    const dots=group().dots.map(d=>({...d}));
    dots[0].x=0.25;dots[1].x=3.25;
    dots[0].y=10.5;dots[1].y=14.5;
    const value=measureExploreLiveDotPair(
      cue(),object(),{objectId:"switch",dots},101,202,800,600,1
    );
    expect(value).toMatchObject({dx:3,dy:4,distancePx:5});
  });
  it("does not normalize or convert canvas pixels to physical units",()=>{
    const result=measure();
    expect(result.distancePx).toBe(50);
    expect(Object.keys(result)).not.toContain("centimeters");
    expect(Object.keys(result)).not.toContain("meters");
  });
  it("uses current live dot IDs, not array indices",()=>{
    const value=measure();
    expect(value.firstDotId).toBe(101);
    expect(value.secondDotId).toBe(202);
    expect(value.firstX).toBe(100);
  });
  it("does not depend on input dot array order",()=>{
    const original=group(),reordered={
      objectId:"switch",dots:[...original.dots].reverse(),
    };
    expect(measure(101,202,reordered)).toEqual(measure());
  });
  it("keeps source object/group/particles and targets unchanged",()=>{
    const o=object(),g=group(),c=cue();
    const before=JSON.stringify({o,g,c});
    const result=measureExploreLiveDotPair(c,o,g,101,202,800,600,1);
    expect(result.distancePx).toBe(50);
    expect(JSON.stringify({o,g,c})).toBe(before);
    expect(result).not.toBe(g.dots[0]);
  });
  it("handles deeply frozen groups, dots, object and cue",()=>{
    const c=Object.freeze(cue()),o=Object.freeze(object());
    const g=Object.freeze({
      objectId:"switch",dots:Object.freeze(group().dots.map(d=>Object.freeze(d))),
    });
    const a=measureExploreLiveDotPair(c,o,g,101,202,800,600,1);
    const b=measureExploreLiveDotPair(c,o,g,101,202,800,600,1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
  it("delegates to existing E3-D accepted real-dot input validation",()=>{
    const picked=pickExploreLiveParticle(
      cue(),object(),group(),{x:100,y:100},800,600,1
    );
    expect(picked?.dotId).toBe(101);
    expect(measure(picked!.dotId,202).distancePx).toBe(50);
  });
  it("uses accepted inverse camera projection for pointer-to-dot selection",()=>{
    const scenePoint=clientPointToStudentScene(
      230,190,{left:10,top:20,width:800,height:600},
      800,600,{zoom:2,offsetX:20,offsetY:-30}
    );
    const pick=pickExploreLiveParticle(
      cue(),object(),group(),scenePoint,800,600,2
    );
    expect(scenePoint.x).toBeCloseTo(100,10);
    expect(scenePoint.y).toBeCloseTo(100,10);
    expect(pick?.dotId).toBe(101);
    expect(measure(pick!.dotId,202,group(),2).distancePx).toBe(50);
  });
  it("works at accepted minimum and maximum camera zoom",()=>{
    expect(measure(101,202,group(),0.5).distancePx).toBe(50);
    expect(measure(101,202,group(),3).distancePx).toBe(50);
  });
  it("rejects missing, wrong, unsafe, extra and forged cues",()=>{
    const c=cue();
    for(const bad of [
      null,{},[],false,{...c,tolerancePx:30},{...c,maxDots:10},
      {...c,objectId:"bulb"},{...c,stepId:"invalid step"},
      {...c,objectId:"../switch"},{...c,extra:true},
    ]){
      expect(()=>measureExploreLiveDotPair(
        unsafe(bad),object(),group(),101,202,800,600,1
      )).toThrow(RangeError);
    }
  });
  it("rejects mismatched or invalid visual objects and group ownership",()=>{
    for(const bad of [
      null,{...object(),id:"bulb"},{...object(),scale:-1},
      {...object(),position:{x:NaN,y:0.5}},
    ])expect(()=>measureExploreLiveDotPair(
      cue(),bad as ReturnType<typeof object>,group(),101,202,800,600,1
    )).toThrow(RangeError);
    expect(()=>measureExploreLiveDotPair(
      cue(),object(),{...group(),objectId:"battery"},101,202,800,600,1
    )).toThrow(RangeError);
  });
  it("rejects missing first or second dot IDs",()=>{
    for(const [a,b] of [[999,202],[101,999],[999,888]]){
      expect(()=>measure(a,b)).toThrow(RangeError);
    }
  });
  it("rejects negative, fractional, unsafe and nonnumeric requested IDs",()=>{
    for(const bad of [-1,1.25,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,null,"101"]){
      expect(()=>measure(bad as number,202)).toThrow(RangeError);
      expect(()=>measure(101,bad as number)).toThrow(RangeError);
    }
  });
  it("rejects duplicate or shared dot IDs even when neither is measured",()=>{
    const g=group(),dots=g.dots.map(d=>({...d}));
    dots[3].id=303;
    expect(()=>measure(101,202,{objectId:"switch",dots})).toThrow(RangeError);
    const reference=[g.dots[0],g.dots[0],g.dots[1]];
    expect(()=>measure(101,202,{objectId:"switch",dots:reference})).toThrow(RangeError);
  });
  it("rejects malformed x/y/targets/radius/opacity in any live dot",()=>{
    for(const patch of [
      {id:-1},{id:1.5},{x:NaN},{y:Infinity},{targetX:NaN},
      {targetY:Infinity},{radius:-1},{opacity:1.1},{opacity:-0.1},
    ]){
      const dots=group().dots.map(d=>({...d}));
      dots[3]={...dots[3],...patch};
      expect(()=>measure(101,202,{objectId:"switch",dots})).toThrow(RangeError);
    }
  });
  it("rejects invalid canvas dimensions and camera zoom",()=>{
    for(const [w,h] of [[0,600],[800,0],[Infinity,600],[800,NaN]]){
      expect(()=>measureExploreLiveDotPair(
        cue(),object(),group(),101,202,w,h,1
      )).toThrow(RangeError);
    }
    for(const zoom of [-1,0,0.49,3.01,NaN,Infinity]){
      expect(()=>measure(101,202,group(),zoom)).toThrow(RangeError);
    }
  });
  it("rejects more than 8192 particles in the target group",()=>{
    const many=Array.from({length:8193},(_,id)=>dot(id,id,100));
    expect(()=>measure(0,1,{objectId:"switch",dots:many})).toThrow(RangeError);
  });
  it("rejects nonfinite distance overflow rather than emitting Infinity",()=>{
    const dots=[dot(101,-1e308,0),dot(202,1e308,0)];
    expect(()=>measure(101,202,{objectId:"switch",dots})).toThrow(RangeError);
  });
  it("returns distinct fresh results on repeated calls and no global state",()=>{
    const a=measure(),b=measure();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
  it("does not call an AI provider or any network endpoint",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(measure().distancePx).toBe(50);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
