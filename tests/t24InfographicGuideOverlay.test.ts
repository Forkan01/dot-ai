import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicOverlay from "@/components/InfographicOverlay";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import {
  sampleInfographicGuidedStep,
} from "@/lib/infographicGuidedExplanation";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

const W = 800;
const H = 600;

function prepared(index: number, timeMs = 0) {
  const layer = createEditableInfographicDemoLayer();
  const scene = createInfographicLiveFrame(timeMs, W, H).scene;
  const guide = createInfographicDemoGuide(layer, scene);
  if (!guide) throw new Error("Expected the original DOT lesson template");
  return sampleInfographicGuidedStep(guide, layer, scene, W, H, index);
}

function html(index: number, timeMs = 0): string {
  const frame = prepared(index, timeMs);
  return renderToStaticMarkup(createElement(InfographicOverlay, {
    presentation: frame.presentation, focusNodeIds: frame.focusNodeIds,
  }));
}

describe("T24-R2 — presentation-only semantic guide focus", () => {
  it("highlights only the authored heading during lesson introduction", () => {
    const markup = html(0);
    expect(markup).toContain('data-node-id="lesson-heading"');
    expect(markup).toContain('data-guide-focus="true"');
    expect(markup.match(/data-guide-focus="true"/g)).toHaveLength(1);
    expect(markup).not.toContain('data-node-id="earth-ref"');
    expect(markup).not.toContain('data-link-id="motion-explanation"');
  });

  it("highlights the current Earth reference and the explanatory text", () => {
    const markup = html(1, 2000);
    expect(markup).toMatch(/data-node-id="earth-ref"[^>]*data-guide-focus="true"/);
    expect(markup).toMatch(/data-node-id="motion-note"[^>]*data-guide-focus="true"/);
    expect(markup.match(/data-guide-focus="true"/g)).toHaveLength(2);
    expect(markup).toContain('data-link-id="motion-explanation"');
  });

  it("removes all guide focus styling during the final recap", () => {
    const markup = html(2);
    expect(markup).not.toContain('data-guide-focus="true"');
    expect(markup).toContain('data-node-id="earth-ref"');
  });

  it("does not change source reading order to match unordered focus IDs", () => {
    const markup = html(1);
    const heading = markup.indexOf('data-node-id="lesson-heading"');
    const motion = markup.indexOf('data-node-id="motion-note"');
    const earth = markup.indexOf('data-node-id="earth-ref"');
    expect(heading).toBeGreaterThan(-1);
    expect(heading).toBeLessThan(motion);
    expect(motion).toBeLessThan(earth);
  });

  it("renders the same presentation when no focus data is passed", () => {
    const frame = prepared(1);
    const plain = renderToStaticMarkup(createElement(InfographicOverlay, {
      presentation: frame.presentation,
    }));
    expect(plain).not.toContain('data-guide-focus="true"');
    expect(plain).toContain('aria-label="Concept relationships"');
  });

  it("does not add canvases, modify the frame, or call external providers", () => {
    const frame = prepared(1);
    const before = JSON.stringify(frame);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const result = renderToStaticMarkup(createElement(InfographicOverlay, {
        presentation: frame.presentation, focusNodeIds: frame.focusNodeIds,
      }));
      expect(result).not.toContain("<canvas");
      expect(JSON.stringify(frame)).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
