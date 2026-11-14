import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  assertGeneratedVisualQuality, brakePartOf,
  dotBrakeLabelPlacement, dotWheelPaths, improveSemanticDotAnimation,
  isBicycleBrakeQuestion,
} from "../lib/dotAnimatedAnswerSemanticQuality";
import { BICYCLE_RIM_BRAKES_OFFLINE_DEMO } from "../lib/dotBicycleBrakesOfflineDemo";
import {
  validateDotAnimatedAnswerPlan,
} from "../lib/dotAnimatedAnswerTypes";
import {
  compileDotAnimatedAnswer, sampleDotAnimatedAnswerFrame,
} from "../lib/dotAnimatedAnswerCompiler";
import { dotAnswerObjectPose } from "../lib/dotAnimatedAnswerObjectMotion";
import { handleDotAliveAnimationHttp } from "../lib/dotAliveAnimationHttp";
import { createDotAliveAiGate } from "../lib/dotAliveAiHttp";

const demo = BICYCLE_RIM_BRAKES_OFFLINE_DEMO;
const source = (file: string) =>
  readFileSync(resolve(process.cwd(), file), "utf8");

describe("DOT Alive C8D1 — recognizability before rendering", () => {
  it("compiles a complete, recognizably linked mechanical rim-brake reference", () => {
    // Contract guard: the previous 7300ms wheel action broke every
    // homepage import and prerender because actions must be <= 6000ms.
    for (const action of demo.actions) {
      expect(action.durationMs).toBeLessThanOrEqual(6000);
      expect(action.startMs + action.durationMs)
        .toBeLessThanOrEqual(demo.durationMs);
    }
    expect(validateDotAnimatedAnswerPlan(demo)).toEqual(demo);
    expect(demo.objects).toHaveLength(6);
    const names = demo.objects.map(o => o.label);
    expect(names).toContain("Wheel");
    expect(names).toContain("Brake lever");
    expect(names).toContain("Brake cable");
    expect(names).toContain("Left brake pad");
    expect(names).toContain("Right brake pad");
    expect(demo.actions.map(a => a.kind)).toContain("rotate");
    expect(demo.actions.filter(a => a.kind === "move")).toHaveLength(3);
    expect(demo.actions.some(a => a.kind === "pulse")).toBe(true);
    const scene = compileDotAnimatedAnswer(demo);
    expect(scene.dotCount).toBeGreaterThan(500);
    expect(scene.dotCount).toBeLessThanOrEqual(3600);
    expect(scene.bounds.minX).toBeGreaterThanOrEqual(0);
    expect(scene.bounds.maxX).toBeLessThanOrEqual(480);
    expect(assertGeneratedVisualQuality(demo).format).toBe("dot-animated-answer");
  });

  it("positions the wheel label above the tire rather than on the footer", () => {
    const wheel = demo.objects.find(o => o.id === "wheel");
    expect(wheel).toBeDefined();
    if (!wheel) throw new Error("Missing wheel");
    const label = dotBrakeLabelPlacement(wheel, "wheel");
    const rim = wheel.paths.find(q => q.id === "tire-outline");
    expect(rim).toBeDefined();
    if (!rim) throw new Error("Missing tire");
    const radius = Math.max(...rim.points.map(q =>
      Math.hypot(q.x - wheel.anchor.x, q.y - wheel.anchor.y)));
    expect(label.y).toBeLessThan(wheel.anchor.y - radius);
    expect(label.x).toBeGreaterThan(wheel.anchor.x + radius);
    expect(label.x).toBeLessThanOrEqual(440);
    expect(label.y).toBeGreaterThanOrEqual(22);
    expect(source("lib/dotAnimatedAnswerPainter.ts"))
      .toContain("dotBrakeLabelPlacement(obj, part)");
  });

  it("connects the brake cable to a split caliper and stops rotation as pads touch", () => {
    const cable = demo.objects.find(o => o.id === "brake-cable");
    const caliper = demo.objects.find(o => o.id === "brake-caliper");
    expect(cable).toBeDefined();
    expect(caliper).toBeDefined();
    if (!cable || !caliper) throw new Error("Missing brake mechanism");
    const cableEnd = cable.paths.find(q => q.id === "tension-cable")?.points.at(-1);
    expect(cableEnd).toBeDefined();
    if (!cableEnd) throw new Error("Missing cable end");
    expect(Math.hypot(
      cableEnd.x - caliper.anchor.x,
      cableEnd.y - caliper.anchor.y,
    )).toBeLessThan(24);
    expect(caliper.paths.some(q => q.id === "caliper-left-arm")).toBe(true);
    expect(caliper.paths.some(q => q.id === "caliper-right-arm")).toBe(true);
    const spin = demo.actions.find(q => q.id === "wheel-spins");
    const pads = demo.actions.filter(q => q.id.endsWith("pad-contacts-rim"));
    expect(spin).toBeDefined();
    expect(pads).toHaveLength(2);
    if (!spin) throw new Error("Missing rotation");
    const wheelStops = spin.startMs + spin.durationMs;
    const padContactsEnd = Math.max(
      ...pads.map(q => q.startMs + q.durationMs),
    );
    expect(Math.abs(wheelStops - padContactsEnd)).toBeLessThanOrEqual(100);
    const stopped = dotAnswerObjectPose(demo, "wheel", wheelStops);
    const after = dotAnswerObjectPose(demo, "wheel", wheelStops + 250);
    expect(after.rotation).toBeCloseTo(stopped.rotation, 7);
  });

  it("makes a hollow wheel, recognizable hub and real spokes, not a filled disk", () => {
    const wheel = demo.objects.find(o => o.id === "wheel");
    expect(wheel).toBeDefined();
    if (!wheel) throw Error("Wheel missing from offline demo");
    expect(brakePartOf(wheel)).toBe("wheel");
    expect(wheel.paths.find(p => p.id === "tire-outline")?.points.length)
      .toBeGreaterThanOrEqual(32);
    expect(wheel.paths.find(p => p.id === "rim-outline")?.points.length)
      .toBeGreaterThanOrEqual(32);
    expect(wheel.paths.filter(p => p.id.startsWith("spoke-")))
      .toHaveLength(8);
    const dots = compileDotAnimatedAnswer(demo)
      .points.filter(q => q.objectId === wheel.id);
    expect(dots.length).toBeGreaterThan(200);
    expect(dots.filter(q => q.role === "fill").length).toBeLessThan(80);
    expect(() => dotWheelPaths({ x: 12, y: 100 })).toThrow();
  });

  it("actually moves pads into the wheel while the wheel is braking", () => {
    const wheelBefore = dotAnswerObjectPose(demo, "wheel", 1000);
    const wheelAfter = dotAnswerObjectPose(demo, "wheel", 7000);
    expect(wheelAfter.rotation).toBeGreaterThan(wheelBefore.rotation);
    const leftBefore = dotAnswerObjectPose(demo, "left-brake-pad", 4700);
    const leftAfter = dotAnswerObjectPose(demo, "left-brake-pad", 6450);
    const rightBefore = dotAnswerObjectPose(demo, "right-brake-pad", 4700);
    const rightAfter = dotAnswerObjectPose(demo, "right-brake-pad", 6450);
    expect(leftAfter.x).toBeGreaterThan(leftBefore.x);
    expect(rightAfter.x).toBeLessThan(rightBefore.x);
    const frame = sampleDotAnimatedAnswerFrame(
      compileDotAnimatedAnswer(demo), 5800,
    );
    expect(frame.caption.toLowerCase()).toContain("friction");
  });

  it("rejects the screenshot-type failure: lever + cable + pad without wheel", () => {
    const mock = {
      ...demo,
      objects: demo.objects.filter(o => o.id !== "wheel"),
      actions: demo.actions.filter(a =>
        a.fromId !== "wheel" && a.toId !== "wheel"),
    };
    expect(() => validateDotAnimatedAnswerPlan(mock)).not.toThrow();
    expect(() => compileDotAnimatedAnswer(mock)).not.toThrow();
    expect(() => assertGeneratedVisualQuality(
      validateDotAnimatedAnswerPlan(mock),
    )).toThrow("missing essential visible mechanism");
  });

  it("repairs the wheel silhouette by semantic ID, not by trusting raw polygons", () => {
    const wrong = {
      ...demo,
      objects: demo.objects.map(o => o.id !== "wheel" ? o : {
        ...o, paths: [{
          id: "unhelpful-triangle", role: "contour" as const, closed: true,
          points: [{x: 300,y: 140},{x: 325,y: 155},{x: 300,y: 158}],
        }],
      }),
    };
    expect(() => validateDotAnimatedAnswerPlan(wrong)).not.toThrow();
    const polished = improveSemanticDotAnimation(
      validateDotAnimatedAnswerPlan(wrong),
    );
    const wheel = polished.objects.find(o => o.id === "wheel");
    expect(wheel?.paths.find(p => p.id === "tire-outline")).toBeDefined();
    expect(wheel?.paths.filter(p => p.id.startsWith("spoke-"))).toHaveLength(8);
    expect(() => compileDotAnimatedAnswer(polished)).not.toThrow();
  });

  it("rejects brake plans that omit friction, rotate no wheel or move pads away", () => {
    const noPadMotion = {
      ...demo,
      actions: demo.actions.filter(a => !a.fromId.includes("pad")),
    };
    expect(() => assertGeneratedVisualQuality(noPadMotion)).toThrow();
    const outward = {
      ...demo,
      actions: demo.actions.map(a =>
        a.id !== "left-pad-contacts-rim" ? a : {
          ...a, curve: [
            {x:233,y:194},{x:227,y:194},{x:212,y:194},{x:208,y:194},
          ] as typeof a.curve,
        }),
    };
    expect(() => assertGeneratedVisualQuality(outward)).toThrow(
      "visibly move toward",
    );
    const noLeverMotion = {
      ...demo,
      actions: demo.actions.filter(a => a.fromId !== "brake-lever"),
    };
    expect(() => assertGeneratedVisualQuality(noLeverMotion)).toThrow();
  });

  it("applies redacted visual rejection at the HTTP boundary without retry", async () => {
    const missingWheel = {
      ...demo,
      objects: demo.objects.filter(o => o.id !== "wheel"),
      actions: demo.actions.filter(a =>
        a.fromId !== "wheel" && a.toId !== "wheel"),
    };
    const generate = vi.fn(async () => missingWheel);
    const topic = "How do bicycle brakes work?";
    const req = new Request("http://127.0.0.1:3000/api/ai/alive/animate", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({topic}),
    });
    const res = await handleDotAliveAnimationHttp(req, {
      enabled: true, isDevelopment: true,
      apiKey: "mock-secret-not-a-real-key", model: "mock",
      generate: generate as unknown as typeof import("../lib/dotAliveGeminiAnimation").generateDotAliveGeminiAnimation,
      gate: createDotAliveAiGate(),
      now: () => 2000,
    });
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.code).toBe("dot-visual-quality-rejected");
    expect(JSON.stringify(body)).not.toContain("mock-secret");
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("preserves the approved offline photosynthesis and zero-cost sample UX", () => {
    const home = source("components/DotAlivePreview.tsx");
    const renderer = source("lib/dotAnimatedAnswerPainter.ts");
    const compiler = source("lib/dotAnimatedAnswerCompiler.ts");
    const adapter = source("lib/dotAliveGeminiAnimation.ts");
    expect(home).toContain("BICYCLE_RIM_BRAKES_OFFLINE_DEMO");
    expect(home).toContain("Bicycle rim brakes · Offline DOT reference");
    expect(home).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(home).toContain("requestDotAliveAnimatedAnswer(topic)");
    expect(renderer).toContain('part === "wheel" ? "Wheel / rim"');
    expect(renderer).toContain("isBicycleBrakeQuestion(scene.plan.question)");
    expect(compiler).toContain('path.id !== "tire-outline"');
    expect(adapter).toContain("assertGeneratedVisualQuality(plan)");
    expect(home).not.toContain("GEMINI_API_KEY");
    expect(home).not.toContain("fetch(");
  });

  it("does not overfit every educational topic to bicycle parts", () => {
    expect(isBicycleBrakeQuestion("How do bicycle brakes work?")).toBe(true);
    expect(isBicycleBrakeQuestion("How does photosynthesis work?")).toBe(false);
    expect(isBicycleBrakeQuestion("How do disk drives work?")).toBe(false);
    expect(() => assertGeneratedVisualQuality({
      ...demo, question: "How do bicycle hydraulic disc brakes work?",
    })).toThrow("lacks a verified DOT template");
    expect(isBicycleBrakeQuestion("What is the water cycle?")).toBe(false);
    expect(brakePartOf({
      id: "molecule", label: "Water molecule", kind: "material",
      color: "#ABCDEF", motion: "still", anchor: {x:50,y:50},
      paths: [{id:"line",role:"structure",closed:false,
        points:[{x:40,y:45},{x:55,y:55}]}],
    })).toBeNull();
  });
});
