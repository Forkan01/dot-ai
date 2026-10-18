import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const student=()=>read("components/StudentExplore.tsx");
const canvas=()=>read("components/SolarSystemCanvas.tsx");
const guide=()=>student().split('aria-label="Guided lesson"')[1]??"";
const handler=(name:string)=>{
  const section=student().split("const "+name+" = ")[1]??"";
  return section.split("\n  };")[0]??"";
};

describe("E3-B RED — student-requested DOT emphasis in the single accepted renderer",()=>{
  it("retains the existing one and only SolarSystemCanvas in Explore",()=>{
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(student()).toContain("viewport={viewport}");
  });
  it("imports the separate pure E3-B cue rather than editing E1/E2 schemas",()=>{
    const s=student();
    expect(s).toContain("createExploreDotEmphasisCue");
    expect(s).toContain('from "@/lib/exploreDotEmphasis"');
    expect(s).toContain("createExploreGuidedInspectionIntent");
  });
  it("shows Highlight this component only in object-specific guide steps",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain("Highlight this component");
    expect(g).toContain('aria-label="Highlight guided DOT component"');
  });
  it("offers an accessible keyboard-operable native button",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Highlight guided DOT component"');
    expect(g).toContain("onClick=");
    expect(g).toContain("focus-visible:");
  });
  it("disables the new visual action until real canvas hydration",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("does not trigger emphasis from Next, Back or Restart automatically",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("playGuidedDotEmphasis(");
    expect(h).not.toContain("setDotEmphasisCommand(");
  });
  it("has a dedicated click-only handler validating real active live objects",()=>{
    const h=handler("playGuidedDotEmphasis");
    expect(h).toContain("createExploreDotEmphasisCue(");
    expect(h).toContain("activeLesson");
    expect(h).toContain("currentObjects");
    expect(h).toContain("teachingSequence");
    expect(h).toContain("circuitViewpoints");
  });
  it("handles invalid or unloaded scene safely without issuing a command",()=>{
    const h=handler("playGuidedDotEmphasis");
    expect(h).toContain("if (!");
    expect(h).toContain("try {");
    expect(h).toContain("catch");
    expect(h).toContain("setTeachingFeedback(");
  });
  it("sends a distinct revision-numbered emphasis command to the canvas",()=>{
    const s=student(),h=handler("playGuidedDotEmphasis");
    expect(s).toContain("dotEmphasisCommand={dotEmphasisCommand}");
    expect(h).toContain("setDotEmphasisCommand(");
    expect(h).toContain("revision");
  });
  it("does not select an object, edit DOT geometry or alter Apply/Undo on click",()=>{
    const h=handler("playGuidedDotEmphasis");
    for(const forbidden of [
      "selectObject(", "setSceneCommand(", "setSelectedObjectId(",
      "setApprovedVisualMoveCommand(", "setUndoApprovedMoveCommand(",
      "setUndoReceipt(", "setEarthMoved(", "setObjects(",
    ]) expect(h).not.toContain(forbidden);
  });
  it("does not manipulate camera or start another browser animation loop",()=>{
    const h=handler("playGuidedDotEmphasis");
    for(const forbidden of [
      "navigateToViewpoint(", "setViewport(", "requestAnimationFrame(",
      "performance.now(", "setTimeout(", "setInterval(",
    ])expect(h).not.toContain(forbidden);
  });
  it("preserves both E3-A Inspect and E2-C2 Focus controls",()=>{
    const g=guide();
    expect(g).toContain('aria-label="Inspect guided component"');
    expect(g).toContain('aria-label="Focus this step"');
    expect(g).toContain("Inspect this component");
  });
  it("retains accepted selected-object inspector and camera feedback",()=>{
    const s=student();
    expect(s).toContain('aria-label="Object inspector"');
    expect(s).toContain("onSelectionChange={setSelectedObjectId}");
    expect(s).toContain('aria-label="Viewpoint navigation feedback"');
    expect(s).toContain("cancelCameraTransition()");
  });
  it("keeps the optional canvas command nullable for existing Studio consumers",()=>{
    const s=canvas();
    expect(s).toContain("dotEmphasisCommand");
    expect(s).toContain("dotEmphasisCommand = null");
  });
  it("validates the cue against actual mounted authored lesson and live scene",()=>{
    const s=canvas();
    expect(s).toContain("initialExploreLessonRef.current");
    expect(s).toContain("dotEmphasisCommand.cue");
    expect(s).toContain("previewRef.current");
  });
  it("uses pure time sampling inside the accepted canvas drawing lifecycle",()=>{
    const s=canvas();
    expect(s).toContain("sampleExploreDotEmphasis(");
    expect(s).toContain("createAnimationLoop(");
    expect((s.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
  });
  it("uses the existing per-object dot color style, not a second renderer",()=>{
    const s=canvas();
    expect(s).toContain("renderMultiObjectScene(");
    expect((s.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    expect(s).toContain("objectColors:");
  });
  it("respects reduced motion without flashing extra RAF chains",()=>{
    const s=canvas();
    expect(s).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(s).toContain("sampleExploreDotEmphasis(");
  });
  it("can cancel or supersede stale cue requests on drag/unmount",()=>{
    const s=canvas();
    expect(s).toContain("dotEmphasisRef.current");
    expect(s).toContain("dragRef.current");
    expect(s).toContain("return () => {");
  });
  it("retains explicit-approval move and single-step Undo",()=>{
    const s=student();
    expect(s).toContain("approvedVisualMoveCommand={approvedVisualMoveCommand}");
    expect(s).toContain("undoApprovedMoveCommand={undoApprovedMoveCommand}");
    expect(s).toContain("applyApprovedVisualMove");
    expect(s).toContain("undoLastApprovedMove");
  });
  it("keeps topic-keyed session isolation, Sun/Earth and frozen modes",()=>{
    const s=student();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain('activeLesson.id === "circuit-components"');
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
    expect(read("app/infographic/page.tsx")).toContain("Infographic");
    expect(read("app/studio/page.tsx")).toContain("Studio");
  });
});
