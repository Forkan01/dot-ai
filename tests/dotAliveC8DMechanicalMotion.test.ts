import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  validateDotAnimatedAnswerPlan,
  type DotAnimatedAnswerPlanV1,
} from "../lib/dotAnimatedAnswerTypes";
import { PHOTOSYNTHESIS_ANIMATED_ANSWER } from "../lib/dotAnimatedAnswerFixtures";
import {
  compileDotAnimatedAnswer,
  sampleDotAnimatedAnswerFrame,
} from "../lib/dotAnimatedAnswerCompiler";
import { dotAnswerObjectPose } from "../lib/dotAnimatedAnswerObjectMotion";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

// Reuse physically bounded authored DOT objects, with two synthetic
// mechanical actions, to test the general movement engine offline.
const pivot = { x: 89, y: 77 };
const mechanical: DotAnimatedAnswerPlanV1 = {
  ...PHOTOSYNTHESIS_ANIMATED_ANSWER,
  id: "mechanical-motion-test",
  durationMs: 10000,
  actions: [
    {
      ...PHOTOSYNTHESIS_ANIMATED_ANSWER.actions[0],
      id: "wheel-rotation",
      kind: "rotate",
      fromId: "sun", toId: "sun",
      startMs: 1000, durationMs: 2400,
      curve: [pivot, pivot, pivot, pivot],
      caption: "The wheel rotates as the mechanism starts to move.",
    },
    {
      ...PHOTOSYNTHESIS_ANIMATED_ANSWER.actions[1],
      id: "pad-to-wheel",
      kind: "move",
      fromId: "carbon-dioxide", toId: "plant",
      startMs: 4000, durationMs: 2200,
      curve: [
        { x: 81, y: 203 },
        { x: 115, y: 201 },
        { x: 173, y: 195 },
        { x: 220, y: 185 },
      ],
      caption: "A material object moves toward the neighboring object.",
    },
  ],
};

describe("C8D — DOT mechanical movement and object rotation", () => {
  it("accepts strictly bounded motion plans without changing C8C3 fixtures", () => {
    expect(() => validateDotAnimatedAnswerPlan(mechanical)).not.toThrow();
    const scene = compileDotAnimatedAnswer(mechanical);
    expect(scene.dotCount).toBeGreaterThan(120);
    expect(scene.bounds.minX).toBeGreaterThanOrEqual(0);
    expect(scene.bounds.maxX).toBeLessThanOrEqual(480);
    expect(mechanical.actions.map(a => a.kind)).toEqual(["rotate", "move"]);
    expect(PHOTOSYNTHESIS_ANIMATED_ANSWER.actions.map(a => a.kind))
      .not.toContain("rotate");
  });

  it("rotates every DOT point around a stable object anchor", () => {
    const start = dotAnswerObjectPose(mechanical, "sun", 1000);
    const middle = dotAnswerObjectPose(mechanical, "sun", 2200);
    const end = dotAnswerObjectPose(mechanical, "sun", 3800);
    expect(start.rotation).toBe(0);
    expect(middle.rotation).toBeCloseTo(Math.PI, 7);
    expect(end.rotation).toBeCloseTo(Math.PI * 2, 7);
    expect(start.x).toBe(0);
    expect(middle.x).toBe(0);
    expect(end.y).toBe(0);
    const scene = compileDotAnimatedAnswer(mechanical);
    const frame = sampleDotAnimatedAnswerFrame(scene, 2200);
    expect(frame.actionId).toBe("wheel-rotation");
    expect(frame.particles).toHaveLength(0);
  });

  it("moves an entire object smoothly rather than emitting a fake dot trail", () => {
    const early = dotAnswerObjectPose(mechanical, "carbon-dioxide", 4200);
    const middle = dotAnswerObjectPose(mechanical, "carbon-dioxide", 5200);
    const late = dotAnswerObjectPose(mechanical, "carbon-dioxide", 6900);
    expect(early.x).toBeGreaterThanOrEqual(0);
    expect(middle.x).toBeGreaterThan(early.x);
    expect(late.x).toBeGreaterThan(middle.x);
    expect(late.y).toBeLessThan(early.y);
    const scene = compileDotAnimatedAnswer(mechanical);
    const frame = sampleDotAnimatedAnswerFrame(scene, 5200);
    expect(frame.actionId).toBe("pad-to-wheel");
    expect(frame.particles).toHaveLength(0);
    expect(frame.arrivals).toHaveLength(1);
    // The object settles before the loop, rather than teleporting back.
    const reset = dotAnswerObjectPose(mechanical, "carbon-dioxide", 9850);
    expect(reset.x).toBeLessThan(late.x);
    expect(() => dotAnswerObjectPose(mechanical, "sun", NaN)).toThrow();
  });

  it("rejects cross-object rotation, self-moves and off-stage mechanics", () => {
    expect(() => validateDotAnimatedAnswerPlan({
      ...mechanical,
      actions: [{
        ...mechanical.actions[0], toId: "plant",
      }, mechanical.actions[1]],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...mechanical,
      actions: [
        mechanical.actions[0],
        { ...mechanical.actions[1], toId: "carbon-dioxide" },
      ],
    })).toThrow();
    const invalid = {
      ...mechanical,
      actions: [
        mechanical.actions[0],
        {
          ...mechanical.actions[1],
          curve: [
            { x: 81, y: 203 },
            { x: 120, y: 200 },
            { x: 350, y: 180 },
            { x: 469, y: 180 },
          ],
        },
      ],
    };
    expect(() => compileDotAnimatedAnswer(invalid)).toThrow(
      "Moving DOT object leaves bounded stage",
    );
  });

  it("renders mechanical object poses in one DOT Canvas without network code", () => {
    const painter = source("lib/dotAnimatedAnswerPainter.ts");
    const schema = source("lib/dotAliveGeminiAnimationSchema.ts");
    const prompt = source("lib/dotAliveGeminiAnimation.ts");
    expect(painter).toContain("dotAnswerObjectPose(");
    expect(painter).toContain("px * cos - py * sin");
    expect(schema).toContain('"move", "rotate"');
    expect(prompt).toContain("For mechanical processes");
    expect(painter).not.toContain("fetch(");
    expect(source("lib/dotAnimatedAnswerObjectMotion.ts"))
      .not.toContain("Math.random(");
  });
});
