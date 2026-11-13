import type {
  DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import { pointOnDotCurve } from "@/lib/dotAnimatedAnswerCompiler";

/**
 * Object-level DOT poses for mechanical, orbital, and illustrative motion.
 * Each semantic object's compiled particle targets remain intact; we only
 * apply bounded 2D translation/rotation at render time. No model-authored
 * code or direct unvalidated Canvas instructions.
 */
export interface DotAnswerObjectPose {
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

export function dotAnswerObjectPose(
  plan: DotAnimatedAnswerPlanV1,
  objectId: string,
  ms: number,
): DotAnswerObjectPose {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError("DOT mechanical pose requires finite nonnegative time");
  }
  if (!plan.objects.some(o => o.id === objectId)) {
    return { x: 0, y: 0, rotation: 0 };
  }
  let x = 0, y = 0, rotation = 0;
  for (const action of plan.actions) {
    if (action.fromId !== objectId ||
        (action.kind !== "move" && action.kind !== "rotate")) continue;
    const progress = ease((ms - action.startMs) / action.durationMs);
    if (action.kind === "rotate") {
      rotation += Math.PI * 2 * progress;
    } else {
      const at = pointOnDotCurve(action.curve, progress);
      x += at.x - action.curve[0].x;
      y += at.y - action.curve[0].y;
    }
  }
  // Keep a living scene seamless when narration loops. Translating objects
  // return smoothly to their source positions rather than teleporting when
  // the timeline clock wraps to zero. Rotation ends at full turns.
  const settle = ease((plan.durationMs - ms) / 560);
  return {
    x: x * settle,
    y: y * settle,
    // Whole-turn rotations end at their original orientation naturally,
    // so do not reverse-spin them during the loop-reset interval.
    rotation,
  };
}
