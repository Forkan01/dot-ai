import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  validateDotAnimatedAnswerPlan, parseDotAnimatedAnswerJson,
} from "../lib/dotAnimatedAnswerTypes";
import {
  PHOTOSYNTHESIS_ANIMATED_ANSWER, resolveOfflineDotAnimatedAnswer,
} from "../lib/dotAnimatedAnswerFixtures";
import {
  compileDotAnimatedAnswer, sampleDotAnimatedAnswerFrame,
  pointOnDotCurve, dotAnswerObjectOpacity,
} from "../lib/dotAnimatedAnswerCompiler";

const plan = PHOTOSYNTHESIS_ANIMATED_ANSWER;
const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("DOT Alive C8B — direct animated answer, offline", () => {
  it("recognizes a curated photosynthesis question, never unrelated queries", () => {
    expect(resolveOfflineDotAnimatedAnswer("How does photosynthesis work?"))
      .toBe(plan);
    expect(resolveOfflineDotAnimatedAnswer("Explain photosynthesis"))
      .toBe(plan);
    for (const q of [
      "How does a rocket work?", "photosynthetic reactions",
      "What is a photovoltaic cell?", "What is the greenhouse effect?",
      "Please run a paid Gemini request",
    ]) expect(resolveOfflineDotAnimatedAnswer(q)).toBeNull();
  });

  it("accepts a detached versioned motion contract", () => {
    const validated = validateDotAnimatedAnswerPlan(plan);
    expect(validated).not.toBe(plan);
    expect(validated).toEqual(plan);
    expect(validated.format).toBe("dot-animated-answer");
    expect(validated.version).toBe(1);
    expect(validated.viewport).toEqual({ width: 480, height: 360 });
    expect(validated.objects.map(q => q.id)).toContain("plant");
    expect(validated.actions.map(q => q.kind)).toContain("flow");
    expect(validated.actions.map(q => q.kind)).toContain("release");
    expect(validated.actions.map(q => q.kind)).toContain("transform");
    const serialized = JSON.stringify(plan);
    // A model-transport-ready plan must pass our existing strict 32 KB gate.
    // Dense authored Bézier/ellipse vertices are quantized before validation;
    // the point compiler performs high-fidelity sampling after parsing.
    expect(serialized.length).toBeLessThanOrEqual(32000);
    expect(parseDotAnimatedAnswerJson(serialized)).toEqual(plan);
  });

  it("teaches named causal relationships in a bounded timeline", () => {
    expect(plan.objects.map(q => q.id)).toEqual([
      "sun", "plant", "soil", "water", "carbon-dioxide", "sugar", "oxygen",
    ]);
    expect(plan.actions.map(q => [q.fromId, q.toId])).toEqual([
      ["sun", "plant"], ["water", "plant"],
      ["carbon-dioxide", "plant"], ["plant", "sugar"],
      ["plant", "oxygen"],
    ]);
    for (const q of plan.actions) {
      expect(q.durationMs).toBeGreaterThan(500);
      expect(q.startMs + q.durationMs).toBeLessThanOrEqual(plan.durationMs);
      expect(q.caption.length).toBeGreaterThanOrEqual(8);
    }
    expect(plan.answer.toLowerCase()).toContain("sugars");
  });

  it("rejects script-like text, extra fields, wrong versions and malformed JSON", () => {
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, html: "<script>alert(1)</script>",
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, version: 2,
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, question: "<svg onload=evil() />",
    })).toThrow();
    expect(() => parseDotAnimatedAnswerJson("not json")).toThrow();
    expect(() => parseDotAnimatedAnswerJson("{ invalid }")).toThrow();
  });

  it("rejects unknown action refs, unsupported kinds and invalid timings", () => {
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan,
      actions: [{ ...plan.actions[0], toId: "missing" }, ...plan.actions.slice(1)],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan,
      actions: [{ ...plan.actions[0], kind: "execute-js" }, ...plan.actions.slice(1)],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan,
      actions: [{ ...plan.actions[0], durationMs: 100000 }, ...plan.actions.slice(1)],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan,
      actions: [{ ...plan.actions[0], particleCount: 9000 }, ...plan.actions.slice(1)],
    })).toThrow();
  });

  it("rejects out-of-viewport geometry and nonfinite positions", () => {
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, objects: [
        { ...plan.objects[0], anchor: { x: 10000, y: 7 } },
        ...plan.objects.slice(1),
      ],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, actions: [
        { ...plan.actions[0], curve: [{ x: NaN, y: 1 }, ...plan.actions[0].curve.slice(1)] },
        ...plan.actions.slice(1),
      ],
    })).toThrow();
  });

  it("rejects incomplete polygons, duplicate IDs and excess geometry", () => {
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, objects: [plan.objects[0], plan.objects[0], ...plan.objects.slice(2)],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, objects: [
        { ...plan.objects[0], paths: [{ id: "injected", role: "contour",
          closed: true, points: [{x:2,y:2},{x:3,y:3}] }] },
        ...plan.objects.slice(1),
      ],
    })).toThrow();
    expect(() => validateDotAnimatedAnswerPlan({
      ...plan, objects: [...plan.objects, ...plan.objects, ...plan.objects],
    })).toThrow();
  });

  it("compiles semantic silhouettes to bounded, finite DOT point targets", () => {
    const scene = compileDotAnimatedAnswer(plan);
    expect(scene.readOnly).toBe(true);
    expect(scene.providerRequests).toBe(0);
    expect(scene.dotCount).toBeGreaterThan(250);
    expect(scene.dotCount).toBeLessThanOrEqual(3600);
    expect(scene.points.map(q => q.objectId)).toContain("plant");
    expect(scene.points.some(q => q.role === "fill")).toBe(true);
    expect(scene.points.every(q => Number.isFinite(q.x) &&
      Number.isFinite(q.y) && q.x >= 0 && q.x <= 480 &&
      q.y >= 0 && q.y <= 360)).toBe(true);
  });

  it("samples deterministic directional particles within viewport", () => {
    const scene = compileDotAnimatedAnswer(plan);
    const times = [0, 1600, 3200, 4500, 6500, 7600,
      9200, 10600, 12000, 14000, 15700];
    for (const t of times) {
      const a = sampleDotAnimatedAnswerFrame(scene, t);
      expect(a).toEqual(sampleDotAnimatedAnswerFrame(scene, t));
      expect(a.elapsedMs).toBe(t);
      expect(a.caption.length).toBeGreaterThan(7);
      for (const q of a.particles) {
        expect(q.x).toBeGreaterThanOrEqual(0);
        expect(q.x).toBeLessThanOrEqual(480);
        expect(q.y).toBeGreaterThanOrEqual(0);
        expect(q.y).toBeLessThanOrEqual(360);
        expect(q.opacity).toBeGreaterThanOrEqual(0);
        expect(q.opacity).toBeLessThanOrEqual(1);
      }
    }
    expect(sampleDotAnimatedAnswerFrame(scene, 3000).actionId).toBe("sunlight");
    expect(sampleDotAnimatedAnswerFrame(scene, 5000).actionId).toBe("water-uptake");
    expect(sampleDotAnimatedAnswerFrame(scene, 8600).actionId).toBe("carbon-intake");
    expect(sampleDotAnimatedAnswerFrame(scene, 11100).actionId).toBe("sugar-synthesis");
    expect(sampleDotAnimatedAnswerFrame(scene, 14600).actionId).toBe("oxygen-release");
  });

  it("uses cubic curves, deterministic loop and rejects unsafe timestamps", () => {
    const scene = compileDotAnimatedAnswer(plan);
    for (const action of plan.actions) {
      expect(pointOnDotCurve(action.curve, 0)).toEqual(action.curve[0]);
      expect(pointOnDotCurve(action.curve, 1)).toEqual(action.curve[3]);
    }
    expect(sampleDotAnimatedAnswerFrame(scene, plan.durationMs).elapsedMs).toBe(0);
    expect(() => sampleDotAnimatedAnswerFrame(scene, -1)).toThrow();
    expect(() => pointOnDotCurve(plan.actions[0].curve, NaN)).toThrow();
  });

  it("reveals sugars and oxygen when their causal actions begin", () => {
    expect(dotAnswerObjectOpacity(plan, "sugar", 800)).toBe(0);
    expect(dotAnswerObjectOpacity(plan, "oxygen", 800)).toBe(0);
    expect(dotAnswerObjectOpacity(plan, "sugar", 11000)).toBeGreaterThan(0);
    expect(dotAnswerObjectOpacity(plan, "oxygen", 14500)).toBeGreaterThan(0);
    expect(dotAnswerObjectOpacity(plan, "oxygen", 15900)).toBe(1);
    expect(dotAnswerObjectOpacity(plan, "plant", 800)).toBe(1);
  });

  it("wires one canvas and DOT transitions with no generation or review UI", () => {
    const canvas = source("components/DotAnimatedAnswerSession.tsx");
    const homepage = source("components/DotAlivePreview.tsx");
    expect(canvas).toContain('from "@/lib/dotEngine"');
    expect(canvas).toContain('from "@/lib/dotTransition"');
    expect(canvas).toContain("beginDotTransition(");
    expect(canvas).toContain("updateDotTransition(");
    expect(canvas).toContain("new ResizeObserver(");
    expect(canvas).toContain("prefers-reduced-motion: reduce");
    expect(canvas).toContain("visibilitychange");
    expect(canvas).toContain('"Pause DOT animation"');
    expect(canvas).toContain('"Replay DOT animation"');
    expect(canvas).not.toContain("fetch(");
    expect(canvas).not.toContain("<svg");
    expect(canvas).not.toContain("<img");
    expect(homepage).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(homepage).toContain("<DotAnimatedAnswerSession");
    expect(homepage).not.toContain("requestDotAliveAiVisual(");
    expect(homepage).not.toContain('name="learning-view"');
    expect(homepage).not.toContain("<DotAliveAiReviewSession");
  });
});
