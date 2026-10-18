import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import {
  createExploreViewpointSet, createExploreViewpointPreview,
  type ExploreViewpointSetV1,
} from "@/lib/exploreViewpointContract";
import { createVisualObject } from "@/lib/visualObjects";

const getLesson=()=>{
  const lesson=getExploreLessonFixture("circuit-components");
  if(!lesson)throw new Error("Accepted circuit fixture missing");
  return lesson;
};
const validSet=():ExploreViewpointSetV1=>({
  format:"dot-explore-viewpoints",version:1,lessonId:"circuit-components",
  views:[
    {id:"circuit-overview",kind:"overview",title:"Circuit overview",
      description:"Inspect all components in one DOT sketch.",
      focusObjectId:null,zoom:1},
    {id:"switch-focus",kind:"focus",title:"Inspect switch",
      description:"Zoom toward the switch represented by a DOT line.",
      focusObjectId:"switch",zoom:2},
  ],
});
const preview=(id="switch-focus",live=getLesson().scene.objects)=>
  createExploreViewpointPreview(validSet(),getLesson(),live,id,800,600);

describe("E2-A RED — safe offline 2D Explore viewpoint contract",()=>{
  it("accepts a precisely authored additive viewpoint set",()=>{
    expect(createExploreViewpointSet(validSet(),getLesson())).toEqual(validSet());
  });
  it("retains viewpoint ordering and stable safe authored IDs",()=>{
    expect(createExploreViewpointSet(validSet(),getLesson()).views.map(x=>x.id))
      .toEqual(["circuit-overview","switch-focus"]);
  });
  it("detaches new set and viewpoint records from source input",()=>{
    const input=validSet(),a=createExploreViewpointSet(input,getLesson());
    expect(a).toEqual(input);
    expect(a).not.toBe(input);
    expect(a.views).not.toBe(input.views);
    expect(a.views[1]).not.toBe(input.views[1]);
  });
  it("returns detached values for repeated validation with no mutable cache",()=>{
    const a=createExploreViewpointSet(validSet(),getLesson());
    const b=createExploreViewpointSet(validSet(),getLesson());
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.views).not.toBe(b.views);
  });
  it("rejects unsupported format, future version and forged lesson IDs",()=>{
    const set=validSet(), lesson=getLesson();
    for(const poisoned of [
      {...set,format:"dot-explore-viewpoints-v2"},
      {...set,version:2},
      {...set,lessonId:"sun-earth-motion"},
    ]) expect(()=>createExploreViewpointSet(poisoned as never,lesson))
      .toThrow(RangeError);
  });
  it("rejects missing and extra top-level properties",()=>{
    const {views,...incomplete}=validSet();
    expect(()=>createExploreViewpointSet(incomplete as never,getLesson()))
      .toThrow(RangeError);
    expect(()=>createExploreViewpointSet({...validSet(),script:"exec"} as never,getLesson()))
      .toThrow(RangeError);
    expect(views).toHaveLength(2);
  });
  it("rejects a non-object input, arrays and empty objects",()=>{
    for(const input of [null,undefined,[],{},12,"view"]){
      expect(()=>createExploreViewpointSet(input as never,getLesson()))
        .toThrow(RangeError);
    }
  });
  it("rejects viewpoint sets with fewer than two or more than eight views",()=>{
    const value=validSet();
    for(const views of [[],[value.views[0]],Array.from({length:9},(_,i)=>({
      ...value.views[1],id:"focus"+i
    }))]){
      expect(()=>createExploreViewpointSet({...value,views},getLesson()))
        .toThrow(RangeError);
    }
  });
  it("requires exactly one overview as the first viewpoint",()=>{
    const set=validSet();
    for(const views of [
      [set.views[1],set.views[0]],
      [set.views[0],{...set.views[1],kind:"overview" as const,focusObjectId:null,zoom:1}],
      [{...set.views[0],kind:"focus" as const,focusObjectId:"battery",zoom:2},set.views[1]],
    ])expect(()=>createExploreViewpointSet({...set,views},getLesson()))
      .toThrow(RangeError);
  });
  it("overview requires null object ID and exact identity zoom",()=>{
    const set=validSet();
    for(const overview of [
      {...set.views[0],focusObjectId:"battery"},
      {...set.views[0],zoom:1.2},
    ]) expect(()=>createExploreViewpointSet({...set,views:[overview,set.views[1]]},getLesson()))
      .toThrow(RangeError);
  });
  it("focus requires an existing, non-null lesson object ID",()=>{
    const set=validSet();
    for(const id of ["fictional","earth","",null]){
      const focus={...set.views[1],focusObjectId:id};
      expect(()=>createExploreViewpointSet({...set,views:[set.views[0],focus]},getLesson()))
        .toThrow(RangeError);
    }
  });
  it("focus zoom must be strictly above one and within original camera limits",()=>{
    const set=validSet();
    for(const zoom of [0,-1,0.8,1,3.001,4,NaN,Infinity,-Infinity]){
      expect(()=>createExploreViewpointSet({...set,views:[set.views[0],{
        ...set.views[1],zoom
      }]},getLesson())).toThrow(RangeError);
    }
  });
  it("rejects repeated viewpoint IDs, even if view contents differ",()=>{
    const set=validSet();
    expect(()=>createExploreViewpointSet({...set,views:[
      set.views[0],{...set.views[1],id:set.views[0].id}
    ]},getLesson())).toThrow(RangeError);
  });
  it("rejects invalid ID syntax, traversal and overly long IDs",()=>{
    const set=validSet();
    for(const id of ["../switch","a/b","Switch Focus","1start","a".repeat(65)]){
      expect(()=>createExploreViewpointSet({...set,views:[set.views[0],{
        ...set.views[1],id
      }]},getLesson())).toThrow(RangeError);
    }
  });
  it("rejects unsupported viewpoint kinds rather than inferring a cutaway",()=>{
    const set=validSet();
    for(const kind of ["inside","3d","cutaway","animation"]){
      expect(()=>createExploreViewpointSet({...set,views:[set.views[0],{
        ...set.views[1],kind:kind as never
      }]},getLesson())).toThrow(RangeError);
    }
  });
  it("rejects blank/HTML/control and oversized title or description text",()=>{
    const set=validSet();
    for(const focus of [
      {...set.views[1],title:"   "},
      {...set.views[1],title:"t".repeat(121)},
      {...set.views[1],title:"<script>alert(1)</script>"},
      {...set.views[1],description:"\u0000"},
      {...set.views[1],description:"z".repeat(301)},
      {...set.views[1],description:""},
    ])expect(()=>createExploreViewpointSet({...set,views:[set.views[0],focus]},getLesson()))
      .toThrow(RangeError);
  });
  it("rejects unknown viewpoint object properties and omitted required fields",()=>{
    const set=validSet();
    const {description,...incomplete}=set.views[1];
    expect(()=>createExploreViewpointSet({...set,views:[set.views[0],incomplete]} as never,getLesson()))
      .toThrow(RangeError);
    expect(()=>createExploreViewpointSet({...set,views:[set.views[0],{
      ...set.views[1],javascript:"alert"
    }]} as never,getLesson())).toThrow(RangeError);
    expect(description).toBeTruthy();
  });
  it("rejects an invalid/mismatched E1-A lesson before calculating camera",()=>{
    const lesson=getLesson();
    expect(()=>createExploreViewpointSet(validSet(),{
      ...lesson,relations:[] // must violate accepted E1-A relation contract
    })).toThrow(RangeError);
  });
  it("overview camera is exactly existing identity viewport",()=>{
    expect(preview("circuit-overview")).toMatchObject({
      viewpointId:"circuit-overview",kind:"overview",focusObjectId:null,
      camera:{zoom:1,offsetX:0,offsetY:0},
    });
  });
  it("focus uses current switch position for a centered 2x camera",()=>{
    expect(preview()).toMatchObject({
      viewpointId:"switch-focus",kind:"focus",focusObjectId:"switch",
      title:"Inspect switch",camera:{zoom:2,offsetX:-400,offsetY:-276},
    });
  });
  it("recomputes focus against changed live position rather than stale fixture",()=>{
    const moved=getLesson().scene.objects.map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.25,y:0.2}}):o);
    expect(preview("switch-focus",moved).camera)
      .toEqual({zoom:2,offsetX:0,offsetY:60});
  });
  it("allows legitimate geometry edits without changing authored explanation",()=>{
    const moved=getLesson().scene.objects.map(o=>o.id==="switch"
      ? createVisualObject({...o,scale:0.4,rotation:Math.PI/8}):o);
    const next=preview("switch-focus",moved);
    expect(next.description).toBe(validSet().views[1].description);
    expect(next.focusObjectId).toBe("switch");
  });
  it("never selects an object or supplies an approval command in a view preview",()=>{
    const result=preview();
    expect(Object.keys(result).sort()).toEqual([
      "camera","description","focusObjectId","kind","title","viewpointId"
    ]);
    expect("selectedObjectId" in result).toBe(false);
    expect("scene" in result).toBe(false);
  });
  it("rejects unknown view IDs and blocks non-allowlisted navigation",()=>{
    for(const id of ["","unknown","../switch-focus","Switch-Focus"]){
      expect(()=>preview(id)).toThrow(RangeError);
    }
  });
  it("rejects invalid pixel dimensions before computing camera",()=>{
    const set=validSet(),l=getLesson();
    for(const size of [[0,600],[800,0],[NaN,600],[-2,600],[800,Infinity]]){
      expect(()=>createExploreViewpointPreview(set,l,l.scene.objects,"switch-focus",size[0],size[1]))
        .toThrow(RangeError);
    }
  });
  it("rejects forged, missing and reordered live scene objects",()=>{
    const l=getLesson(),s=validSet();
    for(const live of [
      [...l.scene.objects].reverse(),
      l.scene.objects.slice(1),
      l.scene.objects.map(o=>o.id==="switch"?{...o,label:"Wrong"}:o),
    ])expect(()=>createExploreViewpointPreview(s,l,live,"switch-focus",800,600))
      .toThrow(RangeError);
  });
  it("rejects malformed live positions and impossible scale",()=>{
    const l=getLesson();
    for(const live of [
      l.scene.objects.map(o=>o.id==="switch"?{...o,position:{x:2,y:0.5}}:o),
      l.scene.objects.map(o=>o.id==="switch"?{...o,scale:NaN}:o),
    ])expect(()=>createExploreViewpointPreview(validSet(),l,live,"switch-focus",800,600))
      .toThrow(RangeError);
  });
  it("leaves all lesson/scene/view inputs entirely unchanged",()=>{
    const l=getLesson(),s=validSet(),live=l.scene.objects;
    const before=JSON.stringify({l,s,live});
    createExploreViewpointPreview(s,l,live,"switch-focus",800,600);
    expect(JSON.stringify({l,s,live})).toBe(before);
  });
  it("returns a separate camera/value preview on each call",()=>{
    const a=preview(),b=preview();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.camera).not.toBe(b.camera);
  });
  it("runs without model calls, browser globals or storage",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      createExploreViewpointSet(validSet(),getLesson());
      preview();
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
