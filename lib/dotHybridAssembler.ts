import {
  validateDotAnimatedAnswerPlan,
  type DotAnswerAction,
  type DotAnswerObject,
  type DotAnswerPath,
  type DotAnswerPoint,
  type DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import {
  compileDotAnimatedAnswer,
  type DotAnswerCompiledScene,
} from "@/lib/dotAnimatedAnswerCompiler";
import {
  dotWheelPaths, dotBrakeLeverPaths,
  dotBrakePadPaths, dotBrakeCablePaths,
} from "@/lib/dotAnimatedAnswerSemanticQuality";
import {
  validateDotHybridPlan,
  type DotHybridObject, type DotHybridProceduralPart,
  type DotHybridPlanV1,
} from "@/lib/dotHybridPlan";

type Pt = DotAnswerPoint;
const p = (x: number, y: number): Pt => ({
  x: Math.round(x * 100) / 100,
  y: Math.round(y * 100) / 100,
});
const path = (
  id: string, role: DotAnswerPath["role"],
  points: readonly Pt[], closed: boolean,
): DotAnswerPath => ({ id, role, closed, points });
const ring = (x: number, y: number, radius: number, count = 32): Pt[] =>
  Array.from({ length: count }, (_, i) => {
    const a = i * 2 * Math.PI / count;
    return p(x + radius * Math.cos(a), y + radius * Math.sin(a));
  });
const rotate = (pt: Pt, cx: number, cy: number, radians: number): Pt => {
  const dx = pt.x - cx, dy = pt.y - cy;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  return p(cx + dx * cos - dy * sin, cy + dx * sin + dy * cos);
};
const transformPaths = (
  paths: readonly DotAnswerPath[], center: Pt, scale: number,
): readonly DotAnswerPath[] => paths.map(q => ({
  ...q,
  points: q.points.map(pt =>
    p(center.x + (pt.x - center.x) * scale,
      center.y + (pt.y - center.y) * scale)),
}));

/** Gear with teeth, hub and internal structure; no hardcoded scene. */
function gearPaths(center: Pt): readonly DotAnswerPath[] {
  const outside = Array.from({ length: 48 }, (_, i) => {
    const angle = i * 2 * Math.PI / 48;
    const radius = i % 6 === 0 || i % 6 === 1 ? 36 : 30;
    return p(center.x + radius * Math.cos(angle),
      center.y + radius * Math.sin(angle));
  });
  return [
    path("toothed-rim", "contour", outside, true),
    path("inner-ring", "detail", ring(center.x, center.y, 22), true),
    path("gear-hub", "structure", ring(center.x, center.y, 7, 16), true),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = i * Math.PI / 3;
      return path("gear-spoke-" + i, "structure", [
        p(center.x + 8 * Math.cos(a), center.y + 8 * Math.sin(a)),
        p(center.x + 21 * Math.cos(a), center.y + 21 * Math.sin(a)),
      ], false);
    }),
  ];
}
/** Generic recognizable pointed leaf with midrib. */
function leafPaths(center: Pt): readonly DotAnswerPath[] {
  const upper = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return p(center.x - 27 + 54 * t,
      center.y - 13 * Math.sin(Math.PI * t));
  });
  const lower = Array.from({ length: 14 }, (_, i) => {
    const t = 1 - i / 13;
    return p(center.x - 27 + 54 * t,
      center.y + 13 * Math.sin(Math.PI * t));
  });
  return [
    path("leaf-outline", "contour", [...upper, ...lower], true),
    path("leaf-midrib", "structure", [
      p(center.x - 25, center.y), p(center.x, center.y),
      p(center.x + 25, center.y),
    ], false),
  ];
}
/** Reusable Sun face and eight rays. */
function sunPaths(center: Pt): readonly DotAnswerPath[] {
  return [
    path("sun-core", "contour", ring(center.x, center.y, 19, 28), true),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return path("sun-ray-" + i, "detail", [
        p(center.x + 24 * Math.cos(a), center.y + 24 * Math.sin(a)),
        p(center.x + 32 * Math.cos(a), center.y + 32 * Math.sin(a)),
      ], false);
    }),
  ];
}

function proceduralPaths(
  center: Pt, parts: readonly DotHybridProceduralPart[],
): readonly DotAnswerPath[] {
  return parts.map(part => {
    const cx = center.x + part.x, cy = center.y + part.y;
    const { width: w, height: h } = part;
    let points: readonly Pt[];
    let closed = false;
    if (part.shape === "ellipse") {
      closed = true;
      points = Array.from({ length: 24 }, (_, i) => {
        const a = 2 * Math.PI * i / 24;
        return p(cx + w / 2 * Math.cos(a), cy + h / 2 * Math.sin(a));
      });
    } else if (part.shape === "box") {
      closed = true;
      points = [
        p(cx - w / 2, cy - h / 2),
        p(cx + w / 2, cy - h / 2),
        p(cx + w / 2, cy + h / 2),
        p(cx - w / 2, cy + h / 2),
      ];
    } else if (part.shape === "segment") {
      points = [p(cx - w / 2, cy), p(cx + w / 2, cy)];
    } else {
      // Curved arch: useful for pipes, brackets, terrain, supports.
      points = Array.from({ length: 16 }, (_, i) => {
        const a = Math.PI * (1 + i / 15);
        return p(cx + w / 2 * Math.cos(a), cy + h / 2 * Math.sin(a));
      });
    }
    const radians = part.angle * Math.PI / 180;
    const transformed = points.map(pt => rotate(pt, cx, cy, radians));
    if (transformed.some(pt => pt.x < 0 || pt.x > 480 ||
        pt.y < 0 || pt.y > 360)) {
      throw new RangeError("Procedural DOT primitive leaves bounded stage");
    }
    return path(part.id, part.role, transformed, closed);
  });
}

function objectPaths(
  object: DotHybridObject, byId: Map<string, DotHybridObject>,
): readonly DotAnswerPath[] {
  const g = object.geometry;
  if (g.mode === "procedural") {
    return proceduralPaths(object.anchor, g.parts);
  }
  const c = object.anchor;
  if (g.template === "cable") {
    if (!g.sourceId || !g.targetId || g.scale !== 1) {
      throw new RangeError("Hybrid cable requires existing unscaled endpoints");
    }
    const from = byId.get(g.sourceId)?.anchor;
    const to = byId.get(g.targetId)?.anchor;
    if (!from || !to) throw new RangeError("Hybrid connector target missing");
    return dotBrakeCablePaths(from, to);
  }
  let result: readonly DotAnswerPath[];
  switch (g.template) {
    case "wheel": result = dotWheelPaths(c, 54); break;
    case "gear": result = gearPaths(c); break;
    case "leaf": result = leafPaths(c); break;
    case "sun": result = sunPaths(c); break;
    case "brake-lever": result = dotBrakeLeverPaths(c); break;
    case "brake-pad": result = dotBrakePadPaths(c); break;
    default: throw new RangeError("Unimplemented DOT hybrid template");
  }
  return transformPaths(result, c, g.scale);
}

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
    paths: objectPaths(obj, byId),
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
