import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  DOT_HYBRID_TEMPLATES, DOT_HYBRID_PRIMITIVES,
  validateDotHybridPlan, parseDotHybridPlanJson,
} from "../lib/dotHybridPlan";
import { assembleDotHybridScene } from "../lib/dotHybridAssembler";
import {
  buildDotHybridPulleyDemo, DOT_HYBRID_PULLEY_PLAN,
} from "../lib/dotHybridPulleyDemo";
import { sampleDotAnimatedAnswerFrame } from "../lib/dotAnimatedAnswerCompiler";
import { dotAnswerObjectPose } from "../lib/dotAnimatedAnswerObjectMotion";

const raw = () => JSON.parse(JSON.stringify(DOT_HYBRID_PULLEY_PLAN)) as Record<string, unknown>;
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("DOT Hybrid Engine H1 — provider-independent scene construction", () => {
  it("offers a bounded reusable object and procedural vocabulary", () => {
    expect(DOT_HYBRID_TEMPLATES).toEqual([
      "wheel", "gear", "leaf", "sun", "brake-lever", "brake-pad", "cable",
    ]);
    expect(DOT_HYBRID_PRIMITIVES).toEqual([
      "ellipse", "box", "segment", "arc",
    ]);
    expect(DOT_HYBRID_TEMPLATES).not.toContain("freehand-javascript");
  });

  it("validates and detaches a compact semantic plan instead of coordinate arrays", () => {
    const plan = validateDotHybridPlan(DOT_HYBRID_PULLEY_PLAN);
    expect(plan).not.toBe(DOT_HYBRID_PULLEY_PLAN);
    expect(plan).toEqual(DOT_HYBRID_PULLEY_PLAN);
    expect(plan.format).toBe("dot-hybrid-plan");
    expect(plan.version).toBe(1);
    expect(plan.objects).toHaveLength(4);
    expect(plan.actions).toHaveLength(3);
    const serialized = JSON.stringify(plan);
    expect(serialized.length).toBeLessThan(3500);
    expect(parseDotHybridPlanJson(serialized)).toEqual(plan);
  });

  it("constructs a renderable DOT scene from templates and procedures", () => {
    const result = assembleDotHybridScene(DOT_HYBRID_PULLEY_PLAN);
    expect(result.readOnly).toBe(true);
    expect(result.providerRequests).toBe(0);
    expect(result.animation.format).toBe("dot-animated-answer");
    expect(result.animation.viewport).toEqual({width:480,height:360});
    expect(result.compiled.dotCount).toBeGreaterThan(120);
    expect(result.compiled.dotCount).toBeLessThanOrEqual(3600);
    expect(result.compiled.points.every(q =>
      Number.isFinite(q.x) && Number.isFinite(q.y) &&
      q.x >= 0 && q.x <= 480 && q.y >= 0 && q.y <= 360)).toBe(true);
    expect(result.animation.objects.find(q => q.id === "pulley-wheel")
      ?.paths.some(q => q.id === "spoke-4")).toBe(true);
    expect(result.animation.objects.find(q => q.id === "upper-support")
      ?.paths.some(q => q.id === "support-beam")).toBe(true);
    expect(result.animation.objects.find(q => q.id === "lift-rope")
      ?.paths.some(q => q.id === "tension-cable")).toBe(true);
    expect(result.animation.objects.find(q => q.id === "crate")
      ?.paths.some(q => q.id === "crate-body")).toBe(true);
    expect(buildDotHybridPulleyDemo()).toEqual(result.animation);
  });

  it("derives stable semantic action paths without asking AI for Bezier points", () => {
    const a = assembleDotHybridScene(DOT_HYBRID_PULLEY_PLAN);
    const b = assembleDotHybridScene(DOT_HYBRID_PULLEY_PLAN);
    expect(a).toEqual(b);
    expect(a.animation.actions.map(q => q.kind)).toEqual(["flow", "rotate", "move"]);
    const move = a.animation.actions.find(q => q.kind === "move");
    expect(move?.fromId).toBe("crate");
    expect(move?.toId).toBe("upper-support");
    const before = dotAnswerObjectPose(a.animation, "crate", 5500);
    const after = dotAnswerObjectPose(a.animation, "crate", 8600);
    expect(after.y).toBeLessThan(before.y);
    expect(sampleDotAnimatedAnswerFrame(a.compiled, 6800).actionId)
      .toBe("crate-rises");
  });

  it("rejects invented geometry IDs, model markup and extra keys", () => {
    const unknown = raw();
    const objects = unknown.objects as Record<string, unknown>[];
    (objects[0].geometry as Record<string, unknown>).template = "injected-sprite";
    expect(() => validateDotHybridPlan(unknown)).toThrow("unknown capability");
    const extra = raw();
    extra.eval = "malicious-string";
    expect(() => validateDotHybridPlan(extra)).toThrow("unknown or missing");
    const tags = raw();
    tags.question = "<svg onload=evil()>";
    expect(() => validateDotHybridPlan(tags)).toThrow();
    expect(() => parseDotHybridPlanJson("not json")).toThrow();
    expect(() => parseDotHybridPlanJson("{ bad json }")).toThrow();
    expect(() => parseDotHybridPlanJson("x".repeat(16000))).toThrow();
  });

  it("rejects missing connector references and unknown semantic actions", () => {
    const missing = raw();
    const rope = (missing.objects as Record<string, unknown>[])[2];
    (rope.geometry as Record<string, unknown>).sourceId = "does-not-exist";
    expect(() => validateDotHybridPlan(missing)).toThrow("Connector");
    const same = raw();
    const cable = ((same.objects as Record<string, unknown>[])[2]
      .geometry as Record<string, unknown>);
    cable.targetId = "pulley-wheel";
    expect(() => validateDotHybridPlan(same)).toThrow("distinct");
    const badAction = raw();
    (badAction.actions as Record<string, unknown>[])[0].toId = "ghost";
    expect(() => validateDotHybridPlan(badAction)).toThrow("missing/duplicate");
  });

  it("rejects off-stage procedural geometry instead of clipping it", () => {
    const bad = raw();
    const support = (bad.objects as Record<string, unknown>[])[1];
    support.anchor = {x: 470, y: 5};
    expect(() => validateDotHybridPlan(bad)).not.toThrow();
    expect(() => assembleDotHybridScene(bad)).toThrow();
  });

  it("rejects invalid timings, oversized procedures and unsafe colors", () => {
    const invalid = raw();
    (invalid.actions as Record<string, unknown>[])[1].durationMs = 7000;
    expect(() => validateDotHybridPlan(invalid)).toThrow();
    const huge = raw();
    const crate = (huge.objects as Record<string, unknown>[])[3];
    (crate.geometry as Record<string, unknown>).parts =
      Array.from({length:20}, (_, i) => ({
        id:"shape-" + i, shape:"ellipse",role:"contour",
        x:0,y:0,width:20,height:20,angle:0,
      }));
    expect(() => validateDotHybridPlan(huge)).toThrow("budget");
    const unsafe = raw();
    (unsafe.objects as Record<string, unknown>[])[0].color = "url(http://x)";
    expect(() => validateDotHybridPlan(unsafe)).toThrow();
  });

  it("does not call providers or replace existing DOT learning paths", () => {
    const assembler = source("lib/dotHybridAssembler.ts");
    const types = source("lib/dotHybridPlan.ts");
    const fixture = source("lib/dotHybridPulleyDemo.ts");
    const homepage = source("components/DotAlivePreview.tsx");
    for (const code of [assembler, types, fixture]) {
      expect(code).not.toContain("fetch(");
      expect(code).not.toContain("Math.random(");
    }
    expect(assembler).toContain("compileDotAnimatedAnswer(animation)");
    expect(assembler).toContain("validateDotHybridPlan(raw)");
    expect(homepage).toContain("Hybrid pulley · Offline engine test");
    expect(homepage).toContain("buildDotHybridPulleyDemo()");
    expect(homepage).toContain("Bicycle rim brakes · Offline DOT reference");
    expect(homepage).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(homepage).toContain("requestDotAliveAnimatedAnswer(topic)");
    expect(fixture).not.toContain("buildDotHybridPulleyDemo();");
  });
});
