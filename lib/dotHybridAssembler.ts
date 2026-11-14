import {
  validateDotAnimatedAnswerPlan,
  type DotAnswerAction,
  type DotAnswerObject,
  type DotAnswerPoint,
  type DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import {
  compileDotAnimatedAnswer,
  type DotAnswerCompiledScene,
} from "@/lib/dotAnimatedAnswerCompiler";
import { buildDotHybridObjectPaths } from "@/lib/dotHybridGeometry";
import {
  validateDotHybridPlan,
  type DotHybridObject, type DotHybridPlanV1,
} from "@/lib/dotHybridPlan";

type Pt = DotAnswerPoint;
const p = (x: number, y: number): Pt => ({
  x: Math.round(x * 100) / 100,
  y: Math.round(y * 100) / 100,
});

function buildAction(
  action: DotHybridPlanV1["actions"][number],
  byId: Map<string, DotHybridObject>,
): DotAnswerAction {
  const from = byId.get(action.fromId)!;
  const to = byId.get(action.toId)!;
  const a = from.anchor;
  const b = to.anchor;
  let control: [Pt, Pt, Pt, Pt];
  if (action.kind === "rotate" || (action.kind === "pulse" && a === b)) {
    control = [a, a, a, a];
  } else if (action.kind === "move") {
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) throw new RangeError("Hybrid move needs distinct centers");
    const amount = Math.min(length * .6, 5 + action.strength * 23);
    const end = p(a.x + dx / length * amount,
      a.y + dy / length * amount);
    control = [
      a, p(a.x + (end.x - a.x) * .33, a.y + (end.y - a.y) * .33),
      p(a.x + (end.x - a.x) * .67, a.y + (end.y - a.y) * .67),
      end,
    ];
  } else {
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const lift = length < 1 ? 0 : Math.min(12, action.strength * 12);
    const nx = length < 1 ? 0 : -dy / length;
    const ny = length < 1 ? 0 : dx / length;
    control = [
      a,
      p(a.x + dx / 3 + nx * lift, a.y + dy / 3 + ny * lift),
      p(a.x + dx * 2 / 3 + nx * lift, a.y + dy * 2 / 3 + ny * lift),
      b,
    ];
  }
  return {
    id: action.id,
    kind: action.kind,
    fromId: action.fromId,
    toId: action.toId,
    startMs: action.startMs,
    durationMs: action.durationMs,
    particleCount: Math.round(6 + action.strength * 12),
    color: action.kind === "release" ? to.color : from.color,
    caption: action.caption,
    curve: control,
  };
}

export interface DotHybridAssembledScene {
  readonly hybrid: DotHybridPlanV1;
  readonly animation: DotAnimatedAnswerPlanV1;
  readonly compiled: DotAnswerCompiledScene;
  readonly readOnly: true;
  readonly providerRequests: 0;
}

/**
 * H1 end-to-end: semantic plan -> trusted geometry -> existing DOT compiler.
 * No backend calls, React, canvas globals, random output or provider code.
 */
export function assembleDotHybridScene(raw: unknown): DotHybridAssembledScene {
  const hybrid = validateDotHybridPlan(raw);
  const byId = new Map(hybrid.objects.map(o => [o.id, o]));
  const objects: readonly DotAnswerObject[] = hybrid.objects.map(obj => ({
    id: obj.id, label: obj.label, kind: obj.kind,
    color: obj.color, motion: obj.motion,
    anchor: obj.anchor,
    paths: buildDotHybridObjectPaths(obj, byId),
  }));
  const actions = hybrid.actions.map(a => buildAction(a, byId));
  const animation = validateDotAnimatedAnswerPlan({
    format: "dot-animated-answer",
    version: 1, id: hybrid.id,
    question: hybrid.question, answer: hybrid.answer,
    viewport: { width: 480, height: 360 },
    durationMs: hybrid.durationMs,
    objects, actions,
  });
  const compiled = compileDotAnimatedAnswer(animation);
  return { hybrid, animation, compiled, readOnly: true, providerRequests: 0 };
}
