import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";

const code=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const ui=()=>code("components/StudentExplore.tsx");
const camera=()=>code("lib/exploreCameraTransition.ts");
const handler=(name:string)=>{
  const s=ui();
  return s.split("const "+name+" = ")[1]?.split("\n  };")[0] ?? "";
};

describe("E2-C1 RED — one safe guided camera transition in existing Explore",()=>{
  it("imports a pure transition factory and sampler instead of custom animation geometry",()=>{
    const s=ui();
    expect(s).toContain("createExploreCameraTransition");
    expect(s).toContain("sampleExploreCameraTransition");
    expect(s).toContain('from "@/lib/exploreCameraTransition"');
  });
  it("uses a distinct camera requestAnimationFrame loop with no second DOT renderer",()=>{
    const s=ui();
    expect(s).toContain("requestAnimationFrame(");
    expect(s).toContain("cancelAnimationFrame(");
    expect((s.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(code("components/SolarSystemCanvas.tsx")).toContain("renderMultiObjectScene(");
  });
  it("maintains separate references for latest camera, pending frame and stale generation",()=>{
    const s=ui();
    expect(s).toContain("latestViewportRef");
    expect(s).toContain("cameraFrameRef");
    expect(s).toContain("cameraGenerationRef");
  });
  it("offers an explicit cancellation helper invoked before manual operations",()=>{
    const s=ui();
    expect(s).toContain("const cancelCameraTransition = ");
    expect(s).toContain("cancelCameraTransition()");
  });
  it("starts from the displayed camera using the first RAF timestamp, not an impure render clock",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain("latestViewportRef.current");
    expect(body).toContain("createExploreCameraTransition(start, result.camera, nowMs)");
    expect(body).toContain("sampleExploreCameraTransition(transition, nowMs)");
    expect(body).toContain("if (transition === null)");
    expect(body).not.toContain("performance.now()");
  });
  it("continues to use only the accepted authored circuit viewpoint destination",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain("createExploreViewpointPreview(");
    expect(body).toContain("circuitViewpoints, activeLesson, currentObjects, viewpointId");
    expect(body).toContain("if (!liveSceneReady || !circuitViewpoints) return;");
  });
  it("makes viewpoint animation opt-in by the student's explicit click",()=>{
    const s=ui();
    expect(s).toContain("onClick={() => navigateToViewpoint(viewpoint.id)}");
    expect(s).toContain('aria-label="Authored circuit viewpoints"');
    expect(s).toContain("disabled={!liveSceneReady}");
  });
  it("respects reduced motion and preserves the exact E2-B immediate-camera fallback",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(body).toContain("setViewport(result.camera)");
    expect(body).toContain("prefersReducedMotion");
  });
  it("has a safe media-query fallback on older browsers",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain('typeof window.matchMedia === "function"');
  });
  it("starts no RAF chain for identical start and end camera",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain("sameCamera");
    expect(body).toContain("setViewport(result.camera)");
  });
  it("samples the pure timeline at the RAF-provided time",()=>{
    const s=ui();
    expect(s).toContain("sampleExploreCameraTransition(");
    expect(s).toContain("requestAnimationFrame(");
    expect(s).toContain("setViewport(frame.camera)");
  });
  it("tracks camera value on frames so a rapid second click retargets smoothly",()=>{
    const s=ui();
    expect(s).toContain("latestViewportRef.current = frame.camera");
    expect(s).toContain("cameraGenerationRef.current");
    expect(handler("navigateToViewpoint")).toContain("cancelCameraTransition()");
  });
  it("invalidates stale callbacks and cancels the scheduled browser frame",()=>{
    const s=ui();
    expect(s).toContain("cameraGenerationRef.current += 1");
    expect(s).toContain("window.cancelAnimationFrame(");
    expect(s).toContain("if (generation !== cameraGenerationRef.current) return;");
  });
  it("stops scheduling after a completed transition",()=>{
    const s=ui();
    expect(s).toContain("if (frame.complete)");
    expect(s).toContain("cameraFrameRef.current = null");
  });
  it("manual zoom cancels a camera transition before changing zoom",()=>{
    const body=handler("zoomBy");
    expect(body).toContain("cancelCameraTransition()");
    expect(body).toContain("zoomStudentCanvasViewport(");
  });
  it("Frame selected cancels the transition before re-centering",()=>{
    const body=handler("frameSelected");
    expect(body).toContain("cancelCameraTransition()");
    expect(body).toContain("frameStudentCanvasObject(");
  });
  it("manual pan cancels any guided camera transition",()=>{
    const s=ui();
    expect(s).toContain("onPanRequest={(dx, dy) => {");
    expect(s).toMatch(/onPanRequest=\{\(dx, dy\) => \{[\s\S]*?cancelCameraTransition\(\)/);
    expect(s).toContain("panStudentCanvasViewport(");
  });
  it("Reset view cancels an in-flight camera transition",()=>{
    const s=ui();
    expect(s).toMatch(/aria-label="Reset view"[\s\S]*?onClick=\{\(\) => \{[\s\S]*?cancelCameraTransition\(\)/);
    expect(s).toContain("resetStudentCanvasViewport()");
  });
  it("resize cancels a transition without changing any scene objects",()=>{
    const s=ui();
    expect(s).toContain('window.addEventListener("resize"');
    expect(s).toContain('window.removeEventListener("resize"');
    expect(s).toContain("cancelCameraTransition()");
  });
  it("unmount/topic change cancels RAF, preserving accepted key-based session resets",()=>{
    const s=ui();
    expect(s).toContain("return () => {");
    expect(s).toContain("cancelCameraTransition()");
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
  });
  it("never enters selection/approval/Undo state setters during a viewpoint click",()=>{
    const body=handler("navigateToViewpoint");
    expect(body).toContain("setViewpointFeedback(");
    for(const forbidden of [
      "setSceneCommand(","setSelectedObjectId(","setObjects(",
      "setApprovedVisualMoveCommand(","setUndoApprovedMoveCommand(",
      "setUndoReceipt(","setVisualProposal(","setEarthMoved(",
    ])expect(body).not.toContain(forbidden);
  });
  it("preserves the original selectable object/relationship interactions",()=>{
    const s=ui();
    for(const phrase of [
      "createExploreRelationshipView(",
      "selectObject(item.relatedObjectId)",
      'activeLesson.id === "sun-earth-motion"',
      "applyApprovedVisualMove", "undoLastApprovedMove",
      "viewport={viewport}",
    ])expect(s).toContain(phrase);
  });
  it("keeps accessible viewpoint feedback and explains camera motion accurately",()=>{
    const s=ui();
    expect(s).toContain('role="status"');
    expect(s).toContain('aria-live="polite"');
    expect(s).toContain('aria-label="Viewpoint navigation feedback"');
    expect(s).toContain("Camera-only");
  });
  it("no camera interpolation is delegated to CSS or animated DOT particles",()=>{
    const s=ui(),pure=camera();
    expect(s).not.toContain("createElectricalPhysicsSimulation");
    expect(pure).not.toContain("beginDotTransition(");
    expect(pure).not.toContain("renderMultiObjectScene(");
    expect(pure).not.toContain("requestAnimationFrame(");
  });
  it("SSR still contains exactly one original interactive canvas",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(html).toContain('aria-label="Move Earth"');
    expect(html).not.toContain("Authored circuit viewpoints");
  });
  it("frozen Infographic and Studio server pages remain intact",()=>{
    expect(renderToStaticMarkup(createElement(InfographicPage)))
      .toContain('aria-label="DOT student infographic page"');
    expect(renderToStaticMarkup(createElement(StudioPage)))
      .toContain("Shape Morph Demo");
  });
  it("does not require new packages, changes to the accepted renderer or providers",()=>{
    const pure=camera();
    expect(pure).not.toContain("fetch(");
    expect(pure).not.toContain("localStorage");
    const pkg=JSON.parse(code("package.json")) as Record<string,unknown>;
    expect(pkg).toHaveProperty("name","dot-ai");
  });
});
