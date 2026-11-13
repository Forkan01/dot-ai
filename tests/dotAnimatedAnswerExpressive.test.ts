import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  PHOTOSYNTHESIS_ANIMATED_ANSWER,
} from "../lib/dotAnimatedAnswerFixtures";
import {
  compileDotAnimatedAnswer, pointOnDotCurve,
} from "../lib/dotAnimatedAnswerCompiler";
import {
  layoutDotAnimatedStage,
} from "../lib/dotAnimatedAnswerVisuals";
import {
  sampleDotProductPose, sampleDotFluidPoint,
} from "../lib/dotAnimatedAnswerExpressive";

const plan = PHOTOSYNTHESIS_ANIMATED_ANSWER;
const scene = compileDotAnimatedAnswer(plan);
const text = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("C8C3 — expressive DOT teaching and scene framing", () => {
  it("derives finite focus bounds including authored moving action geometry", () => {
    const bounds = scene.bounds;
    expect(bounds.minX).toBeGreaterThanOrEqual(0);
    expect(bounds.minY).toBeGreaterThanOrEqual(0);
    expect(bounds.maxX).toBeLessThanOrEqual(480);
    expect(bounds.maxY).toBeLessThanOrEqual(360);
    expect(bounds.maxX - bounds.minX).toBeLessThan(480);
    expect(bounds.maxY - bounds.minY).toBeLessThan(360);
    for (const q of scene.points) {
      expect(q.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(q.x).toBeLessThanOrEqual(bounds.maxX);
      expect(q.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(q.y).toBeLessThanOrEqual(bounds.maxY);
    }
    for (const a of plan.actions) for (const q of a.curve) {
      expect(q.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(q.x).toBeLessThanOrEqual(bounds.maxX);
      expect(q.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(q.y).toBeLessThanOrEqual(bounds.maxY);
    }
  });

  it("increases desktop subject scale and preserves complete mobile visibility", () => {
    const [width, height] = [1650, 746];
    const original = layoutDotAnimatedStage(width, height);
    const focused = layoutDotAnimatedStage(width, height, scene.bounds);
    expect(focused.scale).toBeGreaterThan(original.scale * 1.22);
    for (const [w, h] of [
      [320, 480], [360, 640], [390, 844], [768, 1024],
      [1024, 768], [1650, 746], [1920, 1080],
    ]) {
      const q = layoutDotAnimatedStage(w, h, scene.bounds);
      const minX = q.x + scene.bounds.minX * q.scale;
      const maxX = q.x + scene.bounds.maxX * q.scale;
      const minY = q.y + scene.bounds.minY * q.scale;
      const maxY = q.y + scene.bounds.maxY * q.scale;
      expect(minX).toBeGreaterThanOrEqual(-.01);
      expect(maxX).toBeLessThanOrEqual(w + .01);
      expect(minY).toBeGreaterThanOrEqual(q.topClearance - .01);
      expect(maxY).toBeLessThanOrEqual(h - q.bottomClearance + .01);
    }
    expect(() => layoutDotAnimatedStage(1000, 700, {
      minX: -1, minY: 0, maxX: 440, maxY: 320,
    })).toThrow();
  });

  it("starts released oxygen at the leaf and transports intact O2 dots to the air", () => {
    const release = plan.actions.find(q => q.kind === "release");
    expect(release).toBeDefined();
    if (!release) throw new Error("Missing oxygen release");
    const beginning = sampleDotProductPose(
      plan, "oxygen", release.startMs + release.durationMs * .35,
    );
    const middle = sampleDotProductPose(
      plan, "oxygen", release.startMs + release.durationMs * .58,
    );
    const end = sampleDotProductPose(
      plan, "oxygen", release.startMs + release.durationMs * .97,
    );
    expect(beginning.formation).toBeGreaterThan(0);
    expect(beginning.formation).toBeLessThan(1);
    expect(middle.formation).toBeGreaterThan(beginning.formation);
    expect(end.formation).toBe(1);
    // Same authored O2 dot geometry translated by one moving molecule pose.
    expect(beginning.shift.x).toBeLessThan(middle.shift.x);
    expect(middle.shift.x).toBeLessThan(end.shift.x);
    expect(Math.abs(end.shift.x)).toBeLessThan(3);
    expect(Math.abs(end.shift.y)).toBeLessThan(3);
    expect(end.label).toBe("O₂");
    expect(end.labelOpacity).toBeGreaterThan(.95);
    expect(plan.objects.find(q => q.id === "oxygen")?.paths)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ id: "oxygen-a", closed: true }),
        expect.objectContaining({ id: "oxygen-b", closed: true }),
      ]));
  });

  it("coalesces sugars inside the leaf without carrying them away", () => {
    const sugarAction = plan.actions.find(q => q.id === "sugar-synthesis");
    expect(sugarAction).toBeDefined();
    if (!sugarAction) throw new Error("Missing sugar production");
    const early = sampleDotProductPose(
      plan, "sugar", sugarAction.startMs + sugarAction.durationMs * .55,
    );
    const late = sampleDotProductPose(
      plan, "sugar", sugarAction.startMs + sugarAction.durationMs * .86,
    );
    expect(early.formation).toBeGreaterThan(0);
    expect(early.formation).toBeLessThan(1);
    expect(late.formation).toBe(1);
    expect(late.shift).toEqual({ x: 0, y: 0 });
    expect(late.label).toBe("Sugar");
    expect(plan.objects.find(q => q.id === "sugar")?.paths)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({
          id: "sugar-hexagon",
          closed: true,
          points: expect.arrayContaining([
            expect.objectContaining({ x: 306, y: 166 }),
          ]),
        }),
      ]));
    expect(sampleDotProductPose(plan, "oxygen", 0).formation).toBe(0);
    expect(() => sampleDotProductPose(plan, "oxygen", Infinity)).toThrow();
  });

  it("fluid DOT paths are deterministic, bounded and anchored to correct endpoints", () => {
    for (const action of plan.actions) {
      for (const t of [0, .12, .35, .56, .78, .96, 1]) {
        const a = sampleDotFluidPoint(action, t, .5, 4);
        expect(a).toEqual(sampleDotFluidPoint(action, t, .5, 4));
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x).toBeLessThanOrEqual(480);
        expect(a.y).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeLessThanOrEqual(360);
      }
      expect(sampleDotFluidPoint(action, 0, .5, 0))
        .toEqual(pointOnDotCurve(action.curve, 0));
      expect(sampleDotFluidPoint(action, 1, .5, 0))
        .toEqual(pointOnDotCurve(action.curve, 1));
    }
    expect(() => sampleDotFluidPoint(plan.actions[0], NaN, .5, 1)).toThrow();
    expect(() => sampleDotFluidPoint(plan.actions[0], .3, 1, -1)).toThrow();
  });

  it("keeps a single DOT canvas, minimal labels and reduced-motion completed states", () => {
    const paint = text("lib/dotAnimatedAnswerPainter.ts");
    const canvas = text("components/DotAnimatedAnswerSession.tsx");
    const body = text("lib/dotAnimatedAnswerExpressive.ts");
    const home = text("components/DotAlivePreview.tsx");
    expect(paint).toContain("layoutDotAnimatedStage(width, height, scene.bounds)");
    expect(paint).toContain("sampleDotProductPose(");
    expect(paint).toContain("sampleDotFluidPoint(");
    expect(paint).toContain("ctx.fillText(");
    expect(paint).toContain("pose.shift.x");
    expect(paint).toContain("arrival.x");
    expect(canvas).toContain("durationMs * .88");
    expect(body).not.toContain("Math.random(");
    for (const src of [paint, canvas, body, home]) {
      expect(src).not.toContain("fetch(");
    }
    expect(canvas).toContain('className="absolute inset-0 block h-full w-full"');
    expect(home).not.toContain("requestDotAliveAiVisual(");
  });
});
