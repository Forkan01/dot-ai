import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PHOTOSYNTHESIS_ANIMATED_ANSWER } from "../lib/dotAnimatedAnswerFixtures";
import {
  compileDotAnimatedAnswer,
  sampleDotAnimatedAnswerFrame,
  dotAnswerObjectOpacity,
  dotAnswerProductFormation,
} from "../lib/dotAnimatedAnswerCompiler";
import {
  dotAnswerOrganicOffset,
  dotAnswerParticleStyle,
  layoutDotAnimatedStage,
} from "../lib/dotAnimatedAnswerVisuals";

const plan = PHOTOSYNTHESIS_ANIMATED_ANSWER;
const scene = compileDotAnimatedAnswer(plan);
const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("DOT Alive C8C — organic living scene visual quality", () => {
  it("fits one 480x360 stage inside the safe responsive viewport", () => {
    for (const [width, height] of [
      [320, 480], [360, 640], [390, 844], [768, 1024],
      [1024, 768], [1650, 876], [1920, 1080],
    ]) {
      const layout = layoutDotAnimatedStage(width, height);
      expect(layout.scale).toBeGreaterThan(0);
      expect(layout.x).toBeGreaterThanOrEqual(0);
      expect(layout.y).toBeGreaterThanOrEqual(layout.topClearance - .01);
      expect(layout.x + layout.scale * 480).toBeLessThanOrEqual(width + .01);
      expect(layout.y + layout.scale * 360)
        .toBeLessThanOrEqual(height - layout.bottomClearance + .01);
    }
    expect(() => layoutDotAnimatedStage(0, 100)).toThrow();
    expect(() => layoutDotAnimatedStage(Infinity, 720)).toThrow();
  });

  it("preserves rooted plant while branches and leaves sway smoothly", () => {
    const root = scene.points.find(q =>
      q.objectId === "plant" && q.y > 310);
    const leaf = scene.points.find(q =>
      q.objectId === "plant" && q.y < 185);
    expect(root).toBeDefined();
    expect(leaf).toBeDefined();
    if (!root || !leaf) throw new Error("Missing plant point");
    expect(dotAnswerOrganicOffset(root, 1234, false))
      .toEqual({ x: 0, y: 0 });
    expect(dotAnswerOrganicOffset(leaf, 1234, false))
      .not.toEqual({ x: 0, y: 0 });
    expect(dotAnswerOrganicOffset(leaf, 1234, true))
      .toEqual({ x: 0, y: 0 });
    const first = dotAnswerOrganicOffset(leaf, 16500, false);
    const next = dotAnswerOrganicOffset(leaf, 16501, false);
    expect(Math.hypot(next.x - first.x, next.y - first.y)).toBeLessThan(.1);
    expect(() => dotAnswerOrganicOffset(leaf, NaN, false)).toThrow();
  });

  it("has deterministic fish-style semantic lighting, varied layered interiors", () => {
    const plant = scene.points.map((q, i) => ({
      point: q, style: dotAnswerParticleStyle(q, i),
    })).filter(q => q.point.objectId === "plant");
    expect(plant.length).toBeGreaterThan(250);
    expect(plant.some(q => q.point.role === "fill")).toBe(true);
    expect(new Set(plant.map(q => q.style.fill)).size).toBeGreaterThan(3);
    for (const [i, q] of scene.points.entries()) {
      const style = dotAnswerParticleStyle(q, i);
      expect(style).toEqual(dotAnswerParticleStyle(q, i));
      expect(style.fill).toMatch(/^#[0-9a-f]{6}$/i);
      expect(style.alpha).toBeGreaterThanOrEqual(0);
      expect(style.alpha).toBeLessThanOrEqual(1);
      expect(style.radiusScale).toBeGreaterThan(0);
      expect(style.haloAlpha).toBeGreaterThanOrEqual(0);
      expect(style.haloAlpha).toBeLessThanOrEqual(.5);
    }
    expect(() => dotAnswerParticleStyle(scene.points[0], -1)).toThrow();
    expect(scene.dotCount).toBeLessThanOrEqual(3600);
  });

  it("narrates one visible causal action at a time, with no overlap", () => {
    for (let i = 0; i < plan.actions.length; i++) {
      const action = plan.actions[i];
      const middle = action.startMs + action.durationMs * .5;
      const frame = sampleDotAnimatedAnswerFrame(scene, middle);
      expect(frame.actionId).toBe(action.id);
      expect(frame.caption).toBe(action.caption);
      expect(frame.arrivals).toHaveLength(1);
      expect(frame.arrivals[0].actionId).toBe(action.id);
      expect(frame.arrivals[0].strength).toBeGreaterThan(0);
      expect(frame.particles.every(q => q.id.startsWith(action.id + "-")))
        .toBe(true);
      if (i > 0) {
        const previous = plan.actions[i - 1];
        expect(previous.startMs + previous.durationMs)
          .toBeLessThanOrEqual(action.startMs);
      }
    }
  });

  it("lets sugar and oxygen gather only after the associated causal arrival", () => {
    const sugar = plan.actions.find(q => q.id === "sugar-synthesis");
    const oxygen = plan.actions.find(q => q.id === "oxygen-release");
    expect(sugar).toBeDefined();
    expect(oxygen).toBeDefined();
    if (!sugar || !oxygen) throw new Error("Missing production actions");
    for (const [objectId, action] of [
      ["sugar", sugar], ["oxygen", oxygen],
    ] as const) {
      expect(dotAnswerProductFormation(plan, objectId, action.startMs)).toBe(0);
      expect(dotAnswerObjectOpacity(plan, objectId, action.startMs)).toBe(0);
      const formationStart = action.startMs + action.durationMs * .55;
      expect(dotAnswerProductFormation(plan, objectId, formationStart))
        .toBeGreaterThan(0);
      expect(dotAnswerProductFormation(plan, objectId, formationStart))
        .toBeLessThan(1);
      expect(dotAnswerProductFormation(
        plan, objectId, action.startMs + action.durationMs * .85,
      )).toBe(1);
    }
    expect(dotAnswerObjectOpacity(plan, "sugar", 15900)).toBe(1);
    expect(dotAnswerObjectOpacity(plan, "oxygen", 15900)).toBe(1);
    expect(dotAnswerProductFormation(plan, "sugar", 16350))
      .toBeLessThan(1);
    expect(dotAnswerProductFormation(plan, "oxygen", 16350))
      .toBeLessThan(1);
    expect(dotAnswerProductFormation(plan, "oxygen", plan.durationMs))
      .toBe(0);
    expect(dotAnswerObjectOpacity(plan, "plant", 0)).toBe(1);
    expect(() => dotAnswerProductFormation(plan, "sugar", -1)).toThrow();
  });

  it("keeps the canvas full-bleed, morph-once and offline", () => {
    const canvas = source("components/DotAnimatedAnswerSession.tsx");
    const painter = source("lib/dotAnimatedAnswerPainter.ts");
    const home = source("components/DotAlivePreview.tsx");
    expect(canvas).toContain('className="absolute inset-0 block h-full w-full"');
    expect(canvas).toContain("formationElapsed = Math.min(1400, formationElapsed + dt)");
    expect(canvas).toContain("motionClockMs += dt");
    expect(canvas).not.toContain("Math.min(ms, 1400)");
    expect(canvas).toContain("renderDotAnimatedAnswer(");
    expect(painter).toContain("layoutDotAnimatedStage(");
    expect(painter).toContain("dotAnswerOrganicOffset(");
    expect(painter).toContain("dotAnswerProductFormation(");
    expect(painter).toContain("frame.arrivals");
    expect(painter).toContain("renderDotSignatureBackground(ctx, width, height, stage, mood)");
    expect(painter).not.toContain("ctx.fillRect(0, 0, 480, 360)");
    expect(painter).not.toContain("ctx.fillRect(0, 0, W, H)");
    expect(painter).not.toContain("soilHaze");
    expect(painter).not.toContain("solarAura");
    expect(painter).not.toContain("ctx.fillRect(0, 0, W, H)");
    expect(painter).not.toContain("<svg");
    expect(home).not.toContain("requestDotAliveAiVisual(");
    expect(canvas).not.toContain("fetch(");
    expect(painter).not.toContain("fetch(");
  });
});
