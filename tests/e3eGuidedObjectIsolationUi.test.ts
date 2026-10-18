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

describe("E3-E RED — reversible true-DOT object Solo View",()=>{
  it("keeps the accepted one and only real canvas in Explore",()=>{
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(student()).toContain("viewport={viewport}");
  });
  it("imports separate pure isolation and preserves E3-A/B/C/D helpers",()=>{
    const s=student();
    expect(s).toContain('from "@/lib/exploreObjectIsolation"');
    for(const key of [
      "createExploreObjectIsolationCue","createExploreGuidedInspectionIntent",
      "createExploreDotEmphasisCue","createExploreDotMotionCue",
      "createExploreParticleDrillDownCue",
    ])expect(s).toContain(key);
  });
  it("offers Solo View only on the authored guided component step",()=>{
    const g=guide();
    expect(g).toContain("teachingStep.objectId");
    expect(g).toContain('aria-label="Isolate guided DOT component"');
    expect(g).toContain("Isolate this component");
  });
  it("uses a native accessible reversible toggle",()=>{
    const g=guide();
    expect(g).toContain('type="button" aria-label="Isolate guided DOT component"');
    expect(g).toContain('aria-pressed={dotIsolationCommand !== null}');
    expect(g).toContain("Exit solo view");
    expect(g).toContain("focus-visible:");
  });
  it("does not enable Solo View before the accepted live scene is ready",()=>{
    expect(guide()).toContain("disabled={!liveSceneReady}");
  });
  it("keeps accepted Inspect, Highlight, Movement, Dot and Focus controls",()=>{
    const g=guide();
    for(const label of [
      'aria-label="Inspect guided component"',
      'aria-label="Highlight guided DOT component"',
      'aria-label="Show guided DOT movement"',
      'aria-label="Inspect individual DOT particles"',
      'aria-label="Focus this step"',
    ])expect(g).toContain(label);
  });
  it("validates authored lesson and current real live objects before enabling",()=>{
    const h=handler("toggleGuidedObjectIsolation");
    for(const part of [
      "createExploreObjectIsolationCue(","teachingSequence","circuitViewpoints",
      "activeLesson","currentObjects","liveSceneReady",
    ])expect(h).toContain(part);
  });
  it("uses revision-numbered optional command, not an editor mutation",()=>{
    const s=student(),h=handler("toggleGuidedObjectIsolation");
    expect(h).toContain("revision");
    expect(h).toContain("setDotIsolationCommand(");
    expect(s).toContain("dotIsolationCommand={dotIsolationCommand}");
  });
  it("exits on explicit second click and restores normal view",()=>{
    const h=handler("toggleGuidedObjectIsolation");
    expect(h).toContain("setDotIsolationCommand(null)");
    expect(h).toContain("setTeachingFeedback(");
  });
  it("cancels Solo View on guided Back, Next, Restart and Focus",()=>{
    const h=handler("enterTeachingStep");
    expect(h).toContain("cancelGuidedObjectIsolation()");
    expect(h).not.toContain("toggleGuidedObjectIsolation(");
  });
  it("never auto-starts Solo View on guide step entry",()=>{
    const h=handler("enterTeachingStep");
    expect(h).not.toContain("setDotIsolationCommand({");
  });
  it("cancels E3-B/C/D when entering solo mode",()=>{
    const h=handler("toggleGuidedObjectIsolation");
    for(const part of [
      "setDotEmphasisCommand(null)","setDotMotionCommand(null)",
      "cancelGuidedParticleDrillDown()",
    ])expect(h).toContain(part);
  });
  it("cancels solo mode when Highlight, Movement or Dot Inspect starts",()=>{
    const s=student();
    for(const name of [
      "playGuidedDotEmphasis","playGuidedDotMotion",
      "toggleGuidedParticleDrillDown",
    ])expect(handler(name)).toContain("cancelGuidedObjectIsolation()");
    expect(s).toContain("cancelGuidedObjectIsolation");
  });
  it("keeps solo mode read-only: no selection, camera, drag, scene or undo command",()=>{
    const h=handler("toggleGuidedObjectIsolation");
    for(const forbidden of [
      "selectObject(","setSceneCommand(","setSelectedObjectId(",
      "setApprovedVisualMoveCommand(","setUndoApprovedMoveCommand(",
      "setViewport(","navigateToViewpoint(","requestAnimationFrame(",
      "setTimeout(","setObjects(",
    ])expect(h).not.toContain(forbidden);
  });
  it("states other illustrated dots are faded, not physically disconnected",()=>{
    const s=student();
    expect(s).toContain("faded");
    expect(s).toContain("not deleted");
    expect(s).toContain("not electrically disconnected");
  });
  it("provides optional null-by-default canvas command for frozen Studio callers",()=>{
    const c=canvas();
    expect(c).toContain("dotIsolationCommand");
    expect(c).toContain("dotIsolationCommand = null");
  });
  it("revalidates incoming cue on the actual mounted authored scene",()=>{
    const c=canvas();
    expect(c).toContain("dotIsolationCommand.cue");
    expect(c).toContain("initialExploreLessonRef.current");
    expect(c).toContain("createExploreObjectIsolationCue(");
    expect(c).toContain("previewRef.current");
  });
  it("uses current live DOT groups on each draw; never assigns clones into editor",()=>{
    const c=canvas();
    expect(c).toContain("buildExploreObjectIsolationGroups(");
    expect(c).toContain("preview.groups");
    expect(c).toContain("renderGroups");
    expect(c).not.toContain("previewRef.current.groups = renderGroups");
  });
  it("keeps precisely one RAF loop and one existing DOT renderer call",()=>{
    const c=canvas();
    expect((c.match(/createAnimationLoop\(/g)||[])).toHaveLength(1);
    expect((c.match(/renderMultiObjectScene\(/g)||[])).toHaveLength(1);
    expect((student().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("keeps selected-object and E3-D particle inspection ring separate",()=>{
    const c=canvas();
    expect(c).toContain("renderSelectionOutline(");
    expect(c).toContain("inspectedParticleRef.current");
    expect(c).toContain("pickExploreLiveParticle(");
  });
  it("clears Solo View on real editing, resize and canvas unmount",()=>{
    const c=canvas();
    expect(c).toContain("dotIsolationRef.current = null");
    expect(c).toContain("pauseForEditing");
    expect(c).toContain("const resize = ");
    expect(c).toContain("return () => {");
    expect(c).toContain("onDotIsolationCancel");
  });
  it("preserves accepted B3/B4, E2 camera, topic isolation and frozen modes",()=>{
    const s=student(),c=canvas();
    for(const part of [
      "applyApprovedVisualMove","undoLastApprovedMove",
      "createExploreCameraTransition(",
      "<StudentExploreSession key={activeLesson.id}",
      'activeLesson.id === "circuit-components"',
      'activeLesson.id === "sun-earth-motion"',
    ])expect(s).toContain(part);
    expect(c).toContain("approvedVisualMoveCommand");
    expect(c).toContain("undoApprovedMoveCommand");
    expect(read("app/infographic/page.tsx")).toContain("Infographic");
    expect(read("app/studio/page.tsx")).toContain("Studio");
  });
});
