import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createExploreLessonPreview } from "@/lib/exploreLessonContract";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import {
  createExploreViewpointSet,createExploreViewpointPreview,
} from "@/lib/exploreViewpointContract";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const circuit=()=>getExploreLessonFixture("circuit-components")!;
const file=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("E2-A RED — one safe 2D Switch-focus viewpoint fixture",()=>{
  it("offers exactly circuit overview then switch focus",()=>{
    expect(getCircuitExploreViewpoints().views.map(v=>v.id))
      .toEqual(["circuit-overview","switch-focus"]);
  });
  it("uses the strict new additive versioned viewpoint envelope",()=>{
    const fixture=getCircuitExploreViewpoints();
    expect(fixture).toMatchObject({
      format:"dot-explore-viewpoints",version:1,
      lessonId:"circuit-components",
    });
    expect(fixture.views).toHaveLength(2);
  });
  it("authentically targets the current circuit switch, not a new virtual object",()=>{
    const data=getCircuitExploreViewpoints();
    expect(data.views[1]).toMatchObject({
      id:"switch-focus",kind:"focus",focusObjectId:"switch",zoom:2,
    });
    expect(circuit().scene.objects.some(x=>x.id===data.views[1].focusObjectId))
      .toBe(true);
  });
  it("retains a clean unselected whole-scene overview at zoom one",()=>{
    expect(getCircuitExploreViewpoints().views[0]).toMatchObject({
      id:"circuit-overview",kind:"overview",focusObjectId:null,zoom:1,
    });
  });
  it("validates the authored fixture through the exact same public contract",()=>{
    const input=getCircuitExploreViewpoints();
    expect(createExploreViewpointSet(input,circuit())).toEqual(input);
  });
  it("separates returned config arrays and object records on every call",()=>{
    const a=getCircuitExploreViewpoints(),b=getCircuitExploreViewpoints();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.views).not.toBe(b.views);
    expect(a.views[1]).not.toBe(b.views[1]);
  });
  it("generates a camera-only switch focus with exact live scene identity",()=>{
    const l=circuit(),v=getCircuitExploreViewpoints();
    const p=createExploreViewpointPreview(v,l,l.scene.objects,"switch-focus",800,600);
    expect(p.focusObjectId).toBe("switch");
    expect(p.camera).toEqual({zoom:2,offsetX:-400,offsetY:-276});
  });
  it("keeps explanations conceptual, not electrical physics or 3D anatomy",()=>{
    const v=getCircuitExploreViewpoints();
    const text=v.views.map(x=>x.description).join(" ").toLowerCase();
    expect(text).toMatch(/dot|illustration|sketch/);
    expect(v.views[1].description.toLowerCase()).toContain("switch");
    expect(text).not.toMatch(/simulates voltage|3d interior|current simulation/);
  });
  it("does not extend the original strict E1-A lesson with viewpoint keys",()=>{
    const lesson=circuit();
    expect(Object.keys(lesson).sort()).toEqual([
      "dotCounts","format","id","relations","scene","teaching","title","version",
    ]);
    expect("views" in lesson).toBe(false);
  });
  it("preserves exact Sun/Earth canonical scene and owned particles",()=>{
    const l=getExploreLessonFixture("sun-earth-motion")!;
    expect(createExploreLessonPreview(l,800,600))
      .toEqual(createSolarSystemPreview(800,600));
  });
  it("leaves existing single Explore renderer and its camera interactions unchanged",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    const source=file("components/StudentExplore.tsx");
    expect(source).toContain("frameStudentCanvasObject(");
    expect(source).toContain("createExploreLessonTeachingState(");
    // E2-B now wires the accepted pure E2-A camera preview into Explore.
    // This replaces only E2-A's obsolete "no controls yet" assertion;
    // the one-canvas, unchanged-lesson and safe camera regressions stay intact.
    expect(source).toContain("createExploreViewpointPreview(");
  });
  it("retains T25 approved move and one-use Undo with no E2-A UI edits",()=>{
    const source=file("components/StudentExplore.tsx");
    expect(source).toContain("approvedVisualMoveCommand={approvedVisualMoveCommand}");
    expect(source).toContain("undoApprovedMoveCommand={undoApprovedMoveCommand}");
    expect(source).toContain("<StudentApprovedMoveUndo");
  });
  it("preserves independently functional Infographic and Studio server output",()=>{
    const info=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect(info).toContain('aria-label="DOT student infographic page"');
    expect(studio).toContain("Shape Morph Demo");
  });
  it("has no fetch, storage or model calls in fixture assembly",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      getCircuitExploreViewpoints();
      expect(spy).not.toHaveBeenCalled();
      const source=file("lib/exploreViewpointFixtures.ts");
      expect(source).not.toContain("fetch(");
      expect(source).not.toContain("localStorage");
    }finally{spy.mockRestore();}
  });
});
