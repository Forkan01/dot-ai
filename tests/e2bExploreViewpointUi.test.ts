import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";

const source = () =>
  readFileSync(resolve(process.cwd(), "components/StudentExplore.tsx"), "utf8");
const olderTest = () =>
  readFileSync(resolve(process.cwd(), "tests/e2aExploreViewpointFixtures.test.ts"), "utf8");
const canvasSource = () =>
  readFileSync(resolve(process.cwd(), "components/SolarSystemCanvas.tsx"), "utf8");
const markup = () => renderToStaticMarkup(createElement(ExplorePage));

describe("E2-B RED — authored circuit viewpoint controls on one DOT canvas", () => {
  it("imports the validated E2-A authored circuit view fixture", () => {
    expect(source()).toContain("getCircuitExploreViewpoints");
  });
  it("uses E2-A's exact camera-only preview function", () => {
    expect(source()).toContain("createExploreViewpointPreview(");
  });
  it("has an accessible group for authored circuit viewpoints", () => {
    expect(source()).toContain('aria-label="Authored circuit viewpoints"');
  });
  it("provides one control per E2-A authored view, not hardcoded geometry", () => {
    expect(source()).toContain("circuitViewpoints.views.map(");
    expect(source()).toContain("viewpoint.title");
    expect(source()).toContain("viewpoint.id");
  });
  it("renders keyboard-native buttons for camera choices", () => {
    expect(source()).toMatch(/circuitViewpoints\.views\.map\([\s\S]*?<button[^>]*type="button"/);
    expect(source()).toContain("navigateToViewpoint(viewpoint.id)");
  });
  it("does not let students trigger a viewport before canvas hydration", () => {
    expect(source()).toContain("disabled={!liveSceneReady}");
    expect(source()).toContain("if (!liveSceneReady || !circuitViewpoints) return;");
  });
  it("restricts authored choices to circuit-components and leaves Sun/Earth unchanged", () => {
    expect(source()).toContain('activeLesson.id === "circuit-components"');
    expect(source()).toMatch(/activeLesson\.id === "circuit-components"\s*\?\s*getCircuitExploreViewpoints\(\)/);
  });
  it("leaves Sun/Earth SSR scene without circuit-only viewpoint buttons", () => {
    const html = markup();
    expect(html).not.toContain('aria-label="Authored circuit viewpoints"');
    expect(html).toContain('aria-label="Move Earth"');
  });
  it("renders no second scene canvas or image in the current Explore SSR page", () => {
    const html = markup();
    expect((html.match(/<canvas\b/g) ?? [])).toHaveLength(1);
    expect(html).not.toContain("<img");
    expect((source().match(/<SolarSystemCanvas\b/g) ?? [])).toHaveLength(1);
  });
  it("plans the viewpoint against authored active lesson and actual live objects", () => {
    const s = source();
    expect(s).toContain("createExploreViewpointPreview(");
    expect(s).toContain("circuitViewpoints, activeLesson, currentObjects, viewpointId");
  });
  it("uses intrinsic window dimensions only on user activation", () => {
    const s = source();
    expect(s).toContain("window.innerWidth");
    expect(s).toContain("window.innerHeight");
    expect(s).toContain("const navigateToViewpoint = (viewpointId: string) => {");
  });
  it("applies the camera preview through existing viewport state, not the editor", () => {
    expect(source()).toContain("setViewport(result.camera)");
    expect(source()).toContain("viewport={viewport}");
  });
  it("gives an accessible, non-simulation status for requested camera moves", () => {
    const s = source();
    expect(s).toContain('aria-label="Viewpoint navigation feedback"');
    expect(s).toContain('role="status"');
    expect(s).toContain('aria-live="polite"');
    expect(s).toContain("Camera-only");
  });
  it("catches invalid or stale click requests without changing the scene", () => {
    const s = source();
    const handler = s.split("const navigateToViewpoint = (viewpointId: string) => {")[1]?.split("\n  };")[0];
    expect(handler).toBeTruthy();
    expect(handler).toContain("try {");
    expect(handler).toContain("catch");
    expect(handler).toContain("setViewpointFeedback(");
  });
  it("uses the accepted canvas camera prop and keeps pointer interactions", () => {
    const s = source(), canvas = canvasSource();
    expect(s).toContain("viewport={viewport}");
    expect(s).toContain("onPanRequest=");
    expect(canvas).toContain("cameraRef.current = viewport");
    expect(canvas).toContain("context.scale(camera.zoom, camera.zoom)");
  });
  it("preserves approval, one-step Undo, and relationship inspector", () => {
    const s = source();
    for (const token of [
      "<StudentVisualFollowUpProposal", "<StudentVisualMoveApproval",
      "<StudentApprovedMoveUndo", "approvedVisualMoveCommand={approvedVisualMoveCommand}",
      "undoApprovedMoveCommand={undoApprovedMoveCommand}",
      'aria-label="Explore scene relationships"',
    ]) expect(s).toContain(token);
  });
  it("retains topic-keyed session remount that invalidates stale camera state", () => {
    const s = source();
    expect(s).toContain("<StudentExploreSession key={activeLesson.id}");
    expect(s).toContain('href="/explore?topic=sun-earth-motion"');
    expect(s).toContain('href="/explore?topic=circuit-components"');
  });
  it("supersedes the old E2-A no-UI assertion only during GREEN", () => {
    // E2-A legitimately tested no UI; E2-B must replace that *single*
    // now-obsolete assertion rather than evading its source check.
    expect(olderTest()).not.toContain(
      'expect(source).not.toContain("createExploreViewpointPreview(")'
    );
  });
  it("preserves frozen Infographic and Studio server-rendered entry points", () => {
    expect(renderToStaticMarkup(createElement(InfographicPage)))
      .toContain('aria-label="DOT student infographic page"');
    expect(renderToStaticMarkup(createElement(StudioPage)))
      .toContain("Shape Morph Demo");
  });
});
