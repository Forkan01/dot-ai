import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read=(file:string)=>readFileSync(resolve(process.cwd(),file),"utf8");
const student=()=>read("components/StudentExplore.tsx");
const canvas=()=>read("components/SolarSystemCanvas.tsx");
const guide=()=>student().split('aria-label="Guided lesson"')[1]??"";
const handler=(name:string)=>(
  student().split("const "+name+" = ")[1]??""
).split("\n  };")[0]??"";

describe("E3-D RED — live dot inspection guide and single-canvas safety",()=>{
  it("retains one existing real DOT canvas and camera wiring",()=>{
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(student()).toContain("viewport={viewport}");
  });
  it("adds separate pure drill-down functions without changing E3-C or E3-B",()=>{
    const s=student();
    expect(s).toContain("createExploreParticleDrillDownCue");
    expect(s).toContain('from "@/lib/exploreParticleDrillDown"');
    expect(s).toContain("createExploreDotMotionCue");
    expect(s).toContain("createExploreDotEmphasisCue");
  });
  it("offers Inspect individual dots only at guided object-specific steps",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain('aria-label="Inspect individual DOT particles"');
    expect(g).toContain("Inspect individual dots");
  });
  it("uses a native keyboard-operable button with a focus ring",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Inspect individual DOT particles"');
    expect(g).toContain("focus-visible:");
    expect(g).toContain("onClick=");
  });
  it("disables the dot-inspection control before real scene hydration",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("preserves existing Inspect, Highlight, Movement and Focus controls",()=>{
    const g=guide();
    for(const label of [
      'aria-label="Inspect guided component"',
      'aria-label="Highlight guided DOT component"',
      'aria-label="Show guided DOT movement"',
      'aria-label="Focus this step"',
    ])expect(g).toContain(label);
  });
  it("creates a trusted drill-down cue using currently loaded real scene and step",()=>{
    const h=handler("toggleGuidedParticleDrillDown");
    for(const needed of [
      "createExploreParticleDrillDownCue(","teachingSequence",
      "activeLesson","circuitViewpoints","currentObjects","liveSceneReady",
    ])expect(h).toContain(needed);
  });
  it("uses a revision-numbered opt-in command rather than a persistent scene edit",()=>{
    const h=handler("toggleGuidedParticleDrillDown");
    expect(h).toContain("revision");
    expect(h).toContain("setDotInspectionCommand(");
    expect(student()).toContain("dotInspectionCommand={dotInspectionCommand}");
  });
  it("cancels the mode on a second click or explicit student exit",()=>{
    const h=handler("toggleGuidedParticleDrillDown");
    expect(h).toContain("setDotInspectionCommand(null)");
    expect(h).toContain("setParticleSnapshot(null)");
  });
  it("cancels drill-down on Back, Next, Restart and Focus",()=>{
    const h=handler("enterTeachingStep");
    expect(h).toContain("cancelGuidedParticleDrillDown()");
    expect(h).not.toContain("toggleGuidedParticleDrillDown(");
  });
  it("never automatically inspects an individual dot while navigating steps",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("setDotInspectionCommand({");
  });
  it("keeps E3-B and E3-C decorative demos mutually exclusive with dot inspection",()=>{
    const d=handler("toggleGuidedParticleDrillDown");
    expect(d).toContain("setDotEmphasisCommand(null)");
    expect(d).toContain("setDotMotionCommand(null)");
    expect(handler("playGuidedDotEmphasis")).toContain("cancelGuidedParticleDrillDown()");
    expect(handler("playGuidedDotMotion")).toContain("cancelGuidedParticleDrillDown()");
  });
  it("shows only detached read-only particle information with accessible feedback",()=>{
    const g=guide();
    expect(g).toContain("particleSnapshot");
    expect(g).toContain('aria-label="DOT particle inspection result"');
    expect(g).toContain('aria-live="polite"');
    expect(g).toContain("dotId");
    expect(g).toContain("targetX");
    expect(g).toContain("groupDotCount");
  });
  it("communicates that a particle ID represents illustration data, not physics",()=>{
    const s=student();
    expect(s).toContain("DOT illustration");
    expect(s).toContain("setTeachingFeedback(");
  });
  it("avoids scene edits, object selection, camera movement or synthetic dots",()=>{
    const h=handler("toggleGuidedParticleDrillDown");
    for(const forbidden of [
      "setSceneCommand(", "selectObject(", "setSelectedObjectId(",
      "setViewport(", "navigateToViewpoint(", "setObjects(",
      "setApprovedVisualMoveCommand(", "setUndoApprovedMoveCommand(",
      "requestAnimationFrame(","setTimeout(",
    ])expect(h).not.toContain(forbidden);
  });
  it("passes only optional command and read-only selection callback to canvas",()=>{
    const s=student(),c=canvas();
    expect(s).toContain("onParticleInspectionChange={setParticleSnapshot}");
    expect(c).toContain("dotInspectionCommand = null");
    expect(c).toContain("onParticleInspectionChange");
  });
  it("revalidates the current authored guide and canvas-owned live DOT group",()=>{
    const c=canvas();
    for(const part of [
      "dotInspectionCommand.cue",
      "initialExploreLessonRef.current",
      "previewRef.current",
      "createExploreParticleDrillDownCue(",
    ])expect(c).toContain(part);
  });
  it("uses accepted camera inverse projection rather than screen-space guessing",()=>{
    const c=canvas();
    expect(c).toContain("clientPointToStudentScene(");
    expect(c).toContain("cameraRef.current");
    expect(c).toContain("pickExploreLiveParticle(");
  });
  it("intercepts only active inspection-mode primary pointer down",()=>{
    const c=canvas();
    expect(c).toContain("const handlePointerDown = ");
    expect(c).toContain("dotInspectionRef.current");
    expect(c).toContain("!event.isPrimary");
    expect(c).toContain("navigationMode === \"pan\"");
    expect(c).toContain("beginPreviewDrag(");
  });
  it("does not turn dot inspection into an object selection or drag",()=>{
    const c=canvas();
    expect(c).toContain("onParticleInspectionChange?.(");
    expect(c).toContain("publishSelection(");
    expect(c).toContain("beginPreviewDrag(");
    expect(c).not.toContain("setPreviewObjectProperties(preview, dotInspectionCommand");
  });
  it("renders one static marker on the real current live dot",()=>{
    const c=canvas();
    expect(c).toContain("inspectedParticleRef.current");
    expect(c).toContain("context.strokeStyle");
    expect(c).toContain("context.beginPath()");
    expect(c).toContain("renderSelectionOutline(");
  });
  it("keeps the one original animation loop and renderer",()=>{
    const c=canvas();
    expect((c.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((c.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("cancels dot inspection safely on resize, editing and unmount",()=>{
    const c=canvas();
    expect(c).toContain("dotInspectionRef.current = null");
    expect(c).toContain("inspectedParticleRef.current = null");
    expect(c).toContain("pauseForEditing");
    expect(c).toContain("const resize = ");
    expect(c).toContain("return () => {");
  });
  it("preserves object-level inspector and B3 Apply/B4 Undo paths",()=>{
    const s=student(),c=canvas();
    expect(s).toContain('aria-label="Object inspector"');
    expect(s).toContain("applyApprovedVisualMove");
    expect(s).toContain("undoLastApprovedMove");
    expect(c).toContain("approvedVisualMoveCommand");
    expect(c).toContain("undoApprovedMoveCommand");
  });
  it("retains keyed topic reset and frozen Infographic / Studio routes",()=>{
    const s=student();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain('activeLesson.id === "circuit-components"');
    expect(s).toContain('activeLesson.id === "sun-earth-motion"');
    expect(read("app/infographic/page.tsx")).toContain("Infographic");
    expect(read("app/studio/page.tsx")).toContain("Studio");
  });
});
