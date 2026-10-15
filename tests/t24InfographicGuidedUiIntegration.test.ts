import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DotWorkspace from "@/components/DotWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import {
  createEditableInfographicDemoLayer,
} from "@/lib/infographicAuthoringDemo";
import {
  createInfographicLiveFrame,
} from "@/lib/infographicLiveDemo";
import {
  createInfographicDemoGuide,
} from "@/lib/infographicGuidedDemo";
import {
  sampleInfographicGuidedStep,
  validateInfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";

const W = 800, H = 600;
const layer = () => createEditableInfographicDemoLayer();
const scene = (timeMs = 0) => createInfographicLiveFrame(timeMs, W, H).scene;

function prepared() {
  const semantic = layer(), sampled = scene();
  const guide = createInfographicDemoGuide(semantic, sampled);
  if (!guide) throw new Error("Expected compatible local DOT lesson guide");
  return { semantic, sampled, guide };
}

describe("T24-R2 RED — safe and compatible authored demo lesson", () => {
  it("creates exactly three validated offline teaching steps for existing content", () => {
    const { semantic, sampled, guide } = prepared();
    expect(validateInfographicGuideV1(guide, semantic, sampled)).toEqual(guide);
    expect(guide.steps).toHaveLength(3);
    expect(guide.steps.map((s) => s.id)).toEqual(["intro", "motion", "recap"]);
  });

  it("starts with only the existing heading and scope note, never a new DOT object", () => {
    const { semantic, sampled, guide } = prepared();
    const result = sampleInfographicGuidedStep(guide, semantic, sampled, W, H, 0);
    expect(result.visibleLayer.nodes.map((n) => n.id)).toEqual([
      "lesson-heading", "scope-note",
    ]);
    expect(result.presentation.links).toEqual([]);
    expect(result.focusNodeIds).toEqual(["lesson-heading"]);
    expect(sampled.objects.map((o) => o.id)).toEqual(["sun", "earth"]);
  });

  it("shows the moving Earth reference and the authored connector at step two", () => {
    const { semantic, guide } = prepared();
    const pose = scene(2000);
    const result = sampleInfographicGuidedStep(guide, semantic, pose, W, H, 1);
    expect(result.visibleLayer.nodes.map((n) => n.id)).toEqual([
      "lesson-heading", "lesson-panel", "motion-note", "earth-ref", "scope-note",
    ]);
    expect(result.visibleLayer.links.map((l) => l.id)).toEqual([
      "motion-explanation",
    ]);
    expect(result.presentation.links[0].end.x).toBeCloseTo(0.56 * W, 6);
    expect(result.presentation.links[0].end.y).toBeCloseTo(0.30 * H, 6);
    expect(result.focusNodeIds).toContain("earth-ref");
  });

  it("finishes with a complete authored semantic recap, without adding shapes", () => {
    const { semantic, sampled, guide } = prepared();
    const result = sampleInfographicGuidedStep(guide, semantic, sampled, W, H, 2);
    expect(result.visibleLayer.nodes.map((n) => n.id))
      .toEqual(semantic.nodes.map((n) => n.id));
    expect(result.visibleLayer.links).toEqual(semantic.links);
    expect(result.focusNodeIds).toEqual([]);
  });

  it("refuses to invent guidance for a lesson with missing semantic IDs", () => {
    const source = layer();
    const changed = {
      ...source,
      nodes: source.nodes.filter((node) => node.id !== "motion-note"),
      links: [],
    };
    expect(createInfographicDemoGuide(changed, scene())).toBeNull();
  });

  it("refuses a known ID if authored explanation copy has changed materially", () => {
    const source = layer();
    const changed = {
      ...source, nodes: source.nodes.map((node) => node.id === "motion-note" &&
        node.kind === "text" ? { ...node, text: "Different scientific claim" } : node),
    };
    expect(createInfographicDemoGuide(changed, scene())).toBeNull();
  });

  it("returns null if the existing referenced DOT object is missing", () => {
    const original = scene();
    const incompatible = {
      ...original,
      objects: original.objects.filter((object) => object.id !== "earth"),
    };
    expect(createInfographicDemoGuide(layer(), incompatible)).toBeNull();
  });

  it("does not mutate layers or DOT sampled scene, or make external requests", () => {
    const semantic = layer(), sampled = scene(2000);
    const before = JSON.stringify({ semantic, sampled });
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const a = createInfographicDemoGuide(semantic, sampled);
      const b = createInfographicDemoGuide(semantic, sampled);
      expect(a).toEqual(b);
      expect(a).not.toBe(b);
      expect(JSON.stringify({ semantic, sampled })).toBe(before);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe("T24-R2 RED — opt-in UI and legacy preview isolation", () => {
  it("offers a Start guide action on the compatible Infographic Demo", () => {
    const html = renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(html).toContain('aria-label="Start guided infographic explanation"');
    expect(html).not.toContain('aria-label="Guided infographic explanation"');
  });

  it("keeps two canvas layers and the original particle timeline controls", () => {
    const html = renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="DOT infographic particle canvas"');
    expect(html).toContain('aria-label="DOT infographic relationship canvas"');
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
  });

  it("preserves Shape Morph as the initially selected legacy preview", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Shape Morph<\/button>/);
    expect(html).not.toContain('aria-label="Guided infographic explanation"');
  });
});
