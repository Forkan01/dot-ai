import { describe, expect, it, vi } from "vitest";
import {
  sampleInfographicGuideChoreography,
} from "@/lib/infographicGuideChoreography";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

const W = 800, H = 600;
const layer = () => createEditableInfographicDemoLayer();
const scene = (dotTimeMs = 0, width = W, height = H) =>
  createInfographicLiveFrame(dotTimeMs, width, height).scene;
function guide(): InfographicGuideV1 {
  const result = createInfographicDemoGuide(layer(), scene());
  if (!result) throw new Error("Original DOT guide should be available");
  return result;
}
function frame(timeMs: number, reducedMotion = false, dotTimeMs = 0,
               width = W, height = H, customGuide = guide()) {
  return sampleInfographicGuideChoreography(
    customGuide, layer(), scene(dotTimeMs, width, height),
    width, height, timeMs, reducedMotion
  );
}
function opacity(items: readonly {id: string; opacity: number}[], id: string) {
  return items.find((item) => item.id === id)?.opacity;
}

describe("T24-R3-A RED — guide choreography engine", () => {
  it("begins step zero with the authored guide and a 300ms reveal", () => {
    const x = frame(0);
    expect(x.guideFrame.step.id).toBe("intro");
    expect(x.guideFrame.stepIndex).toBe(0);
    expect(x.guideTimeMs).toBe(0);
    expect(x.stepElapsedMs).toBe(0);
    expect(x.revealDurationMs).toBe(300);
  });
  it("caps reveal at half the step length for a short 100ms step", () => {
    const original = guide();
    const shortened = {
      ...original,
      steps: original.steps.map((step, i) => i === 0
        ? { ...step, durationMs: 100 }
        : step),
    };
    expect(frame(0, false, 0, W, H, shortened).revealDurationMs).toBe(50);
    expect(opacity(frame(25, false, 0, W, H, shortened).nodeOpacities,
      "lesson-heading")).toBeCloseTo(0.75, 10);
    expect(opacity(frame(50, false, 0, W, H, shortened).nodeOpacities,
      "lesson-heading")).toBe(1);
    expect(frame(100, false, 0, W, H, shortened).guideFrame.stepIndex).toBe(1);
  });
  it("fades the first heading and caption from zero opacity", () => {
    expect(frame(0).nodeOpacities).toEqual([
      { id: "lesson-heading", opacity: 0 },
      { id: "scope-note", opacity: 0 },
    ]);
    expect(frame(0).linkOpacities).toEqual([]);
  });
  it("uses the existing ease-out curve at half of reveal duration", () => {
    const x = frame(150);
    expect(opacity(x.nodeOpacities, "lesson-heading")).toBeCloseTo(0.75, 10);
    expect(opacity(x.nodeOpacities, "scope-note")).toBeCloseTo(0.75, 10);
  });
  it("holds fully revealed content at opacity one", () => {
    for (const t of [300, 600, 1199]) {
      expect(frame(t).nodeOpacities.every((v) => v.opacity === 1)).toBe(true);
    }
  });
  it("switches to step one at exactly 1200ms", () => {
    const x = frame(1200);
    expect(x.guideFrame.step.id).toBe("motion");
    expect(x.stepElapsedMs).toBe(0);
    expect(x.revealDurationMs).toBe(300);
  });
  it("never re-fades elements that were visible in the prior step", () => {
    const x = frame(1200);
    expect(opacity(x.nodeOpacities, "lesson-heading")).toBe(1);
    expect(opacity(x.nodeOpacities, "scope-note")).toBe(1);
  });
  it("fades only newly introduced panel, note and DOT object reference", () => {
    for (const id of ["lesson-panel", "motion-note", "earth-ref"]) {
      expect(opacity(frame(1200).nodeOpacities, id)).toBe(0);
      expect(opacity(frame(1350).nodeOpacities, id)).toBeCloseTo(0.75, 10);
      expect(opacity(frame(1500).nodeOpacities, id)).toBe(1);
    }
  });
  it("fades the introduced relationship without inventing an earlier link", () => {
    expect(frame(1199).linkOpacities).toEqual([]);
    expect(frame(1200).linkOpacities).toEqual([
      { id: "motion-explanation", opacity: 0 },
    ]);
    expect(opacity(frame(1350).linkOpacities, "motion-explanation"))
      .toBeCloseTo(0.75, 10);
  });
  it("retains the infographic source ordering of nodes and links", () => {
    const x = frame(1350);
    expect(x.nodeOpacities.map((v) => v.id)).toEqual(layer().nodes.map((n) => n.id));
    expect(x.linkOpacities.map((v) => v.id)).toEqual(layer().links.map((l) => l.id));
  });
  it("does not re-fade any content on the complete recap step", () => {
    const x = frame(3000);
    expect(x.guideFrame.step.id).toBe("recap");
    expect(x.stepElapsedMs).toBe(0);
    expect(x.nodeOpacities.every((v) => v.opacity === 1)).toBe(true);
    expect(x.linkOpacities.every((v) => v.opacity === 1)).toBe(true);
  });
  it("includes guide total duration in the final step", () => {
    const x = frame(4000);
    expect(x.guideFrame.stepIndex).toBe(2);
    expect(x.stepElapsedMs).toBe(1000);
    expect(x.nodeOpacities.every((v) => v.opacity === 1)).toBe(true);
  });
  it("fades reappearing elements that were absent in the prior step", () => {
    const g = guide();
    const changed = {
      ...g, steps: g.steps.map((s, i) => i === 1 ? {
        ...s, visibleNodeIds: s.visibleNodeIds.filter((id) => id !== "scope-note"),
      } : s),
    };
    expect(opacity(frame(3000, false, 0, W, H, changed).nodeOpacities, "scope-note"))
      .toBe(0);
    expect(opacity(frame(3150, false, 0, W, H, changed).nodeOpacities, "scope-note"))
      .toBeCloseTo(0.75, 10);
  });
  it("keeps connector geometry based on provided DOT scene, not guide time", () => {
    const x = frame(1350, false, 2000);
    expect(x.guideFrame.presentation.links[0].end.x).toBeCloseTo(0.56 * W, 6);
    expect(x.guideFrame.presentation.links[0].end.y).toBeCloseTo(0.30 * H, 6);
    const startPose = frame(1350, false, 0);
    expect(x.nodeOpacities).toEqual(startPose.nodeOpacities);
    expect(x.guideFrame.presentation.links[0].end)
      .not.toEqual(startPose.guideFrame.presentation.links[0].end);
  });
  it("projects the same choreography on a small viewport", () => {
    const x = frame(1500, false, 2000, 320, 240);
    expect(x.guideFrame.presentation.width).toBe(320);
    expect(x.guideFrame.presentation.links[0].end.x).toBeCloseTo(0.56 * 320, 6);
    expect(x.guideFrame.presentation.links[0].end.y).toBeCloseTo(0.30 * 240, 6);
  });
  it("ramps focus intensity once without flashing or repeated pulses", () => {
    expect(frame(0).focusStrength).toBeCloseTo(0.6, 10);
    expect(frame(150).focusStrength).toBeCloseTo(0.9, 10);
    expect(frame(300).focusStrength).toBe(1);
    expect(frame(900).focusStrength).toBe(1);
    expect(frame(1200).focusStrength).toBeCloseTo(0.6, 10);
  });
  it("keeps focus strength at zero when the step focuses nothing", () => {
    for (const t of [3000, 3150, 4000]) expect(frame(t).focusStrength).toBe(0);
  });
  it("fully reveals the same semantic content with reduced motion", () => {
    for (const t of [0, 1200, 1350, 3000]) {
      const x = frame(t, true), ordinary = frame(t);
      expect(x.nodeOpacities.every((v) => v.opacity === 1)).toBe(true);
      expect(x.linkOpacities.every((v) => v.opacity === 1)).toBe(true);
      expect(x.guideFrame).toEqual(ordinary.guideFrame);
    }
    expect(frame(0, true).focusStrength).toBe(1);
    expect(frame(1200, true).focusStrength).toBe(1);
    expect(frame(3000, true).focusStrength).toBe(0);
  });
  it("returns opacity entries only for visible nodes and links, always bounded", () => {
    for (const t of [0, 150, 300, 1199, 1200, 1350, 1500, 2999, 3000, 4000]) {
      const x = frame(t);
      expect(x.nodeOpacities.map((v) => v.id))
        .toEqual(x.guideFrame.visibleLayer.nodes.map((v) => v.id));
      expect(x.linkOpacities.map((v) => v.id))
        .toEqual(x.guideFrame.visibleLayer.links.map((v) => v.id));
      for (const v of [...x.nodeOpacities, ...x.linkOpacities]) {
        expect(Number.isFinite(v.opacity)).toBe(true);
        expect(v.opacity).toBeGreaterThanOrEqual(0);
        expect(v.opacity).toBeLessThanOrEqual(1);
      }
    }
  });
  it("rejects fractional, negative, nonfinite and beyond-duration guide clocks", () => {
    for (const t of [-1, 4001, 0.5, NaN, Infinity, -Infinity]) {
      expect(() => frame(t)).toThrow(RangeError);
    }
  });
  it("rejects non-boolean reducedMotion inputs", () => {
    for (const v of [undefined, null, "false", 0, 1]) {
      expect(() => sampleInfographicGuideChoreography(
        guide(), layer(), scene(), W, H, 0, v as unknown as boolean
      )).toThrow(RangeError);
    }
  });
  it("rejects invalid viewport before returning a frame", () => {
    for (const [width, height] of [[0, H], [-1, H], [W, NaN], [Infinity, H]]) {
      expect(() => sampleInfographicGuideChoreography(
        guide(), layer(), scene(), width, height, 0, false
      )).toThrow(RangeError);
    }
  });
  it("rejects malformed guides with unknown node references", () => {
    const g = guide();
    const bad = { ...g, steps: g.steps.map((s, i) => i === 1
      ? { ...s, visibleNodeIds: [...s.visibleNodeIds, "unknown-node"] }
      : s) };
    expect(() => frame(1350, false, 0, W, H, bad)).toThrow(RangeError);
  });
  it("returns equal but independently detached samples", () => {
    const a = frame(1350, false, 2000), b = frame(1350, false, 2000);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.guideFrame).not.toBe(b.guideFrame);
    expect(a.nodeOpacities).not.toBe(b.nodeOpacities);
    expect(a.linkOpacities).not.toBe(b.linkOpacities);
  });
  it("never changes sources, DOT particles or invokes a model provider", () => {
    const g = guide(), l = layer(), sampled = createInfographicLiveFrame(2000, W, H);
    const before = JSON.stringify({ g, l, sampled });
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      sampleInfographicGuideChoreography(g, l, sampled.scene, W, H, 1350, false);
      sampleInfographicGuideChoreography(g, l, sampled.scene, W, H, 1350, true);
      expect(JSON.stringify({ g, l, sampled })).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
