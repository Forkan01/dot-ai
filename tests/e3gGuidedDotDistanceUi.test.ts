import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const student=()=>read("components/StudentExplore.tsx");
const canvas=()=>read("components/SolarSystemCanvas.tsx");
const guide=()=>student().split('aria-label="Guided lesson"')[1]??"";
const handler=(name:string)=>(
  student().split("const "+name+" = ")[1]??""
).split("\n  };")[0]??"";

describe("E3-G RED — guided two-real-DOT measurement UI and canvas contracts",()=>{
  it("preserves the same single live Explore canvas",()=>{
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(student()).toContain("viewport={viewport}");
  });
  it("adds E3-G separately while retaining E3-A through E3-F",()=>{
    const s=student();
    expect(s).toContain('from "@/lib/exploreDotDistance"');
    for(const value of [
      "createExploreDotDistanceCue","createExploreGuidedInspectionIntent",
      "createExploreDotEmphasisCue","createExploreDotMotionCue",
      "createExploreParticleDrillDownCue","createExploreObjectIsolationCue",
      "createExploreDotConstructionCue",
    ])expect(s).toContain(value);
  });
  it("offers measurement only on authored object-specific teaching steps",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain('aria-label="Measure between two DOT particles"');
    expect(g).toContain("Measure between two dots");
  });
  it("provides native accessible reversible toggle with pressed and focus states",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Measure between two DOT particles"');
    expect(g).toContain('aria-pressed={dotDistanceCommand !== null}');
    expect(g).toContain("Exit dot measurement");
    expect(g).toContain("focus-visible:");
  });
  it("blocks entering measurement before the actual DOT scene is hydrated",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("preserves Inspect, Highlight, Motion, Single-Dot, Solo and Reveal",()=>{
    const g=guide();
    for(const label of [
      'aria-label="Inspect guided component"',
      'aria-label="Highlight guided DOT component"',
      'aria-label="Show guided DOT movement"',
      'aria-label="Inspect individual DOT particles"',
      'aria-label="Isolate guided DOT component"',
      'aria-label="Reveal guided DOT structure"',
      'aria-label="Focus this step"',
    ])expect(g).toContain(label);
  });
  it("derives the mode from trusted authored lesson, objects and active guide",()=>{
    const h=handler("toggleGuidedDotDistance");
    for(const part of [
      "createExploreDotDistanceCue(","teachingSequence","activeLesson",
      "circuitViewpoints","currentObjects","liveSceneReady",
    ])expect(h).toContain(part);
  });
  it("sends a revision-numbered nullable command to existing canvas",()=>{
    const s=student(),h=handler("toggleGuidedDotDistance");
    expect(h).toContain("revision");
    expect(h).toContain("setDotDistanceCommand(");
    expect(s).toContain("dotDistanceCommand={dotDistanceCommand}");
  });
  it("exits on a second click without deleting existing DOT geometry",()=>{
    const h=handler("toggleGuidedDotDistance");
    expect(h).toContain("setDotDistanceCommand(null)");
    expect(h).toContain("setDotDistanceResult(null)");
  });
  it("clears pair measurement on guide Next, Back, Restart and Focus",()=>{
    const h=handler("enterTeachingStep");
    expect(h).toContain("cancelGuidedDotDistance()");
    expect(h).not.toContain("toggleGuidedDotDistance(");
  });
  it("does not automatically select real particles on guide navigation",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("setDotDistanceCommand({");
  });
  it("entering measurement cancels only other decorative E3-B/C/D/E/F modes",()=>{
    const h=handler("toggleGuidedDotDistance");
    for(const part of [
      "setDotEmphasisCommand(null)","setDotMotionCommand(null)",
      "cancelGuidedParticleDrillDown()","cancelGuidedObjectIsolation()",
      "cancelGuidedDotConstruction()",
    ])expect(h).toContain(part);
  });
  it("other E3-B/C/D/E/F actions cancel the measurement mode",()=>{
    for(const h of [
      "playGuidedDotEmphasis","playGuidedDotMotion",
      "toggleGuidedParticleDrillDown","toggleGuidedObjectIsolation",
      "playGuidedDotConstruction",
    ])expect(handler(h)).toContain("cancelGuidedDotDistance()");
  });
  it("measurement does not directly select, edit, approve, undo or move the camera",()=>{
    const h=handler("toggleGuidedDotDistance");
    for(const forbidden of [
      "selectObject(","setSceneCommand(","setSelectedObjectId(",
      "setApprovedVisualMoveCommand(","setUndoApprovedMoveCommand(",
      "setViewport(","navigateToViewpoint(","setObjects(",
      "requestAnimationFrame(","setTimeout(",
    ])expect(h).not.toContain(forbidden);
  });
  it("offers instructions for two clicks and a meaningful accessible result",()=>{
    const s=student(),g=guide();
    expect(g).toContain('aria-label="DOT distance measurement result"');
    expect(g).toContain('aria-live="polite"');
    expect(s).toContain("dotDistanceResult");
    expect(s).toContain("firstDotId");
    expect(s).toContain("secondDotId");
    expect(s).toContain("distancePx");
  });
  it("reports DOT canvas pixels, never real physical units",()=>{
    const s=student();
    expect(s).toContain("DOT canvas pixels");
    expect(s).toContain("not physical");
  });
  it("adds null-default canvas mode, callback and cancellation without breaking Studio",()=>{
    const c=canvas();
    expect(c).toContain("dotDistanceCommand = null");
    expect(c).toContain("onDotDistanceChange");
    expect(c).toContain("onDotDistanceCancel");
    expect(student()).toContain("onDotDistanceChange={setDotDistanceResult}");
  });
  it("revalidates cue against its own mounted real DOT lesson and group",()=>{
    const c=canvas();
    for(const part of [
      "dotDistanceCommand.cue","createExploreDotDistanceCue(",
      "initialExploreLessonRef.current","previewRef.current",
      "getCircuitExploreTeachingSequence()",
    ])expect(c).toContain(part);
  });
  it("uses E3-D picker with camera-inverse-projected primary pointer clicks",()=>{
    const c=canvas();
    expect(c).toContain("const handlePointerDown = ");
    expect(c).toContain("distanceProbeRef.current");
    expect(c).toContain("pickExploreLiveParticle(");
    expect(c).toContain("clientPointToStudentScene(");
    expect(c).toContain("cameraRef.current.zoom");
    expect(c).toContain("!event.isPrimary");
  });
  it("requires two distinct real dot IDs before measuring any separation",()=>{
    const c=canvas();
    expect(c).toContain("firstDotId");
    expect(c).toContain("secondDotId");
    expect(c).toContain("measureExploreLiveDotPair(");
    expect(c).toContain("snapshot.dotId");
  });
  it("keeps ordinary selection and dragging outside opt-in measure mode",()=>{
    const c=canvas();
    expect(c).toContain("beginPreviewDrag(");
    expect(c).toContain("publishSelection(");
    expect(c.indexOf("distanceProbeRef.current")).toBeLessThan(
      c.indexOf("const handlePointerDown = ")+15000
    );
    expect(c).not.toContain("previewRef.current.groups = distanceProbeRef.current");
  });
  it("uses only static live-ID markers and line on the existing Canvas 2D pass",()=>{
    const c=canvas();
    expect(c).toContain("distanceProbeRef.current");
    expect(c).toContain("context.beginPath()");
    expect(c).toContain("context.moveTo(");
    expect(c).toContain("context.lineTo(");
    expect(c).toContain("context.arc(");
    expect(c).toContain("context.stroke()");
  });
  it("preserves the original single rendering loop and renderer call",()=>{
    const c=canvas();
    expect((c.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((c.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("cancels on real editing, resize, Pan, unmount and topic changes",()=>{
    const c=canvas();
    expect(c).toContain("stopDotDistance()");
    expect(c).toContain("const pauseForEditing = ");
    expect(c).toContain("const resize = ");
    expect(c).toContain("distanceProbeRef.current = null");
    expect(c).toContain("return () => {");
    expect(student()).toContain("<StudentExploreSession key={activeLesson.id}");
  });
  it("preserves B3 Apply/B4 Undo, E2 Focus and frozen Infographic/Studio",()=>{
    const s=student(),c=canvas();
    for(const part of [
      "createExploreCameraTransition(","applyApprovedVisualMove",
      "undoLastApprovedMove","<StudentExploreSession key={activeLesson.id}",
      'activeLesson.id === "circuit-components"',
      'activeLesson.id === "sun-earth-motion"',
    ])expect(s).toContain(part);
    expect(c).toContain("approvedVisualMoveCommand");
    expect(c).toContain("undoApprovedMoveCommand");
    expect(read("app/infographic/page.tsx")).toContain("Infographic");
    expect(read("app/studio/page.tsx")).toContain("Studio");
  });
});
