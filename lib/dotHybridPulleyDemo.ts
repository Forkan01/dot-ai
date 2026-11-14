import {
  assembleDotHybridScene,
} from "@/lib/dotHybridAssembler";
import type {
  DotHybridGeometry, DotHybridPlanV1,
} from "@/lib/dotHybridPlan";
import type { DotAnimatedAnswerPlanV1 } from "@/lib/dotAnimatedAnswerTypes";

const template = (
  name: Extract<DotHybridGeometry, {mode:"template"}>["template"],
  scale = 1, sourceId: string | null = null,
  targetId: string | null = null,
): DotHybridGeometry => ({
  mode: "template", template: name, scale, sourceId, targetId,
});

/**
 * H1 visual QA only: declarative pulley example assembled without hand-
 * authored DOT vertices or Bézier controls. It demonstrates reusable
 * templates, a connector, procedural construction and semantic actions.
 *
 * Deliberately no assembly on module import: a malformed demo must never
 * break the homepage prerender (lesson learned from C8D1).
 */
export const DOT_HYBRID_PULLEY_PLAN: DotHybridPlanV1 = {
  format: "dot-hybrid-plan",
  version: 1,
  id: "hybrid-pulley-crate-offline",
  question: "How does a pulley lift a crate?",
  answer: "A rope passing over a pulley changes the direction of the pulling force, allowing a suspended crate to rise.",
  durationMs: 11000,
  objects: [
    {
      id: "pulley-wheel", label: "Pulley", kind: "source",
      motion: "still", color: "#A9E3FA", anchor: {x: 239,y: 124},
      geometry: template("wheel", .91),
    },
    {
      id: "upper-support", label: "Support", kind: "environment",
      motion: "still", color: "#7F9BA8", anchor: {x: 239,y: 51},
      geometry: {
        mode: "procedural",
        parts: [
          {
            id: "support-beam", shape: "box", role: "contour",
            x: 0, y: 0, width: 108, height: 13, angle: 0,
          },
          {
            id: "support-post", shape: "segment", role: "structure",
            x: 0, y: 28, width: 42, height: 8, angle: 90,
          },
        ],
      },
    },
    {
      id: "lift-rope", label: "Rope", kind: "material",
      motion: "still", color: "#B1C8D7", anchor: {x: 274,y: 192},
      geometry: template("cable", 1, "pulley-wheel", "crate"),
    },
    {
      id: "crate", label: "Crate", kind: "material",
      motion: "still", color: "#D9A86F", anchor: {x: 324,y: 260},
      geometry: {
        mode: "procedural",
        parts: [
          {
            id: "crate-body", shape: "box", role: "contour",
            x: 0, y: 0, width: 58, height: 52, angle: 0,
          },
          {
            id: "crate-strapping", shape: "segment", role: "structure",
            x: 0, y: 0, width: 52, height: 6, angle: 90,
          },
          {
            id: "crate-mark", shape: "segment", role: "detail",
            x: 0, y: 1, width: 48, height: 6, angle: 0,
          },
        ],
      },
    },
  ],
  actions: [
    {
      id: "rope-tension", kind: "flow",
      fromId: "pulley-wheel", toId: "lift-rope",
      startMs: 1200, durationMs: 2300,
      strength: .6,
      caption: "Pulling the rope creates tension around the pulley.",
    },
    {
      id: "pulley-turns", kind: "rotate",
      fromId: "pulley-wheel", toId: "pulley-wheel",
      startMs: 3250, durationMs: 4100,
      strength: .65,
      caption: "The pulley turns as the rope moves over its rim.",
    },
    {
      id: "crate-rises", kind: "move",
      fromId: "crate", toId: "upper-support",
      startMs: 5500, durationMs: 3100,
      strength: 1,
      caption: "The rope lifts the crate upward toward the support.",
    },
  ],
};

/** Only the user's explicit Samples click invokes the validation/assembly. */
export function buildDotHybridPulleyDemo(): DotAnimatedAnswerPlanV1 {
  return assembleDotHybridScene(DOT_HYBRID_PULLEY_PLAN).animation;
}
