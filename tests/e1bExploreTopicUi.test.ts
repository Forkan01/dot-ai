import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createExploreLessonPreview } from "@/lib/exploreLessonContract";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

const file=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const canvas=()=>file("components/SolarSystemCanvas.tsx");
const explore=()=>file("components/StudentExplore.tsx");
const home=()=>file("components/StudentHome.tsx");

describe("E1-B RED — two subjects on one original DOT canvas",()=>{
  it("preserves one Explore SSR canvas and accessible inspector",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(html).toContain('aria-label="Object inspector"');
  });
  it("keeps one original Canvas2D renderer and one JSX canvas",()=>{
    expect(canvas()).toContain("renderMultiObjectScene(");
    expect((canvas().match(/<canvas\b/g)||[])).toHaveLength(1);
    expect((explore().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("adds an optional validated E1-A lesson prop",()=>{
    expect(canvas()).toMatch(/readonly\s+initialExploreLesson\?\s*:\s*ExploreLessonV1/);
  });
  it("builds the existing editable scene from E1-A DOT targets",()=>{
    expect(canvas()).toContain("createExploreLessonPreview(");
    expect(canvas()).toContain("createEditableSceneFromPreview(");
  });
  it("retains default Sun/Earth initialization for old Studio consumers",()=>{
    expect(canvas()).toContain("createSolarSystemPreview(width, height)");
  });
  it("keeps real animation, scene rendering, resizing and dragging",()=>{
    for(const token of ["createAnimationLoop(","resizeSolarSystemPreview(",
      "renderMultiObjectScene(","beginDotTransition(",
      "beginPreviewDrag(","updatePreviewDrag("]) {
      expect(canvas()).toContain(token);
    }
  });
  it("keeps the accepted live Apply and Undo receipt processing",()=>{
    for(const token of ["approvedVisualMoveCommand","undoApprovedMoveCommand",
      "createStudentApprovedMoveUndoReceipt","validateStudentApprovedMoveUndoReceipt"]) {
      expect(canvas()).toContain(token);
    }
  });
  it("parses browser location after client mount, never from SSR window",()=>{
    const source=explore();
    expect(source).toContain("resolveExploreTopicQuery(");
    expect(source).toContain("window.location.search");
    expect(source).toContain("useEffect(");
  });
  it("loads only authored and validated E1-A fixture IDs",()=>{
    expect(explore()).toContain("getExploreLessonFixture(");
    expect(explore()).toContain("activeLesson");
  });
  it("keys the same canvas by lesson ID to destroy prior scene ownership",()=>{
    expect(explore()).toMatch(/<SolarSystemCanvas\s+key=\{activeLesson\.id\}/);
  });
  it("passes the active educational lesson to the single canvas",()=>{
    expect(explore()).toContain("initialExploreLesson={activeLesson}");
    expect((explore().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("projects authored teaching on live selected scene objects",()=>{
    expect(explore()).toContain("createExploreLessonTeachingState(");
  });
  it("shows both curated Explore lesson links",()=>{
    expect(explore()).toContain("/explore?topic=circuit-components");
    expect(explore()).toContain("/explore?topic=sun-earth-motion");
  });
  it("uses real navigation links to reset entire stale session state",()=>{
    expect(explore()).toMatch(/<a\s+[^>]*href="\/explore\?topic=circuit-components"/);
    expect(explore()).toMatch(/<a\s+[^>]*href="\/explore\?topic=sun-earth-motion"/);
  });
  it("shows the selected lesson title",()=>{
    expect(explore()).toContain("activeLesson.title");
  });
  it("offers an accessible warning for an unsupported URL topic",()=>{
    expect(explore()).toContain("topicWarning");
    expect(explore()).toMatch(/aria-live="polite"|role="status"/);
  });
  it("shows old Move Earth/Return Earth ONLY for the Sun/Earth lesson",()=>{
    expect(explore()).toMatch(/activeLesson\.id\s*===\s*"sun-earth-motion"\s*&&\s*\(/);
    expect(explore()).toContain("Move Earth");
    expect(explore()).toContain("Return Earth");
  });
  it("does not describe a circuit scene as an orbital simulation",()=>{
    expect(explore()).toMatch(/circuit|Circuit/);
    expect(explore()).toMatch(/illustration|diagram/i);
  });
  it("retains all the B3/B4 scene and approval/Undo callbacks",()=>{
    for(const token of ["onSceneChange={setObjects}",
      "onSelectionChange={setSelectedObjectId}",
      "approvedVisualMoveCommand={approvedVisualMoveCommand}",
      "onApprovedVisualMoveStatus={finishApprovedVisualMove}",
      "undoApprovedMoveCommand={undoApprovedMoveCommand}",
      "onApprovedMoveUndoReceipt={setUndoReceipt}"]) {
      expect(explore()).toContain(token);
    }
    expect(explore()).toContain("<StudentVisualMoveApproval");
    expect(explore()).toContain("<StudentApprovedMoveUndo");
  });
  it("adds an Explore circuit link to Home",()=>{
    expect(home()).toContain("/explore?topic=circuit-components");
    expect(home()).toMatch(/circuit|Circuit/);
  });
  it("keeps the simple single Home prompt and no fake model promise",()=>{
    expect(home()).toContain("resolveStudentLearningPrompt(");
    expect(home()).toMatch(/circuit|Circuit/);
    expect(home()).not.toContain("AI-generated circuit lesson is available");
  });
  it("preserves separately accepted Infographic and Studio page SSR",()=>{
    const info=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect(info).toContain('aria-label="DOT student infographic page"');
    expect(studio).toContain("Shape Morph Demo");
  });
  it("retains the real offline circuit particles and 3 object owners",()=>{
    const lesson=getExploreLessonFixture("circuit-components")!;
    const preview=createExploreLessonPreview(lesson,800,600);
    expect(preview.scene.objects.map(o=>o.id)).toEqual(["battery","switch","bulb"]);
    expect(preview.groups.map(g=>g.dots.length)).toEqual([48,16,36]);
    expect(new Set(preview.groups.flatMap(g=>g.dots.map(d=>d.id))).size).toBe(100);
  });
  it("keeps accurate authored circuit explanations without physical current claims",()=>{
    const lesson=getExploreLessonFixture("circuit-components")!;
    expect(lesson.teaching.some(t=>t.explanation.includes("not a standardized schematic symbol"))).toBe(true);
    expect(lesson.teaching.some(t=>t.explanation.includes("does not change a simulated current"))).toBe(true);
    expect(lesson.relations.some(r=>r.kind==="controls")).toBe(true);
  });
});
