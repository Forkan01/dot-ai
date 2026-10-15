import { describe, expect, it, vi } from "vitest";
import {
  navigateInfographicGuide,
  sampleInfographicGuidedAtTime,
  sampleInfographicGuidedStep,
  validateInfographicGuideV1,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import {
  createInfographicLiveFrame,
} from "@/lib/infographicLiveDemo";

const WIDTH = 800;
const HEIGHT = 600;
const layer = () => createEditableInfographicDemoLayer();
const scene = (timeMs = 0) => createInfographicLiveFrame(timeMs, WIDTH, HEIGHT).scene;

function guide(): InfographicGuideV1 {
  return {
    format: "dot-infographic-guide",
    version: 1,
    steps: [
      {
        id: "intro", title: "Start with the idea",
        narration: "This is a DOT-authored animation explanation.",
        durationMs: 1200,
        visibleNodeIds: ["scope-note", "lesson-heading"],
        visibleLinkIds: [],
        focusNodeIds: ["lesson-heading"],
      },
      {
        id: "motion", title: "Follow the object",
        narration: "The relationship follows the sampled Earth position.",
        durationMs: 1800,
        // Deliberately different from authored layer order.
        visibleNodeIds: [
          "earth-ref", "scope-note", "motion-note", "lesson-panel", "lesson-heading",
        ],
        visibleLinkIds: ["motion-explanation"],
        focusNodeIds: ["earth-ref", "motion-note"],
      },
      {
        id: "recap", title: "Review the relationship",
        narration: "The explanation did not change the DOT animation.",
        durationMs: 1000,
        visibleNodeIds: [
          "lesson-heading", "lesson-panel", "motion-note", "earth-ref", "scope-note",
        ],
        visibleLinkIds: ["motion-explanation"],
        focusNodeIds: [],
      },
    ],
  };
}

function modifiedGuide(change: (value: Record<string, unknown>) => void): unknown {
  const candidate = JSON.parse(JSON.stringify(guide())) as Record<string, unknown>;
  change(candidate);
  return candidate;
}
function changedStep(change: (step: Record<string, unknown>) => void): unknown {
  return modifiedGuide((g) => {
    const steps = g.steps as Record<string, unknown>[];
    change(steps[1]);
  });
}

describe("T24-R RED — strict authored visual explanation sequence", () => {
  it("validates a versioned, bounded three-step guide against the source layer", () => {
    const result = validateInfographicGuideV1(guide(), layer(), scene());
    expect(result.format).toBe("dot-infographic-guide");
    expect(result.version).toBe(1);
    expect(result.steps.map((s) => s.id)).toEqual(["intro", "motion", "recap"]);
    expect(result.steps.map((s) => s.durationMs)).toEqual([1200, 1800, 1000]);
  });

  it("returns independently detached data without mutating author input or scene", () => {
    const source = guide(), semantic = layer(), pose = scene();
    const snapshot = JSON.stringify({ source, semantic, pose });
    const result = validateInfographicGuideV1(source, semantic, pose);
    expect(result).toEqual(source);
    expect(result).not.toBe(source);
    expect(result.steps).not.toBe(source.steps);
    expect(result.steps[0]).not.toBe(source.steps[0]);
    expect(result.steps[0].visibleNodeIds).not.toBe(source.steps[0].visibleNodeIds);
    expect(JSON.stringify({ source, semantic, pose })).toBe(snapshot);
  });

  it("rejects unknown/missing fields on root and steps", () => {
    for (const bad of [
      modifiedGuide((g) => { g.unexpected = "extra"; }),
      modifiedGuide((g) => { delete g.steps; }),
      changedStep((step) => { step.script = "alert(1)"; }),
      changedStep((step) => { delete step.focusNodeIds; }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("rejects unsupported format/version and invalid step collections", () => {
    for (const bad of [
      modifiedGuide((g) => { g.format = "dot-scene"; }),
      modifiedGuide((g) => { g.version = 2; }),
      modifiedGuide((g) => { g.steps = []; }),
      modifiedGuide((g) => { g.steps = new Array(13).fill(guide().steps[0]); }),
      modifiedGuide((g) => { g.steps = "invalid"; }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("rejects duplicate/unsafe step IDs", () => {
    for (const bad of [
      changedStep((s) => { s.id = "intro"; }),
      changedStep((s) => { s.id = "bad id"; }),
      changedStep((s) => { s.id = ""; }),
      changedStep((s) => { s.id = "x".repeat(65); }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("rejects blank/oversized teaching text and control characters", () => {
    for (const bad of [
      changedStep((s) => { s.title = " "; }),
      changedStep((s) => { s.title = "x".repeat(121); }),
      changedStep((s) => { s.narration = "x".repeat(501); }),
      changedStep((s) => { s.narration = "bad" + String.fromCharCode(0) + "text"; }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("rejects noninteger, nonfinite, too-short, or excessive durations", () => {
    for (const durationMs of [0, 99, -1, 123.5, NaN, Infinity, 60001]) {
      const bad = changedStep((s) => { s.durationMs = durationMs; });
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("enforces an overall guide duration of at most five minutes", () => {
    const bad = modifiedGuide((g) => {
      g.steps = Array.from({ length: 6 }, (_, i) => ({
        ...guide().steps[0], id: "step-" + i, durationMs: 60000,
      }));
    });
    expect(() => validateInfographicGuideV1(bad, layer(), scene()))
      .toThrow(RangeError);
  });

  it("rejects missing or duplicate semantic node and link references", () => {
    for (const bad of [
      changedStep((s) => { s.visibleNodeIds = ["not-a-node"]; }),
      changedStep((s) => { s.visibleNodeIds = ["lesson-heading", "lesson-heading"]; }),
      changedStep((s) => { s.visibleNodeIds = []; }),
      changedStep((s) => { s.visibleLinkIds = ["not-a-link"]; }),
      changedStep((s) => { s.visibleLinkIds = ["motion-explanation", "motion-explanation"]; }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });

  it("rejects links unless both endpoints are visible in the same step", () => {
    const bad = changedStep((s) => {
      s.visibleNodeIds = ["lesson-heading", "motion-note"];
      s.focusNodeIds = ["motion-note"];
    });
    expect(() => validateInfographicGuideV1(bad, layer(), scene()))
      .toThrow(RangeError);
  });

  it("rejects hidden or duplicate focus nodes", () => {
    for (const bad of [
      changedStep((s) => { s.focusNodeIds = ["not-a-node"]; }),
      changedStep((s) => { s.focusNodeIds = ["earth-ref", "earth-ref"]; }),
      changedStep((s) => { s.focusNodeIds = ["lesson-heading", "not-a-node"]; }),
    ]) {
      expect(() => validateInfographicGuideV1(bad, layer(), scene()))
        .toThrow(RangeError);
    }
  });
});

describe("T24-R RED — deterministic visible frames and learner navigation", () => {
  it("reveals only step-one text and preserves authored semantic order", () => {
    const result = sampleInfographicGuidedStep(guide(), layer(), scene(), WIDTH, HEIGHT, 0);
    expect(result.stepIndex).toBe(0);
    expect(result.stepCount).toBe(3);
    expect(result.step.id).toBe("intro");
    expect(result.visibleLayer.nodes.map((n) => n.id)).toEqual([
      "lesson-heading", "scope-note",
    ]);
    expect(result.visibleLayer.links).toEqual([]);
    expect(result.presentation.nodes.map((n) => n.id)).toEqual([
      "lesson-heading", "scope-note",
    ]);
    expect(result.focusNodeIds).toEqual(["lesson-heading"]);
  });

  it("reveals existing link geometry in step two at the same sampled DOT pose", () => {
    const sampled = scene(2000);
    const result = sampleInfographicGuidedStep(guide(), layer(), sampled, WIDTH, HEIGHT, 1);
    expect(result.visibleLayer.nodes.map((n) => n.id)).toEqual([
      "lesson-heading", "lesson-panel", "motion-note", "earth-ref", "scope-note",
    ]);
    expect(result.visibleLayer.links.map((l) => l.id)).toEqual(["motion-explanation"]);
    const end = result.presentation.links[0].end;
    expect(end.x).toBeCloseTo(0.56 * WIDTH, 6);
    expect(end.y).toBeCloseTo(0.30 * HEIGHT, 6);
    expect(result.focusNodeIds).toEqual(["earth-ref", "motion-note"]);
  });

  it("keeps frame computation deterministic, with no shared filtered arrays", () => {
    const a = sampleInfographicGuidedStep(guide(), layer(), scene(), WIDTH, HEIGHT, 1);
    const b = sampleInfographicGuidedStep(guide(), layer(), scene(), WIDTH, HEIGHT, 1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.visibleLayer).not.toBe(b.visibleLayer);
    expect(a.visibleLayer.nodes).not.toBe(b.visibleLayer.nodes);
  });

  it("switches step at exact guide time boundaries without sampling DOT motion", () => {
    for (const [timeMs, stepIndex] of [
      [0, 0], [1199, 0], [1200, 1], [2999, 1],
      [3000, 2], [4000, 2],
    ] as const) {
      const result = sampleInfographicGuidedAtTime(
        guide(), layer(), scene(2000), WIDTH, HEIGHT, timeMs
      );
      expect(result.stepIndex).toBe(stepIndex);
      expect(result.step.id).toBe(guide().steps[stepIndex].id);
    }
  });

  it("rejects invalid guide clocks and sample step indices", () => {
    for (const timeMs of [-1, 4001, 3.4, NaN, Infinity]) {
      expect(() => sampleInfographicGuidedAtTime(
        guide(), layer(), scene(), WIDTH, HEIGHT, timeMs
      )).toThrow(RangeError);
    }
    for (const index of [-1, 3, 0.5, NaN, Infinity]) {
      expect(() => sampleInfographicGuidedStep(
        guide(), layer(), scene(), WIDTH, HEIGHT, index
      )).toThrow(RangeError);
    }
  });

  it("rejects invalid viewport dimensions before any visual projection", () => {
    for (const [width, height] of [
      [0, HEIGHT], [-1, HEIGHT], [WIDTH, NaN], [Infinity, HEIGHT],
    ]) {
      expect(() => sampleInfographicGuidedStep(
        guide(), layer(), scene(), width, height, 0
      )).toThrow(RangeError);
    }
  });

  it("navigates first/previous/next/last without wraparound", () => {
    expect(navigateInfographicGuide(guide(), 0, "first")).toBe(0);
    expect(navigateInfographicGuide(guide(), 0, "previous")).toBe(0);
    expect(navigateInfographicGuide(guide(), 0, "next")).toBe(1);
    expect(navigateInfographicGuide(guide(), 1, "next")).toBe(2);
    expect(navigateInfographicGuide(guide(), 2, "next")).toBe(2);
    expect(navigateInfographicGuide(guide(), 2, "last")).toBe(2);
    expect(navigateInfographicGuide(guide(), 2, "first")).toBe(0);
  });

  it("rejects malformed navigator indices and unknown actions", () => {
    for (const i of [-1, 3, 0.5, NaN, Infinity]) {
      expect(() => navigateInfographicGuide(guide(), i, "next"))
        .toThrow(RangeError);
    }
    expect(() => navigateInfographicGuide(
      guide(), 0, "autoplay" as "next"
    )).toThrow(RangeError);
  });

  it("never mutates authored semantics, DOT scene, or calls a provider", () => {
    const originalGuide = guide(), originalLayer = layer(), originalScene = scene(2000);
    const before = JSON.stringify({
      originalGuide, originalLayer, originalScene,
    });
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      sampleInfographicGuidedStep(
        originalGuide, originalLayer, originalScene, WIDTH, HEIGHT, 1
      );
      sampleInfographicGuidedAtTime(
        originalGuide, originalLayer, originalScene, WIDTH, HEIGHT, 3000
      );
      navigateInfographicGuide(originalGuide, 1, "next");
      expect(JSON.stringify({
        originalGuide, originalLayer, originalScene,
      })).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
