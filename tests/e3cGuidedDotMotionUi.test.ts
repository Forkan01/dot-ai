import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const student=()=>read("components/StudentExplore.tsx");
const canvas=()=>read("components/SolarSystemCanvas.tsx");
const guide=()=>student().split('aria-label="Guided lesson"')[1]??"";
const handler=(name:string)=>(
  student().split("const "+name+" = ")[1]??""
).split("\n  };")[0]??"";

describe("E3-C RED — one-canvas guided DOT particle movement integration",()=>{
  it("keeps one real DOT canvas and E2 camera controlled from student",()=>{
    const s=student();
    expect((s.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(s).toContain("viewport={viewport}");
  });
  it("adds a separate pure movement helper without changing accepted E3-B pulse",()=>{
    const s=student();
    expect(s).toContain("createExploreDotMotionCue");
    expect(s).toContain('from "@/lib/exploreDotMotion"');
    expect(s).toContain("createExploreDotEmphasisCue");
    expect(s).toContain("createExploreGuidedInspectionIntent");
  });
  it("offers Show DOT movement only on authored object-specific guide steps",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain('aria-label="Show guided DOT movement"');
    expect(g).toContain("Show DOT movement");
  });
  it("uses a genuine native keyboard-friendly button",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Show guided DOT movement"');
    expect(g).toContain("focus-visible:");
    expect(g).toContain("onClick=");
  });
  it("disables movement action until real canvas is ready",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("keeps Inspect, Highlight and Focus as separate student actions",()=>{
    const g=guide();
    for(const label of [
      'aria-label="Inspect guided component"',
      'aria-label="Highlight guided DOT component"',
      'aria-label="Focus this step"',
    ]) expect(g).toContain(label);
  });
  it("validates current authored step and real live objects on every explicit click",()=>{
    const h=handler("playGuidedDotMotion");
    for(const field of [
      "createExploreDotMotionCue(","teachingSequence","activeLesson",
      "circuitViewpoints","currentObjects","liveSceneReady",
    ])expect(h).toContain(field);
  });
  it("rejects stale scenes and reports accessible non-physics feedback",()=>{
    const h=handler("playGuidedDotMotion");
    expect(h).toContain("if (!");
    expect(h).toContain("try {");
    expect(h).toContain("catch");
    expect(h).toContain("setTeachingFeedback(");
    expect(h).toContain("motion");
  });
  it("revisions explicit commands without a side-effect inside render",()=>{
    const h=handler("playGuidedDotMotion");
    expect(h).toContain("setDotMotionCommand(");
    expect(h).toContain("revision");
    expect(student()).toContain("dotMotionCommand={dotMotionCommand}");
  });
  it("does not auto-start DOT movement on Back, Next, Restart or Focus",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("playGuidedDotMotion(");
    expect(h).not.toContain("setDotMotionCommand({");
  });
  it("cancels previous decorative motion when guide step changes",()=>{
    const h=handler("enterTeachingStep");
    expect(h).toContain("cancelGuidedDotMotion()");
  });
  it("keeps movement and E3-B color pulse mutually exclusive",()=>{
    const h=handler("playGuidedDotMotion");
    expect(h).toContain("setDotEmphasisCommand(null)");
    const color=handler("playGuidedDotEmphasis");
    expect(color).toContain("setDotMotionCommand(null)");
  });
  it("does not select objects or change actual scene/edit/Undo from movement handler",()=>{
    const h=handler("playGuidedDotMotion");
    for(const forbidden of [
      "selectObject(", "setSelectedObjectId(", "setSceneCommand(",
      "setApprovedVisualMoveCommand(", "setUndoApprovedMoveCommand(",
      "setUndoReceipt(", "setObjects(","setEarthMoved(",
    ]) expect(h).not.toContain(forbidden);
  });
  it("does not schedule a new camera or animation loop from student",()=>{
    const h=handler("playGuidedDotMotion");
    for(const forbidden of [
      "navigateToViewpoint(", "setViewport(", "requestAnimationFrame(",
      "setTimeout(", "setInterval(",
    ]) expect(h).not.toContain(forbidden);
  });
  it("keeps optional canvas command default null for Studio and old consumers",()=>{
    const c=canvas();
    expect(c).toContain("dotMotionCommand");
    expect(c).toContain("dotMotionCommand = null");
  });
  it("revalidates on the canvas using mounted authored lesson and live DOT scene",()=>{
    const c=canvas();
    expect(c).toContain("dotMotionCommand.cue");
    expect(c).toContain("initialExploreLessonRef.current");
    expect(c).toContain("previewRef.current.scene.objects");
    expect(c).toContain("createExploreDotMotionCue(");
  });
  it("samples motion in the original single renderer loop with no second canvas",()=>{
    const c=canvas();
    expect(c).toContain("sampleExploreDotMotion(");
    expect((c.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((c.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
  });
  it("draws detached view-only dot groups without assigning them to live preview",()=>{
    const c=canvas();
    expect(c).toContain("renderGroups");
    expect(c).toContain("sampleExploreDotMotion(");
    expect(c).not.toContain("previewRef.current.groups = renderGroups");
    expect(c).not.toContain("previewRef.current = renderGroups");
  });
  it("cleans up or cancels motion on unmount, manual drag and resize",()=>{
    const c=canvas();
    expect(c).toContain("dotMotionRef.current = null");
    expect(c).toContain("dragRef.current");
    expect(c).toContain("return () => {");
    expect(c).toContain("resize");
  });
  it("checks prefers-reduced-motion inside active canvas frames",()=>{
    const c=canvas();
    expect(c).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(c).toContain("sampleExploreDotMotion(");
  });
  it("preserves accepted E3-A E3-B E2 and B3/B4 APIs",()=>{
    const s=student(),c=canvas();
    for(const key of [
      "inspectTeachingObject(", "playGuidedDotEmphasis(",
      "createExploreCameraTransition(", "applyApprovedVisualMove",
      "undoLastApprovedMove", "onSelectionChange={setSelectedObjectId}",
    ]) expect(s).toContain(key);
    expect(c).toContain("beginDotTransition(");
    expect(c).toContain("renderSelectionOutline(");
  });
  it("keeps Sun/Earth keyed topic reset and frozen modes",()=>{
    const s=student();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain('activeLesson.id === "circuit-components"');
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
    expect(read("app/infographic/page.tsx")).toContain("Infographic");
    expect(read("app/studio/page.tsx")).toContain("Studio");
  });
});
