import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentExplore from "@/components/StudentExplore";
import SolarSystemCanvas from "@/components/SolarSystemCanvas";
import StudioPage from "@/app/studio/page";

const exploreSource = readFileSync(resolve(process.cwd(), "components/StudentExplore.tsx"), "utf8");
const canvasSource = readFileSync(resolve(process.cwd(), "components/SolarSystemCanvas.tsx"), "utf8");
const render = (element: ReactElement) => renderToStaticMarkup(element);
const exploreHtml = () => render(createElement(StudentExplore));

describe("T25-A2-B RED — real camera controls and Canvas2D integration", () => {
  it("retains the original live Explore particle canvas and no duplicate layer", () => {
    const html = exploreHtml();
    expect(html.match(/<canvas\b/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
  });

  it("keeps the underlying legacy canvas identity-render default untouched", () => {
    const html = render(createElement(SolarSystemCanvas, {
      earthPosition: { x: 0.72, y: 0.53 },
    }));
    expect(html.match(/<canvas\b/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
  });

  it("introduces optional, compatible camera and interaction mode props", () => {
    expect(canvasSource).toContain("StudentCanvasViewport");
    expect(canvasSource).toMatch(/readonly viewport\?:\s*StudentCanvasViewport/);
    expect(canvasSource).toContain('readonly navigationMode?: "select" | "pan"');
    expect(canvasSource).toContain("onPanRequest");
  });

  it("uses inverse viewport mapping before hit-testing and object drags", () => {
    expect(canvasSource).toContain("clientPointToStudentScene");
    expect(canvasSource).toContain("beginPreviewDrag(");
    expect(canvasSource).toContain("updatePreviewDrag(");
  });

  it("renders using a real Canvas2D camera, not an unpaired CSS transform", () => {
    expect(canvasSource).toContain("context.translate(");
    expect(canvasSource).toContain("context.scale(");
    expect(canvasSource).toContain("context.save(");
    expect(canvasSource).toContain("context.restore(");
    expect(exploreSource).not.toContain("transform: scale(");
  });

  it("clears the full intrinsic canvas before transformed rendering", () => {
    expect(canvasSource).toContain("context.setTransform(");
    expect(canvasSource).toContain("context.clearRect(");
  });

  it("has mutually exclusive explicit Pan and Select pointer handling", () => {
    expect(canvasSource).toContain('navigationMode === "pan"');
    expect(canvasSource).toContain("setPointerCapture");
    expect(canvasSource).toContain("releasePointerCapture");
    expect(canvasSource).toContain("onPanRequest");
  });

  it("adds scene camera state and real zoom and pan functions to Explore", () => {
    expect(exploreSource).toContain("createStudentCanvasViewport");
    expect(exploreSource).toContain("zoomStudentCanvasViewport");
    expect(exploreSource).toContain("panStudentCanvasViewport");
    expect(exploreSource).toContain("resetStudentCanvasViewport");
    expect(exploreSource).toContain("frameStudentCanvasObject");
  });

  it("passes the same controlled camera and mode into the DOT canvas", () => {
    expect(exploreSource).toContain("viewport={viewport}");
    expect(exploreSource).toContain("navigationMode={navigationMode}");
    expect(exploreSource).toContain("onPanRequest=");
  });

  it("renders keyboard-accessible zoom and reset controls with real buttons", () => {
    const html = exploreHtml();
    expect(html).toContain('aria-label="Explore camera controls"');
    expect(html).toContain('aria-label="Zoom in"');
    expect(html).toContain('aria-label="Zoom out"');
    expect(html).toContain('aria-label="Reset view"');
    expect(html).toContain('type="button"');
    expect(html).toMatch(/100%/);
  });

  it("offers explicit Pan/Select mode and selected-object framing", () => {
    const html = exploreHtml();
    expect(html).toContain('aria-label="Pan mode"');
    expect(html).toContain('aria-label="Select mode"');
    expect(html).toContain('aria-label="Frame selected"');
    expect(html).toMatch(/aria-label="Frame selected"[^>]*disabled/);
  });

  it("keeps A2-A educational inspector, movement and teaching navigation", () => {
    const html = exploreHtml();
    expect(html).toContain('aria-label="Object inspector"');
    expect(html).toContain('aria-label="Explore scene objects"');
    expect(html).toContain("Understand");
    expect(html).toContain("Properties");
    expect(html).toContain('aria-label="Move Earth"');
    expect(html).toContain('href="/infographic?topic=sun-earth-motion"');
  });

  it("keeps the original complete Engine Lab independent of the student camera", () => {
    const html = render(createElement(StudioPage));
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="Explore camera controls"');
  });

  it("never triggers AI or network requests just to render camera controls", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const first = exploreHtml(), second = exploreHtml();
      expect(first).toBe(second);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
