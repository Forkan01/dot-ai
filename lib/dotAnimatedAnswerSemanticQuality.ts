import type {
  DotAnswerObject, DotAnswerPath, DotAnswerPoint, DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import { validateDotAnimatedAnswerPlan } from "@/lib/dotAnimatedAnswerTypes";
import {improveDotNeuralNetwork} from "@/lib/dotAnimatedAnswerNetworkPrimitives";
import {scoreDotAnimationVisualQuality} from "@/lib/dotAnimatedAnswerVisualScore";

/**
 * Reusable DOT object geometry. LLMs are good at naming parts and designing
 * actions, but do not reliably draw familiar mechanical silhouettes using
 * small coordinate arrays. These trusted deterministic templates turn
 * semantic wheel / lever / cable / pad objects into readable DOT shapes.
 * No SVG, model-supplied code, bitmap art, randomization or API calls.
 */
const p = (x: number, y: number): DotAnswerPoint => ({
  x: Math.round(x * 100) / 100,
  y: Math.round(y * 100) / 100,
});
const path = (
  id: string, role: DotAnswerPath["role"],
  points: readonly DotAnswerPoint[], closed = false,
): DotAnswerPath => ({ id, role, closed, points });

function ring(cx: number, cy: number, r: number, count = 36): DotAnswerPoint[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * 2 * i / count;
    return p(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
  });
}
const safeRadius = (cx: number, cy: number, preferred = 57): number =>
  Math.min(preferred, cx - 17, cy - 17, 480 - cx - 17, 360 - cy - 17);

/** Concentric tire and rim, hub and spokes are all real DOT targets. */
export function dotWheelPaths(
  center: DotAnswerPoint, preferredRadius = 57,
): readonly DotAnswerPath[] {
  const radius = safeRadius(center.x, center.y, preferredRadius);
  if (!Number.isFinite(radius) || radius < 38) {
    throw new RangeError("Wheel cannot be recognized at this canvas position");
  }
  const inner = radius * .79;
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI * 2 * i / 8;
    return path("spoke-" + i, "structure", [
      p(center.x + 8 * Math.cos(a), center.y + 8 * Math.sin(a)),
      p(center.x + (inner - 3) * Math.cos(a),
        center.y + (inner - 3) * Math.sin(a)),
    ]);
  });
  return [
    path("tire-outline", "contour", ring(center.x, center.y, radius, 36), true),
    path("rim-outline", "contour", ring(center.x, center.y, inner, 36), true),
    path("wheel-hub", "contour", ring(center.x, center.y, 8, 16), true),
    ...spokes,
  ];
}

export function dotBrakeLeverPaths(center: DotAnswerPoint): readonly DotAnswerPath[] {
  const { x, y } = center;
  return [
    path("lever-arm", "contour", [
      p(x - 25, y - 14), p(x - 17, y - 19), p(x + 10, y - 11),
      p(x + 22, y + 12), p(x + 18, y + 17), p(x + 12, y + 13),
      p(x + 2, y - 3), p(x - 22, y - 8),
    ], true),
    path("lever-pivot", "contour", ring(x - 17, y - 10, 5, 12), true),
    path("lever-housing", "structure", [
      p(x - 36, y - 17), p(x - 12, y - 17),
    ]),
  ];
}

export function dotBrakePadPaths(center: DotAnswerPoint): readonly DotAnswerPath[] {
  const { x, y } = center;
  return [
    path("pad-body", "contour", [
      p(x - 9, y - 17), p(x + 9, y - 17), p(x + 11, y - 12),
      p(x + 11, y + 13), p(x + 7, y + 18),
      p(x - 9, y + 18), p(x - 11, y + 13), p(x - 11, y - 12),
    ], true),
    path("pad-friction-face", "structure", [
      p(x + 11, y - 12), p(x + 11, y + 13),
    ]),
    path("pad-groove", "detail", [
      p(x - 4, y - 12), p(x - 4, y + 11),
    ]),
  ];
}

export function dotBrakeCablePaths(
  from: DotAnswerPoint, to: DotAnswerPoint,
): readonly DotAnswerPath[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 50 || Math.hypot(dx, dy) > 390) {
    throw new RangeError("Cable must connect a recognizable lever and brake pad");
  }
  return [
    path("tension-cable", "structure", [
      p(from.x + 12, from.y + 5),
      p(from.x + dx * .26, from.y + dy * .23 - 6),
      p(from.x + dx * .55, from.y + dy * .54 - 7),
      p(to.x - 8, to.y - 14),
    ]),
    path("cable-end", "detail", [
      p(to.x - 8, to.y - 14), p(to.x - 4, to.y - 9),
    ]),
  ];
}

export type BrakePart = "wheel" | "lever" | "cable" | "pad";

/**
 * Stable in-scene labels must never extend the tire below its own lowest
 * point: that space belongs to the fixed question/narration overlay.
 * The wheel label sits beside its *upper shoulder*; the other labels
 * remain adjacent to their semantic parts.
 */
export function dotBrakeLabelPlacement(
  obj: DotAnswerObject,
  part: BrakePart,
): DotAnswerPoint {
  const { x, y } = obj.anchor;
  if (part === "wheel") {
    const rim = obj.paths.find(q => q.id === "tire-outline");
    const radius = rim
      ? Math.max(...rim.points.map(q =>
          Math.hypot(q.x - x, q.y - y))) : 57;
    const side = x + radius + 24 <= 440
      ? x + radius + 24 : x - radius - 24;
    return p(
      Math.max(40, Math.min(440, side)),
      Math.max(22, y - radius - 16),
    );
  }
  return p(x, y + (part === "lever" ? 26 : part === "pad" ? 24 : 16));
}

export function brakePartOf(obj: DotAnswerObject): BrakePart | null {
  const name = (obj.id + " " + obj.label).toLowerCase();
  if (/\b(wheel|rim|tire|tyre)\b/.test(name)) return "wheel";
  if (/\b(lever|handle)\b/.test(name)) return "lever";
  if (/\b(cable|wire)\b/.test(name)) return "cable";
  if (/\b(pad|shoe)\b/.test(name)) return "pad";
  return null;
}
export function isBicycleBrakeQuestion(question: string): boolean {
  const value = question.toLowerCase();
  return /\b(bicycle|bike|cycle|cycling)\b/.test(value) &&
    /\b(brake|brakes|braking)\b/.test(value);
}

/**
 * A brake explanation cannot omit the wheel, pad, lever, or cable and
 * then claim friction is slowing a wheel. This fail-closed gate catches
 * precisely the valid-but-unrecognizable C8D output in the screenshots.
 *
 * Well-identified parts get standardized DOT mechanical geometry.
 * Unknown subjects keep their exact authored/model geometry.
 */
export function improveSemanticDotAnimation(
  input: DotAnimatedAnswerPlanV1,
): DotAnimatedAnswerPlanV1 {
  if (!isBicycleBrakeQuestion(input.question)) return input;
  // The current template is specifically a cable-actuated RIM brake.
  // A disc/hydraulic request needs a different visual mechanism; never
  // quietly substitute this rim template while claiming to explain it.
  if (/\b(disc|disk|hydraulic)\b/i.test(input.question)) {
    throw new RangeError("Requested brake mechanism lacks a verified DOT template");
  }
  const entries = input.objects.map(object => ({
    object, part: brakePartOf(object),
  }));
  const get = (part: BrakePart) =>
    entries.find(e => e.part === part)?.object;
  const wheel = get("wheel");
  const lever = get("lever");
  const cable = get("cable");
  const pad = get("pad");
  if (!wheel || !lever || !cable || !pad) {
    throw new RangeError("Brake animation missing essential visible mechanism parts");
  }
  const radius = safeRadius(wheel.anchor.x, wheel.anchor.y);
  if (radius < 38) {
    throw new RangeError("Wheel is too close to the edge to be readable");
  }
  const radial = Math.hypot(
    pad.anchor.x - wheel.anchor.x, pad.anchor.y - wheel.anchor.y,
  );
  if (radial < radius - 24 || radial > radius + 58) {
    throw new RangeError("Brake pad must be next to the wheel rim");
  }
  const padMove = input.actions.find(a =>
    a.kind === "move" && a.fromId === pad.id && a.toId === wheel.id);
  const turnsWheel = input.actions.some(a =>
    a.kind === "rotate" && a.fromId === wheel.id);
  const leverOperates = input.actions.some(a =>
    a.fromId === lever.id &&
    (a.kind === "move" || a.kind === "pulse" || a.kind === "flow"));
  const cableTransmits = input.actions.some(a =>
    a.fromId === cable.id || a.toId === cable.id);
  if (!padMove || !turnsWheel || !leverOperates || !cableTransmits) {
    throw new RangeError("Brake explanation needs lever, cable, pad contact and rotating wheel");
  }
  // Check physical direction: the pad must actually close the gap to the
  // rim. A model can label a move correctly while animating it away.
  const padDelta = {
    x: padMove.curve[3].x - padMove.curve[0].x,
    y: padMove.curve[3].y - padMove.curve[0].y,
  };
  const atContact = Math.hypot(
    pad.anchor.x + padDelta.x - wheel.anchor.x,
    pad.anchor.y + padDelta.y - wheel.anchor.y,
  );
  if (atContact > radial - 4 || Math.abs(atContact - radius) > 37) {
    throw new RangeError("Brake pad must visibly move toward the wheel rim");
  }
  const wheelPaths = dotWheelPaths(wheel.anchor, radius);
  const objects = input.objects.map(object => {
    if (object.id === wheel.id) {
      return { ...object, kind: "source" as const, motion: "still" as const,
        color: "#B8E2FA", paths: wheelPaths };
    }
    if (object.id === lever.id) {
      return {
        ...object, kind: "source" as const, motion: "still" as const,
        color: "#D1E5F2", paths: dotBrakeLeverPaths(lever.anchor),
      };
    }
    if (object.id === cable.id) {
      return {
        ...object, kind: "material" as const, motion: "still" as const,
        color: "#A0C7D9",
        paths: dotBrakeCablePaths(lever.anchor, pad.anchor),
      };
    }
    if (object.id === pad.id) {
      return {
        ...object, kind: "material" as const, motion: "still" as const,
        color: "#F06A66", paths: dotBrakePadPaths(pad.anchor),
      };
    }
    return object;
  });
  // Trust the exact-field validator again after deterministic enhancement.
  return validateDotAnimatedAnswerPlan({ ...input, objects });
}

/**
 * General low-cost geometric quality heuristic (NOT a scientific verifier).
 * Reject scenes made entirely of little triangles/lines, even when they
 * satisfy the schema. This does not guarantee recognizable visuals.
 */
export function assertGeneratedVisualQuality(
  plan: DotAnimatedAnswerPlanV1,
): DotAnimatedAnswerPlanV1 {
  // Build vetted reusable semantic components before geometric scoring.
  // No network request, no new model-supplied fields or unsafe fallback.
  const improved = improveDotNeuralNetwork(improveSemanticDotAnimation(plan));
  const silhouettes = improved.objects.filter(obj =>
    obj.paths.some(q => {
      if (!q.closed) return false;
      const xs = q.points.map(pt => pt.x), ys = q.points.map(pt => pt.y);
      return (Math.max(...xs) - Math.min(...xs)) >= 18 &&
        (Math.max(...ys) - Math.min(...ys)) >= 16;
    }),
  );
  if (silhouettes.length < 2) {
    throw new RangeError("DOT answer lacks two distinguishable objects");
  }
  const report = scoreDotAnimationVisualQuality(improved);
  if (!report.accepted) {
    throw new RangeError("DOT answer fails deterministic visual quality checks");
  }
  return improved;
}
