import { describe, expect, it, vi } from "vitest";
import { createExploreLesson } from "@/lib/exploreLessonContract";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { createExploreRelationshipView } from "@/lib/exploreLessonRelationships";
import { createVisualObject } from "@/lib/visualObjects";

const lesson=(id:"sun-earth-motion"|"circuit-components")=>{
  const value=getExploreLessonFixture(id);
  if(!value)throw new Error("Missing accepted offline fixture");
  return value;
};
const view=(id:"sun-earth-motion"|"circuit-components",selectedId:string|null)=>{
  const l=lesson(id);
  return createExploreRelationshipView(l,l.scene.objects,selectedId);
};

describe("E1-C RED — authored, scene-grounded Explore relationships",()=>{
  it("projects Earth's outgoing conceptual relation to the real Sun label",()=>{
    expect(view("sun-earth-motion","earth")).toMatchObject({
      selectedObjectId:"earth",selectedObjectLabel:"Earth",
      items:[{id:"earth-sun-position",kind:"relative-to",
        direction:"outgoing",relatedObjectId:"sun",relatedObjectLabel:"Sun"}],
    });
  });
  it("projects the same authored relation toward Sun as incoming from Earth",()=>{
    expect(view("sun-earth-motion","sun")).toMatchObject({
      selectedObjectId:"sun",selectedObjectLabel:"Sun",
      items:[{kind:"relative-to",direction:"incoming",
        relatedObjectId:"earth",relatedObjectLabel:"Earth"}],
    });
  });
  it("does not confuse relationship direction with particle motion",()=>{
    expect(view("sun-earth-motion","earth").items[0].direction)
      .toBe("outgoing");
    expect(view("sun-earth-motion","sun").items[0].direction)
      .toBe("incoming");
  });
  it("shows Battery's authored outgoing connection to Switch",()=>{
    expect(view("circuit-components","battery")).toMatchObject({
      selectedObjectId:"battery",selectedObjectLabel:"Battery",
      items:[{kind:"connects-to",direction:"outgoing",
        relatedObjectId:"switch",relatedObjectLabel:"Switch"}],
    });
  });
  it("shows Switch's incoming Battery and outgoing Bulb in lesson order",()=>{
    expect(view("circuit-components","switch").items).toMatchObject([
      {id:"battery-switch",direction:"incoming",kind:"connects-to",
        relatedObjectId:"battery",relatedObjectLabel:"Battery"},
      {id:"switch-bulb",direction:"outgoing",kind:"controls",
        relatedObjectId:"bulb",relatedObjectLabel:"Bulb"},
    ]);
  });
  it("shows Bulb's incoming relationship from Switch",()=>{
    expect(view("circuit-components","bulb")).toMatchObject({
      selectedObjectId:"bulb",selectedObjectLabel:"Bulb",
      items:[{kind:"controls",direction:"incoming",
        relatedObjectId:"switch",relatedObjectLabel:"Switch"}],
    });
  });
  it("never includes unrelated objects in the selected relationship list",()=>{
    const ids=view("circuit-components","battery").items.map(x=>x.relatedObjectId);
    expect(ids).toEqual(["switch"]);
    expect(ids).not.toContain("bulb");
  });
  it("preserves original authored relationship descriptions exactly",()=>{
    const l=lesson("circuit-components");
    const actual=createExploreRelationshipView(l,l.scene.objects,"switch");
    expect(actual.items.map(x=>x.description)).toEqual(
      l.relations.map(x=>x.description)
    );
  });
  it("selecting no object never fabricates relationships or selected labels",()=>{
    for(const id of ["sun-earth-motion","circuit-components"] as const) {
      expect(view(id,null)).toEqual({
        selectedObjectId:null,selectedObjectLabel:null,items:[],
      });
    }
  });
  it("a selected object with no authored relations has an empty list",()=>{
    const original=lesson("circuit-components");
    const l=createExploreLesson({
      ...original,relations:[original.relations[0]],
    });
    expect(createExploreRelationshipView(l,l.scene.objects,"bulb")).toEqual({
      selectedObjectId:"bulb",selectedObjectLabel:"Bulb",items:[],
    });
  });
  it("returns independently detached lists/items on repeat calls",()=>{
    const a=view("circuit-components","switch");
    const b=view("circuit-components","switch");
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.items).not.toBe(b.items);
    expect(a.items[0]).not.toBe(b.items[0]);
  });
  it("returns no direct references to the input scene or semantic relations",()=>{
    const l=lesson("sun-earth-motion");
    const r=createExploreRelationshipView(l,l.scene.objects,"earth");
    expect(r.items[0]).not.toBe(l.relations[0]);
    expect(r.items[0].relatedObjectLabel).toBe(l.scene.objects[0].label);
  });
  it("allows an explicitly moved object to retain its authentic relation",()=>{
    const l=lesson("circuit-components");
    const moved=l.scene.objects.map(o=>o.id==="switch"
      ? createVisualObject({...o,position:{x:0.35,y:0.64}})
      :o);
    const r=createExploreRelationshipView(l,moved,"switch");
    expect(r.items.map(x=>x.relatedObjectId)).toEqual(["battery","bulb"]);
  });
  it("allows valid live scale and rotation changes without rewriting explanations",()=>{
    const l=lesson("circuit-components");
    const moved=l.scene.objects.map(o=>o.id==="bulb"
      ? createVisualObject({...o,scale:0.4,rotation:Math.PI/3})
      :o);
    expect(createExploreRelationshipView(l,moved,"bulb").items[0].description)
      .toBe(l.relations[1].description);
  });
  it("rejects forged or missing selected IDs rather than falling back silently",()=>{
    const l=lesson("circuit-components");
    for(const id of ["nonexistent","sun",""]) {
      expect(()=>createExploreRelationshipView(l,l.scene.objects,id))
        .toThrow(RangeError);
    }
  });
  it("rejects scene object removal and unexpected inserted objects",()=>{
    const l=lesson("circuit-components");
    const extra=createVisualObject({id:"fake",shape:"dot",label:"Fake"});
    for(const objs of [
      l.scene.objects.slice(0,2),[...l.scene.objects,extra],
    ])expect(()=>createExploreRelationshipView(l,objs,"battery"))
      .toThrow(RangeError);
  });
  it("rejects reordered objects even if their IDs remain correct",()=>{
    const l=lesson("circuit-components");
    expect(()=>createExploreRelationshipView(l,[...l.scene.objects].reverse(),"switch"))
      .toThrow(RangeError);
  });
  it("rejects replacing a live object with a different shape",()=>{
    const l=lesson("circuit-components");
    const swapped=l.scene.objects.map(o=>o.id==="battery"
      ? createVisualObject({...o,shape:"triangle"}):o);
    expect(()=>createExploreRelationshipView(l,swapped,"battery"))
      .toThrow(RangeError);
  });
  it("rejects spoofed live object display labels",()=>{
    const l=lesson("circuit-components");
    const swapped=l.scene.objects.map(o=>o.id==="bulb"
      ? createVisualObject({...o,label:"Banned"}) :o);
    expect(()=>createExploreRelationshipView(l,swapped,"bulb"))
      .toThrow(RangeError);
  });
  it("rejects forged relation endpoints before computing a selected view",()=>{
    const l=lesson("circuit-components");
    expect(()=>createExploreRelationshipView({
      ...l,relations:[{...l.relations[0],to:"outside"}],
    },l.scene.objects,"battery")).toThrow(RangeError);
  });
  it("rejects mutated unknown relation types rather than guessing arrows",()=>{
    const l=lesson("circuit-components");
    expect(()=>createExploreRelationshipView({
      ...l,relations:[{...l.relations[0],kind:"electric-current" as never}],
    },l.scene.objects,"battery")).toThrow(RangeError);
  });
  it("rejects invalid live geometry and poisoned object arrays",()=>{
    const l=lesson("circuit-components");
    expect(()=>createExploreRelationshipView(
      l,l.scene.objects.map((o,i)=>i===0?{...o,scale:NaN}:o),"battery"
    )).toThrow(RangeError);
    expect(()=>createExploreRelationshipView(l,[null] as never,"battery"))
      .toThrow(RangeError);
  });
  it("does not mutate lesson, selected ID or live objects while projecting",()=>{
    const l=lesson("circuit-components"), live=l.scene.objects;
    const before=JSON.stringify({l,live});
    expect(view("circuit-components","switch").items).toHaveLength(2);
    expect(JSON.stringify({l,live})).toBe(before);
  });
  it("never calls a model API or browser storage for relationship metadata",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      createExploreRelationshipView(
        lesson("circuit-components"),
        lesson("circuit-components").scene.objects,"switch"
      );
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
