import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const ui=()=>read("components/StudentExplore.tsx");
const guide=()=>ui().split('aria-label="Guided lesson"')[1]??"";
const handler=(name:string)=>
  ui().split("const "+name+" = ")[1]?.split("\n  };")[0]??"";

describe("E3-A RED — explicit inspection from authored teaching steps",()=>{
  it("imports the new pure intent helper and leaves all original lessons alone",()=>{
    const s=ui();
    expect(s).toContain('from "@/lib/exploreGuidedInspection"');
    expect(s).toContain("createExploreGuidedInspectionIntent");
    expect(s).toContain("createExploreTeachingStepPreview(");
  });
  it("offers Inspect this component within existing Guided lesson, not global tools",()=>{
    const g=guide();
    expect(g).toContain("Inspect this component");
    expect(g).toContain('aria-label="Inspect guided component"');
  });
  it("shows the new button only when the authored step has a real object",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain("Inspect this component");
  });
  it("uses a native keyboard-operable button with clear accessible label",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Inspect guided component"');
    expect(g).toContain("onClick=");
    expect(g).toContain("focus-visible:");
  });
  it("disables guided inspection before the live DOT scene is ready",()=>{
    const g=guide();
    expect(g).toContain("disabled={!liveSceneReady}");
  });
  it("runs inspection only on student explicit click, not on step change",()=>{
    const g=guide();
    expect(g).toContain("onClick={() => inspectTeachingObject(");
    expect(handler("enterTeachingStep")).not.toContain("inspectTeachingObject(");
    expect(handler("enterTeachingStep")).not.toContain("selectObject(");
  });
  it("validates real current lesson and live objects on inspection activation",()=>{
    const h=handler("inspectTeachingObject");
    expect(h).toContain("createExploreGuidedInspectionIntent(");
    expect(h).toContain("activeLesson");
    expect(h).toContain("currentObjects");
    expect(h).toContain("teachingSequence");
    expect(h).toContain("circuitViewpoints");
  });
  it("uses accepted canvas selection command rather than forging React selection state",()=>{
    const h=handler("inspectTeachingObject");
    expect(h).toContain("selectObject(intent.objectId)");
    expect(h).not.toContain("setSelectedObjectId(");
    expect(h).not.toContain("setSelectedProperties(");
    expect(ui()).toContain('type: "select"');
  });
  it("keeps a distinct, validation-safe handler and readable feedback",()=>{
    const h=handler("inspectTeachingObject");
    expect(h).toContain("if (!");
    expect(h).toContain("try {");
    expect(h).toContain("catch");
    expect(h).toContain("setTeachingFeedback(");
  });
  it("must not claim a canvas selection was confirmed synchronously",()=>{
    const h=handler("inspectTeachingObject");
    expect(h).not.toContain("setSelectedObjectId(");
    expect(h).not.toContain("setSelectedProperties(");
    expect(h).not.toContain("Selection confirmed");
  });
  it("never updates camera or schedules RAF during pure inspection",()=>{
    const h=handler("inspectTeachingObject");
    for(const forbidden of [
      "setViewport(", "navigateToViewpoint(", "requestAnimationFrame(",
      "performance.now(", "cancelCameraTransition(", "frameSelected("
    ])expect(h).not.toContain(forbidden);
  });
  it("never edits DOT particles or issues Apply/Undo from the inspection handler",()=>{
    const h=handler("inspectTeachingObject");
    for(const forbidden of [
      "setSceneCommand(", "setApprovedVisualMoveCommand(",
      "setUndoApprovedMoveCommand(", "setUndoReceipt(",
      "setObjects(", "setEarthMoved("
    ])expect(h).not.toContain(forbidden);
  });
  it("leaves the accepted camera-only Focus this step separate",()=>{
    const g=guide();
    expect(g).toContain('aria-label="Focus this step"');
    expect(handler("enterTeachingStep")).toContain("navigateToViewpoint(");
    expect(handler("inspectTeachingObject")).not.toContain("navigateToViewpoint(");
  });
  it("keeps the E2-C2 Back, Next, Restart step progress behavior unchanged",()=>{
    const g=guide();
    for(const a of ["Back teaching step","Next teaching step",
      "Restart teaching guide","Focus this step"]){
      expect(g).toContain(a);
    }
    expect(ui()).toContain("setTeachingStepIndex(targetIndex)");
  });
  it("retains only one original SolarSystemCanvas renderer",()=>{
    const s=ui();
    expect((s.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(s).toContain("viewport={viewport}");
    expect(s).toContain("onSelectionChange={setSelectedObjectId}");
  });
  it("preserves E1-C related-object inspection and B3/B4 editor safety",()=>{
    const s=ui();
    expect(s).toContain("selectObject(item.relatedObjectId)");
    expect(s).toContain("createExploreRelationshipView(");
    expect(s).toContain("applyApprovedVisualMove");
    expect(s).toContain("undoLastApprovedMove");
  });
  it("keeps topic-reset session safety, and does not add guide to Sun/Earth",()=>{
    const s=ui();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain('activeLesson.id === "circuit-components"');
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
  });
  it("does not modify frozen Infographic and Studio pages",()=>{
    expect(read("app/infographic/page.tsx")).toContain("StudentInfographic");
    expect(read("app/studio/page.tsx")).toContain("DotWorkspace");
  });
});
