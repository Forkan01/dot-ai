import type {
  DotAnimatedAnswerPlanV1, DotAnswerPoint,
} from "@/lib/dotAnimatedAnswerTypes";
import { validateDotAnimatedAnswerPlan } from "@/lib/dotAnimatedAnswerTypes";
import {
  dotBrakeLeverPaths, dotBrakePadPaths,
  dotBrakeCablePaths, dotWheelPaths,
} from "@/lib/dotAnimatedAnswerSemanticQuality";

/**
 * Curated rim-brake teaching reference for offline comparison and visual QA.
 * This is NOT a generated result: it proves the DOT engine can convey
 * recognizable parts and their causal mechanical motion without API calls.
 */
const p = (x: number, y: number): DotAnswerPoint => ({ x, y });
const wheel = p(327, 191), lever = p(83, 90);
const leftPad = p(233, 194), rightPad = p(422, 194);
const caliper = p(326, 106), cable = p(194, 90);
const curve = (
  a: DotAnswerPoint, b: DotAnswerPoint,
  c: DotAnswerPoint, d: DotAnswerPoint,
): readonly [DotAnswerPoint, DotAnswerPoint, DotAnswerPoint, DotAnswerPoint] =>
  [a, b, c, d];

const DEMO: DotAnimatedAnswerPlanV1 = {
  format: "dot-animated-answer",
  version: 1,
  id: "bicycle-rim-brakes-offline-reference",
  question: "How do bicycle brakes work?",
  answer: "Pulling the lever tightens the cable, moving two brake pads against the wheel rim. Friction slows the spinning wheel.",
  viewport: { width: 480, height: 360 },
  durationMs: 10000,
  objects: [
    {
      id: "wheel", label: "Wheel", kind: "source",
      motion: "still", color: "#B8E2FA", anchor: wheel,
      paths: dotWheelPaths(wheel, 68),
    },
    {
      id: "brake-lever", label: "Brake lever", kind: "source",
      motion: "still", color: "#D1E5F2", anchor: lever,
      paths: dotBrakeLeverPaths(lever),
    },
    {
      id: "brake-cable", label: "Brake cable", kind: "material",
      motion: "still", color: "#A0C7D9", anchor: cable,
      paths: dotBrakeCablePaths(lever, caliper),
    },
    {
      id: "brake-caliper", label: "Brake caliper", kind: "environment",
      motion: "still", color: "#87B6C8", anchor: caliper,
      paths: [
        {
          id: "caliper-left-arm", role: "structure", closed: false,
          points: [
            p(326, 107), p(293, 115), p(260, 139),
            p(242, 168), p(232, 186),
          ],
        },
        {
          id: "caliper-right-arm", role: "structure", closed: false,
          points: [
            p(326, 107), p(361, 116), p(395, 141),
            p(414, 170), p(423, 186),
          ],
        },
        {
          id: "caliper-pivot", role: "contour", closed: true,
          points: [
            p(321, 105), p(324, 100), p(330, 100),
            p(334, 105), p(331, 111), p(325, 111),
          ],
        },
      ],
    },
    {
      id: "left-brake-pad", label: "Left brake pad", kind: "material",
      motion: "still", color: "#F06A66", anchor: leftPad,
      paths: dotBrakePadPaths(leftPad),
    },
    {
      id: "right-brake-pad", label: "Right brake pad", kind: "material",
      motion: "still", color: "#F06A66", anchor: rightPad,
      paths: dotBrakePadPaths(rightPad),
    },
  ],
  actions: [
    {
      id: "wheel-spins", kind: "rotate", fromId: "wheel", toId: "wheel",
      startMs: 1000, durationMs: 5400, particleCount: 6,
      color: "#B8E2FA",
      caption: "The wheel spins freely before the rider applies the brake.",
      curve: curve(wheel, wheel, wheel, wheel),
    },
    {
      id: "pull-lever", kind: "move",
      fromId: "brake-lever", toId: "brake-cable",
      startMs: 2200, durationMs: 1100, particleCount: 6,
      color: "#D1E5F2",
      caption: "Pulling the lever tensions the brake cable.",
      curve: curve(lever, p(86, 94), p(92, 99), p(92, 104)),
    },
    {
      id: "cable-transmits", kind: "pulse",
      fromId: "brake-cable", toId: "brake-caliper",
      startMs: 3400, durationMs: 1200, particleCount: 10,
      color: "#B8EEFF",
      caption: "The cable transmits the pull to the brake caliper.",
      curve: curve(
        p(95, 95), p(161, 89), p(245, 91), p(326, 106),
      ),
    },
    {
      id: "left-pad-contacts-rim", kind: "move",
      fromId: "left-brake-pad", toId: "wheel",
      startMs: 4750, durationMs: 1600, particleCount: 6,
      color: "#F06A66",
      caption: "Both brake pads squeeze the rim; friction slows the wheel.",
      curve: curve(
        leftPad, p(239, 194), p(249, 194), p(249, 194),
      ),
    },
    {
      id: "right-pad-contacts-rim", kind: "move",
      fromId: "right-brake-pad", toId: "wheel",
      startMs: 4750, durationMs: 1600, particleCount: 6,
      color: "#F06A66",
      caption: "Both brake pads squeeze the rim; friction slows the wheel.",
      curve: curve(
        rightPad, p(416, 194), p(406, 194), p(406, 194),
      ),
    },
  ],
};

export const BICYCLE_RIM_BRAKES_OFFLINE_DEMO =
  validateDotAnimatedAnswerPlan(DEMO);
