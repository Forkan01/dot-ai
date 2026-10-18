import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import {
  createExploreLesson, createExploreLessonPreview,
  createExploreLessonTeachingState,
} from "@/lib/exploreLessonContract";
import {
  getExploreLessonFixture, listExploreLessonFixtures,
} from "@/lib/exploreLessonFixtures";

const need = (id:string) => {
  const lesson=getExploreLessonFixture(id);
  expect(lesson).not.toBeNull();
  return lesson!;
};
const file=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("E1-A RED — two safe offline lessons on existing DOT scene engine",()=>{
  it("lists exactly the two named offline concepts in a stable order",()=>{
    expect(listExploreLessonFixtures()).toEqual([
      {id:"sun-earth-motion",title:"Sun and Earth"},
      {id:"circuit-components",title:"Simple circuit components"},
    ]);
  });
  it("returns a new list each time rather than mutable shared catalog arrays",()=>{
    const a=listExploreLessonFixtures(), b=listExploreLessonFixtures();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a[0]).not.toBe(b[0]);
  });
  it("retrieves the original Sun/Earth fixture with correct version",()=>{
    const l=need("sun-earth-motion");
    expect(l).toMatchObject({
      format:"dot-explore-lesson",version:1,id:"sun-earth-motion",
      title:"Sun and Earth",
    });
  });
  it("preserves the old scene ID, object shapes, positions and dot allocations",()=>{
    const l=need("sun-earth-motion");
    const old=createSolarSystemPreview(800,600);
    expect(l.scene).toEqual(old.scene);
    expect(l.dotCounts).toEqual([
      {objectId:"sun",count:64},{objectId:"earth",count:36},
    ]);
  });
  it("retains Sun/Earth teaching roles and the authored educational questions",()=>{
    const l=need("sun-earth-motion");
    expect(l.teaching.find(x=>x.objectId==="sun")?.role)
      .toBe("Star • reference point");
    expect(l.teaching.find(x=>x.objectId==="earth")?.role)
      .toBe("Planet • moving object");
    expect(l.teaching.find(x=>x.objectId==="earth")?.question)
      .toContain("Move Earth");
  });
  it("references a meaningful Earth-to-Sun relation without inventing orbit physics",()=>{
    const l=need("sun-earth-motion");
    expect(l.relations).toMatchObject([
      {from:"earth",to:"sun",kind:"relative-to"},
    ]);
  });
  it("can instantiate the exact old 100-dot scene with no second renderer",()=>{
    const l=need("sun-earth-motion");
    const a=createExploreLessonPreview(l,800,600);
    const b=createSolarSystemPreview(800,600);
    expect(a).toEqual(b);
  });
  it("retrieves an entirely different, nonastronomy educational fixture",()=>{
    const l=need("circuit-components");
    expect(l.id).toBe("circuit-components");
    expect(l.title).toBe("Simple circuit components");
    expect(l.scene.objects.map(x=>x.id)).toEqual(["battery","switch","bulb"]);
    expect(l.scene.objects.map(x=>x.shape)).toEqual(["square","line","circle"]);
  });
  it("includes one teaching record and one dot budget entry per component",()=>{
    const l=need("circuit-components");
    expect(l.teaching.map(x=>x.objectId))
      .toEqual(["battery","switch","bulb"]);
    expect(l.dotCounts.map(x=>x.objectId))
      .toEqual(["battery","switch","bulb"]);
    expect(l.dotCounts.reduce((n,d)=>n+d.count,0)).toBeGreaterThan(3);
    expect(l.dotCounts.reduce((n,d)=>n+d.count,0)).toBeLessThanOrEqual(384);
  });
  it("stores validated conceptual relationships but promises no physical simulation",()=>{
    const l=need("circuit-components");
    expect(l.relations.some(x=>x.kind==="connects-to")).toBe(true);
    expect(l.relations.some(x=>x.kind==="controls")).toBe(true);
    expect(l.relations.every(x=>x.from!==x.to)).toBe(true);
  });
  it("uses distinct object IDs and stable particle owners in both fixtures",()=>{
    for(const id of ["sun-earth-motion","circuit-components"]){
      const l=need(id);
      const p=createExploreLessonPreview(l,900,650);
      expect(p.scene.objects.map(x=>x.id)).toEqual(l.scene.objects.map(x=>x.id));
      expect(p.groups.map(x=>x.objectId)).toEqual(l.scene.objects.map(x=>x.id));
      const ids=p.groups.flatMap(x=>x.dots.map(d=>d.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it("projects real circuit teaching rather than Sun/Earth hardcoded copy",()=>{
    const l=need("circuit-components");
    const bulb=l.scene.objects.find(x=>x.id==="bulb")!;
    const state=createExploreLessonTeachingState(l,l.scene.objects,"bulb",{
      id:"bulb",label:"Bulb",x:bulb.position.x,y:bulb.position.y,
      scale:bulb.scale,rotationDegrees:bulb.rotation*(180/Math.PI),
    });
    expect(state.selected?.role).toMatch(/bulb|lamp|output/i);
    expect(state.selected?.explanation.toLowerCase()).toMatch(/bulb|light/);
    expect(state.properties?.id).toBe("bulb");
  });
  it("returns null for arbitrary input, forged topics and wrong casing",()=>{
    for(const id of ["unknown","", "../circuit-components","Circuit-Components","photosynthesis"]){
      expect(getExploreLessonFixture(id)).toBeNull();
    }
  });
  it("does not share mutable objects, teaching or particle targets across calls",()=>{
    const a=need("circuit-components"), b=need("circuit-components");
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.scene.objects[0]).not.toBe(b.scene.objects[0]);
    expect(a.teaching[0]).not.toBe(b.teaching[0]);
    const p=createExploreLessonPreview(a,800,600);
    p.groups[0].dots[0].targetX=999;
    expect(createExploreLessonPreview(b,800,600).groups[0].dots[0].targetX)
      .not.toBe(999);
  });
  it("validates every built-in fixture through the same public contract",()=>{
    for(const {id} of listExploreLessonFixtures()){
      const l=need(id);
      expect(createExploreLesson(l)).toEqual(l);
    }
  });
  it("keeps old Explore and paused Infographic/Studio pages independent",()=>{
    const exp=renderToStaticMarkup(createElement(ExplorePage));
    const info=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect((exp.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(exp).toContain('aria-label="Object inspector"');
    expect(info).toContain('aria-label="DOT student infographic page"');
    expect(studio).toContain("Shape Morph Demo");
  });
  it("does not change the existing T25 canvas/Explore source during RED",()=>{
    const canvas=file("components/SolarSystemCanvas.tsx");
    const explore=file("components/StudentExplore.tsx");
    expect(canvas).toContain("createSolarSystemPreview(width, height)");
    expect(explore).toContain("<SolarSystemCanvas");
    expect(explore).toContain("<StudentApprovedMoveUndo");
    expect(explore).toContain("<StudentVisualMoveApproval");
    expect((canvas.match(/<canvas\b/g)||[])).toHaveLength(1);
  });
  it("does not call fetch or use browser storage while resolving offline fixtures",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const listings=listExploreLessonFixtures();
      getExploreLessonFixture("sun-earth-motion");
      getExploreLessonFixture("circuit-components");
      expect(listings).toBeDefined();
      expect(spy).not.toHaveBeenCalled();
      expect(file("lib/exploreLessonFixtures.ts")).not.toContain("fetch(");
      expect(file("lib/exploreLessonFixtures.ts")).not.toContain("localStorage");
    }finally{spy.mockRestore();}
  });
});
