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

describe("E3-F RED — opt-in guided DOT construction reveal, safety wiring",()=>{
  it("keeps precisely one real DOT Explore canvas",()=>{
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(student()).toContain("viewport={viewport}");
  });
  it("imports separate construction helper and retains accepted E3-A/B/C/D/E",()=>{
    const s=student();
    expect(s).toContain('from "@/lib/exploreDotConstructionReveal"');
    for(const needed of [
      "createExploreDotConstructionCue","createExploreGuidedInspectionIntent",
      "createExploreDotEmphasisCue","createExploreDotMotionCue",
      "createExploreParticleDrillDownCue","createExploreObjectIsolationCue",
    ])expect(s).toContain(needed);
  });
  it("offers Reveal DOT structure only for authored object-specific steps",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain('aria-label="Reveal guided DOT structure"');
    expect(g).toContain("Reveal DOT structure");
  });
  it("uses an accessible native keyboard button with a focus ring",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Reveal guided DOT structure"');
    expect(g).toContain("focus-visible:");
    expect(g).toContain("onClick=");
  });
  it("disables the construction action until a real live scene is ready",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("retains E3-A, E3-B, E3-C, E3-D, E3-E and E2 Focus controls",()=>{
    const g=guide();
    for(const label of [
      'aria-label="Inspect guided component"',
      'aria-label="Highlight guided DOT component"',
      'aria-label="Show guided DOT movement"',
      'aria-label="Inspect individual DOT particles"',
      'aria-label="Isolate guided DOT component"',
      'aria-label="Focus this step"',
    ])expect(g).toContain(label);
  });
  it("validates the authored lesson and current real objects on explicit click",()=>{
    const h=handler("playGuidedDotConstruction");
    for(const field of [
      "createExploreDotConstructionCue(","teachingSequence",
      "activeLesson","circuitViewpoints","currentObjects","liveSceneReady",
    ])expect(h).toContain(field);
  });
  it("uses a revision-numbered nullable cue and never a persistent editor command",()=>{
    const h=handler("playGuidedDotConstruction");
    expect(h).toContain("setDotConstructionCommand(");
    expect(h).toContain("revision");
    expect(student()).toContain("dotConstructionCommand={dotConstructionCommand}");
  });
  it("shows honest teaching feedback, not electricity or physical construction",()=>{
    const s=student(),h=handler("playGuidedDotConstruction");
    expect(h).toContain("setTeachingFeedback(");
    expect(s).toContain("DOT illustration");
    expect(s).toContain("not");
  });
  it("does not trigger scene mutations, selections, drag or camera actions",()=>{
    const h=handler("playGuidedDotConstruction");
    for(const forbidden of [
      "setSceneCommand(","setSelectedObjectId(","selectObject(",
      "setApprovedVisualMoveCommand(","setUndoApprovedMoveCommand(",
      "setViewport(","navigateToViewpoint(","requestAnimationFrame(",
      "setTimeout(","setObjects(",
    ])expect(h).not.toContain(forbidden);
  });
  it("cancels E3-B color, E3-C motion, E3-D picking and E3-E Solo View on start",()=>{
    const h=handler("playGuidedDotConstruction");
    for(const part of [
      "setDotEmphasisCommand(null)","setDotMotionCommand(null)",
      "cancelGuidedParticleDrillDown()","cancelGuidedObjectIsolation()",
    ])expect(h).toContain(part);
  });
  it("checks reduced motion before scheduling a new demonstration",()=>{
    const h=handler("playGuidedDotConstruction");
    expect(h).toContain("window.matchMedia");
    expect(h).toContain("prefers-reduced-motion: reduce");
    expect(h).toContain("setTeachingFeedback(");
  });
  it("clears construction cue on Back, Next, Restart and Focus",()=>{
    const h=handler("enterTeachingStep");
    expect(h).toContain("cancelGuidedDotConstruction()");
    expect(h).not.toContain("playGuidedDotConstruction(");
  });
  it("never autostarts a new Reveal cue during guide navigation",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("setDotConstructionCommand({");
  });
  it("exits Reveal mode if Highlight is requested",()=>{
    expect(handler("playGuidedDotEmphasis"))
      .toContain("cancelGuidedDotConstruction()");
  });
  it("exits Reveal mode when DOT movement is requested",()=>{
    expect(handler("playGuidedDotMotion"))
      .toContain("cancelGuidedDotConstruction()");
  });
  it("exits Reveal mode when individual particle inspection is enabled",()=>{
    expect(handler("toggleGuidedParticleDrillDown"))
      .toContain("cancelGuidedDotConstruction()");
  });
  it("exits Reveal mode when Solo View is enabled",()=>{
    expect(handler("toggleGuidedObjectIsolation"))
      .toContain("cancelGuidedDotConstruction()");
  });
  it("keeps an optional nullable canvas command for existing Studio callers",()=>{
    const c=canvas();
    expect(c).toContain("dotConstructionCommand");
    expect(c).toContain("dotConstructionCommand = null");
  });
  it("revalidates the authored cue against mounted canvas-owned live lesson",()=>{
    const c=canvas();
    expect(c).toContain("dotConstructionCommand.cue");
    expect(c).toContain("initialExploreLessonRef.current");
    expect(c).toContain("createExploreDotConstructionCue(");
    expect(c).toContain("previewRef.current");
  });
  it("renders from current live DOT particles with detached view-only clones",()=>{
    const c=canvas();
    expect(c).toContain("sampleExploreDotConstruction(");
    expect(c).toContain("preview.groups");
    expect(c).toContain("renderGroups");
    expect(c).not.toContain("previewRef.current.groups = renderGroups");
  });
  it("preserves single animation loop, single renderer and genuine object selection ring",()=>{
    const c=canvas();
    expect((c.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((c.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    expect(c).toContain("renderSelectionOutline(");
  });
  it("cancels read-only cue on edit, drag, resize and unmount",()=>{
    const c=canvas();
    expect(c).toContain("dotConstructionRef.current = null");
    expect(c).toContain("pauseForEditing");
    expect(c).toContain("const resize = ");
    expect(c).toContain("return () => {");
  });
  it("reads prefers-reduced-motion inside the existing canvas frame",()=>{
    const c=canvas();
    expect(c).toContain("sampleExploreDotConstruction(");
    expect(c).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
  });
  it("preserves E3-D real-dot picker and E3-E Solo View renderer adapter",()=>{
    const c=canvas();
    expect(c).toContain("pickExploreLiveParticle(");
    expect(c).toContain("buildExploreObjectIsolationGroups(");
    expect(c).toContain("inspectedParticleRef.current");
  });
  it("preserves E2 camera, B3 Apply/B4 Undo, keyed topics and frozen modes",()=>{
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
