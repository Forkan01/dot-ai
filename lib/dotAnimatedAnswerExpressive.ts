import {
  dotAnswerProductFormation, pointOnDotCurve,
} from "@/lib/dotAnimatedAnswerCompiler";
import type {
  DotAnimatedAnswerPlanV1, DotAnswerAction, DotAnswerPoint,
} from "@/lib/dotAnimatedAnswerTypes";

const clamp = (value: number, lo = 0, hi = 1) =>
  Math.max(lo, Math.min(hi, value));
const smooth = (t: number) => {
  const s = clamp(t);
  return s * s * (3 - 2 * s);
};

export interface DotProductPose {
  readonly formation: number;
  readonly shift: DotAnswerPoint;
  readonly labelOpacity: number;
  readonly label: string | null;
}

/**
 * Semantic product geometry remains authored in local coordinates. For
 * "release" actions, the assembled molecular DOTs move TOGETHER from the
 * leaf to their air destination rather than appearing as a loose cloud.
 * A transform/production action stays at the receiving leaf.
 *
 * Zero code execution, zero new provider calls, no random frame state.
 */
export function sampleDotProductPose(
  plan: DotAnimatedAnswerPlanV1, objectId: string, timeMs: number,
): DotProductPose {
  if (!Number.isFinite(timeMs) || timeMs < 0) {
    throw new RangeError("DOT product pose needs finite nonnegative time");
  }
  const product = plan.objects.find(obj => obj.id === objectId);
  const formation = dotAnswerProductFormation(plan, objectId, timeMs);
  if (!product || product.kind !== "product") {
    return { formation, shift: { x: 0, y: 0 }, labelOpacity: 0, label: null };
  }
  const action = plan.actions.find(q =>
    q.toId === product.id && (q.kind === "release" || q.kind === "transform"));
  if (!action) {
    return { formation: 0, shift: { x: 0, y: 0 }, labelOpacity: 0, label: null };
  }
  let shift: DotAnswerPoint = { x: 0, y: 0 };
  if (action.kind === "release") {
    const elapsed = clamp((timeMs - action.startMs) / action.durationMs);
    const travel = smooth((elapsed - .18) / .75);
    const center = pointOnDotCurve(action.curve, travel);
    const end = action.curve[3];
    shift = { x: center.x - end.x, y: center.y - end.y };
  }
  const label = product.id === "oxygen" ? "O₂"
    : product.id === "sugar" ? "Sugar" : product.label.slice(0, 20);
  return {
    formation, shift,
    labelOpacity: formation * smooth((formation - .58) / .40),
    label,
  };
}

/**
 * A soft fluid path normal offset helps distinguish energy, water and gases
 * from a rigid, mechanically spaced chain. Every trail stays tied to its
 * bounded, validated Bézier flow and returns exactly to its endpoints.
 */
export function sampleDotFluidPoint(
  action: DotAnswerAction, t: number,
  localTime: number, index: number,
): DotAnswerPoint {
  if (![t, localTime].every(Number.isFinite) ||
      !Number.isSafeInteger(index) || index < 0) {
    throw new RangeError("DOT fluid particle needs finite coordinates");
  }
  const u = clamp(t);
  const at = pointOnDotCurve(action.curve, u);
  // Preserve exact semantic anchors, including floating-point equality.
  if (u === 0 || u === 1) return at;
  const prev = pointOnDotCurve(action.curve, clamp(u - .002));
  const next = pointOnDotCurve(action.curve, clamp(u + .002));
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  const length = Math.hypot(dx, dy) || 1;
  const strength = action.kind === "release" ? 1.7
    : action.kind === "transform" ? 1.2 : 2.35;
  const drift = strength * Math.sin(
    10.5 * u - localTime * 2.2 + index * 1.27,
  ) * Math.sin(Math.PI * u);
  return {
    x: clamp(at.x - dy / length * drift, 0, 480),
    y: clamp(at.y + dx / length * drift, 0, 360),
  };
}
