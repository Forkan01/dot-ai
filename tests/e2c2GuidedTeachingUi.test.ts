import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const code=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const ui=()=>code("components/StudentExplore.tsx");
const guide=()=>ui().split('aria-label="Guided lesson"')[1] ?? "";
const handler=(name:string)=>{
  const source=ui().split("const "+name+" = ")[1] ?? "";
  return source.split("\n  };")[0] ?? "";
};

describe("E2-C2 RED — opt-in guided teaching on the single existing Explore canvas",()=>{
  it("keeps the E2-C1 view-only camera, without a second renderer or particle loop",()=>{
    const s=ui();
    expect((s.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(s).toContain("sampleExploreCameraTransition(");
    expect(s).toContain("latestViewportRef.current");
    expect(s).toContain("viewport={viewport}");
  });
  it("imports the separate authored sequence fixture rather than editing the lesson schema",()=>{
    const s=ui();
    expect(s).toContain("getExploreTeachingSequenceFixture");
    expect(s).toContain('from "@/lib/exploreTeachingSequenceFixtures"');
    expect(s).toContain("createExploreTeachingStepPreview");
    expect(s).toContain('from "@/lib/exploreTeachingSequence"');
  });
  it("shows the guide only for the authored circuit sequence",()=>{
    const s=ui();
    expect(s).toContain('activeLesson.id === "circuit-components"');
    expect(s).toContain("teachingSequence");
    expect(s).toContain('aria-label="Guided lesson"');
  });
  it("has a separate titled, accessible guide from the existing Object inspector",()=>{
    const s=ui();
    expect(s).toContain('aria-label="Object inspector"');
    expect(s).toContain('aria-label="Guided lesson"');
    expect(guide()).toContain("Guided lesson");
  });
  it("shows an accurate step counter independent of selected object",()=>{
    expect(ui()).toContain("teachingStepIndex");
    expect(guide()).toContain("Step ");
    expect(guide()).toContain(" of ");
  });
  it("renders the authored step title and summary as learning copy",()=>{
    const g=guide();
    expect(g).toMatch(/\.(title|summary)/);
    expect(g).toContain("summary");
  });
  it("renders the real E1 authored role, explanation and reflection question",()=>{
    const g=guide();
    expect(g).toContain(".role");
    expect(g).toContain(".explanation");
    expect(g).toContain(".question");
  });
  it("offers keyboard-operable explicit Back, Next and Restart buttons",()=>{
    const g=guide();
    for(const name of [
      'aria-label="Back teaching step"',
      'aria-label="Next teaching step"',
      'aria-label="Restart teaching guide"'
    ]) expect(g).toContain(name);
    expect(g.match(/type="button"/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(g.match(/onClick=/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });
  it("blocks Back at the first step and Next at the last",()=>{
    const g=guide();
    expect(g).toContain("disabled=");
    expect(g).toContain("teachingStepIndex");
    expect(g).toContain(".steps.length");
  });
  it("provides Focus this step to reframe after manual interruption",()=>{
    expect(guide()).toContain('aria-label="Focus this step"');
    expect(guide()).toContain("onClick=");
  });
  it("validates live authored preview before committing teaching progression",()=>{
    const s=ui();
    expect(s).toContain("createExploreTeachingStepPreview(");
    expect(s).toContain("currentObjects");
    expect(s).toContain("setTeachingStepIndex");
    expect(s).toContain("navigateToViewpoint(");
  });
  it("reuses existing camera navigation and never makes a second RAF scheduler",()=>{
    const s=ui();
    expect(s).toContain("navigateToViewpoint(");
    expect(s).toContain("sampleExploreCameraTransition(");
    expect(handler("enterTeachingStep")).toContain("navigateToViewpoint(");
    expect(handler("enterTeachingStep")).not.toContain("requestAnimationFrame(");
    expect(handler("enterTeachingStep")).not.toContain("performance.now(");
  });
  it("does not make the guide mutate selection, approvals, Undo or physics",()=>{
    const s=handler("enterTeachingStep");
    expect(s).toContain("setTeachingStepIndex(");
    for(const forbidden of [
      "setSceneCommand(", "setSelectedObjectId(", "setObjects(",
      "setUndoReceipt(", "setApprovedVisualMoveCommand(",
      "setUndoApprovedMoveCommand(", "setEarthMoved("
    ]) expect(s).not.toContain(forbidden);
  });
  it("publishes polite progress and stale-scene feedback without spamming automatic steps",()=>{
    const g=guide();
    expect(g).toContain('aria-live="polite"');
    expect(g).toContain('role="status"');
    expect(g).toContain("teachingFeedback");
  });
  it("disables controls until the live scene matches the active circuit lesson",()=>{
    expect(guide()).toContain("liveSceneReady");
    expect(guide()).toContain("disabled=");
  });
  it("preserves E2-C1 manual cancellation and reduced-motion behavior",()=>{
    const s=ui();
    expect(s).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(s).toContain("cancelCameraTransition()");
    expect(s).toContain("onPanRequest={(dx, dy) => {");
    expect(s).toContain('aria-label="Reset view"');
    expect(s).toContain("cameraGenerationRef.current");
  });
  it("does not auto-advance from timers or RAF frames",()=>{
    const s=handler("enterTeachingStep");
    expect(s).not.toContain("setInterval(");
    expect(s).not.toContain("setTimeout(");
    expect(s).not.toContain("requestAnimationFrame(");
  });
  it("resets guide state with the keyed Explore session on topic switch",()=>{
    const s=ui();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain("teachingStepIndex");
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
  });
  it("keeps the accepted circuit viewpoint buttons and relationships intact",()=>{
    const s=ui();
    expect(s).toContain('aria-label="Authored circuit viewpoints"');
    expect(s).toContain("createExploreRelationshipView(");
    expect(s).toContain("selectObject(item.relatedObjectId)");
    expect(s).toContain("getCircuitExploreViewpoints()");
  });
  it("keeps Sun/Earth and frozen Infographic/Studio free from guide modifications",()=>{
    const s=ui();
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
    expect(s).toContain("Move Earth");
    expect(code("app/infographic/page.tsx")).toContain("Infographic");
    expect(code("app/studio/page.tsx")).toContain("Studio");
  });
});
