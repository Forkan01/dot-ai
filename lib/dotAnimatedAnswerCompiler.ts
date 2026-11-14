import { resampleDotStroke } from "@/lib/dotVisualFidelity";
import {
  validateDotAnimatedAnswerPlan,
  type DotAnimatedAnswerPlanV1,
  type DotAnswerPoint,
  type DotAnswerAction,
  type DotAnswerObjectMotion,
} from "@/lib/dotAnimatedAnswerTypes";

export interface DotAnswerCompiledPoint extends DotAnswerPoint {
  readonly objectId: string;
  readonly color: string;
  readonly radius: number;
  readonly motion: DotAnswerObjectMotion;
  readonly role: "contour" | "structure" | "detail" | "fill";
}
export interface DotAnswerSceneBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}
export interface DotAnswerCompiledScene {
  readonly plan: DotAnimatedAnswerPlanV1;
  readonly bounds: DotAnswerSceneBounds;
  readonly points: readonly DotAnswerCompiledPoint[];
  readonly dotCount: number;
  readonly readOnly: true;
  readonly providerRequests: 0;
}
export interface DotAnswerFlowParticle extends DotAnswerPoint {
  readonly id: string;
  readonly kind: DotAnswerAction["kind"];
  readonly color: string;
  readonly radius: number;
  readonly opacity: number;
}
export interface DotAnswerArrival {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly strength: number;
  readonly actionId: string;
}
export interface DotAnswerFrame {
  readonly arrivals: readonly DotAnswerArrival[];
  readonly elapsedMs: number;
  readonly caption: string;
  readonly actionId: string | null;
  readonly progress: number;
  readonly particles: readonly DotAnswerFlowParticle[];
}

const clamp = (n: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, n));

function inside(q: DotAnswerPoint, shape: readonly DotAnswerPoint[]): boolean {
  let contains = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const a = shape[i], b = shape[j];
    if ((a.y > q.y) !== (b.y > q.y) &&
        q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) {
      contains = !contains;
    }
  }
  return contains;
}

/** Local, deterministic stippling of explicit closed contours, never blobs. */
function fillContour(
  shape: readonly DotAnswerPoint[],
  color: string,
  objectId: string,
  motion: DotAnswerObjectMotion,
): DotAnswerCompiledPoint[] {
  const minX = Math.max(0, Math.min(...shape.map(q => q.x)));
  const maxX = Math.min(480, Math.max(...shape.map(q => q.x)));
  const minY = Math.max(0, Math.min(...shape.map(q => q.y)));
  const maxY = Math.min(360, Math.max(...shape.map(q => q.y)));
  const dots: DotAnswerCompiledPoint[] = [];
  // Grid offsets are fixed so redraws/replays have identical DOT identities.
  // Dense but bounded interior DOT masks. The fish-like light styling is
  // applied in the renderer; these coordinates remain stable across frames.
  const spacing = objectId === "plant" ? 4.7 : 5.5;
  for (let y = minY + 3; y < maxY - 3; y += spacing) {
    for (let x = minX + 3; x < maxX - 3; x += spacing) {
      if (!inside({ x, y }, shape)) continue;
      dots.push({
        x, y, objectId, color, motion, role: "fill", radius: 1.05,
      });
      if (dots.length >= 260) return dots;
    }
  }
  return dots;
}

/**
 * Reuse the AG semantic stroke sampler. Motion and geometry are compiled
 * once, bounded in the DOT design space; no model JavaScript or SVG markup.
 */
export function compileDotAnimatedAnswer(
  raw: unknown,
): DotAnswerCompiledScene {
  const plan = validateDotAnimatedAnswerPlan(raw);
  const points: DotAnswerCompiledPoint[] = [];
  for (const object of plan.objects) {
    for (const path of object.paths) {
      const spacing = path.role === "contour" ? 3.5 :
        path.role === "structure" ? 4.4 : 6.1;
      const sampled = resampleDotStroke({
        id: object.id + "-" + path.id,
        role: path.role,
        closed: path.closed,
        points: path.points,
      }, spacing);
      for (const q of sampled) {
        points.push({
          ...q,
          objectId: object.id,
          color: object.color,
          motion: object.motion,
          role: path.role,
          radius: path.role === "detail" ? 1.0 : 1.6,
        });
      }
      if (path.role === "contour" && path.closed &&
          path.id !== "tire-outline" && path.id !== "rim-outline") {
        // A wheel is a hollow rim, NOT a solid disk. Preserve open space
        // between its spokes while allowing ordinary closed shapes to fill.
        points.push(...fillContour(
          path.points, object.color, object.id, object.motion,
        ));
      }
      if (points.length > 3600) {
        throw new RangeError("Animated DOT scene exceeds GPU/CPU dot budget");
      }
    }
  }
  if (points.length < 120) {
    throw new RangeError("Animated DOT scene lacks meaningful particle geometry");
  }
  // Compute the *actual* visible learning scene, not the entire 480x360
  // design area. This lets desktop focus on the subject instead of giving
  // most of the screen to unused padding while preserving every action.
  const objectMotionExtents: DotAnswerPoint[] = [];
  for (const action of plan.actions) {
    if (action.kind !== "move" && action.kind !== "rotate") continue;
    const moving = points.filter(point => point.objectId === action.fromId);
    if (moving.length === 0) {
      throw new RangeError("Mechanical action has no compiled DOT points");
    }
    if (action.kind === "move") {
      // Translate only four bounding-box corners at each curve sample.
      // Rigid translation preserves extrema exactly; this avoids copying
      // thousands of DOT points per action into the global frame bounds.
      const xs = moving.map(q => q.x);
      const ys = moving.map(q => q.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      for (const progress of [0, .25, .5, .75, 1]) {
        const at = pointOnDotCurve(action.curve, progress);
        const dx = at.x - action.curve[0].x;
        const dy = at.y - action.curve[0].y;
        const shiftedBounds = [
          { x: minX + dx, y: minY + dy },
          { x: maxX + dx, y: maxY + dy },
        ];
        if (shiftedBounds.some(q =>
          q.x < 0 || q.x > 480 || q.y < 0 || q.y > 360)) {
          throw new RangeError("Moving DOT object leaves bounded stage");
        }
        objectMotionExtents.push(...shiftedBounds);
      }
    } else {
      const pivot = plan.objects.find(obj => obj.id === action.fromId)!.anchor;
      const radius = Math.max(...moving.map(q =>
        Math.hypot(q.x - pivot.x, q.y - pivot.y)));
      const extrema = [
        { x: pivot.x - radius, y: pivot.y },
        { x: pivot.x + radius, y: pivot.y },
        { x: pivot.x, y: pivot.y - radius },
        { x: pivot.x, y: pivot.y + radius },
      ];
      if (extrema.some(q => q.x < 0 || q.x > 480 ||
          q.y < 0 || q.y > 360)) {
        throw new RangeError("Rotating DOT object leaves bounded stage");
      }
      objectMotionExtents.push(...extrema);
    }
  }
  const all = [
    ...points,
    ...plan.actions.flatMap(action => action.curve),
    ...objectMotionExtents,
  ];
  const bounds = {
    minX: Math.max(0, Math.min(...all.map(q => q.x)) - 9),
    maxX: Math.min(480, Math.max(...all.map(q => q.x)) + 9),
    minY: Math.max(0, Math.min(...all.map(q => q.y)) - 10),
    maxY: Math.min(360, Math.max(...all.map(q => q.y)) + 10),
  };
  return {
    plan, points, bounds, dotCount: points.length,
    readOnly: true, providerRequests: 0,
  };
}

export function pointOnDotCurve(
  curve: DotAnswerAction["curve"],
  progress: number,
): DotAnswerPoint {
  if (!Number.isFinite(progress)) {
    throw new RangeError("DOT flow requires finite progress");
  }
  const t = clamp(progress, 0, 1), u = 1 - t;
  const [a, b, c, d] = curve;
  return {
    x: u ** 3 * a.x + 3 * u * u * t * b.x +
      3 * u * t * t * c.x + t ** 3 * d.x,
    y: u ** 3 * a.y + 3 * u * u * t * b.y +
      3 * u * t * t * c.y + t ** 3 * d.y,
  };
}

/**
 * Frame sampling is pure and frame-rate independent.
 * Every visible moving DOT belongs to a semantic action with a direction.
 */
export function sampleDotAnimatedAnswerFrame(
  scene: DotAnswerCompiledScene, ms: number,
): DotAnswerFrame {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError("DOT answer clock requires nonnegative finite time");
  }
  const elapsedMs = ms % scene.plan.durationMs;
  const active = scene.plan.actions.filter(action =>
    elapsedMs >= action.startMs &&
    elapsedMs < action.startMs + action.durationMs);
  const current = active[active.length - 1] ??
    [...scene.plan.actions].reverse().find(q =>
      elapsedMs >= q.startMs + q.durationMs);
  const particles: DotAnswerFlowParticle[] = [];
  const arrivals: DotAnswerArrival[] = [];
  for (const action of active) {
    const elapsed = (elapsedMs - action.startMs) / action.durationMs;
    // Mechanical actions move the actual DOT object, not a decorative
    // train of unrelated particles. They still own a narration caption.
    if (action.kind === "rotate") continue;
    // Arrival illumination makes the destination respond to a causal flow.
    // No particle teleportation or source-independent decorative flash.
    if (elapsed > .45) {
      const strength = clamp((elapsed - .45) / .34, 0, 1) *
        (1 - clamp((elapsed - .94) / .06, 0, 1));
      arrivals.push({
        x: action.curve[3].x, y: action.curve[3].y,
        color: action.color, strength,
        actionId: action.id,
      });
    }
    if (action.kind === "move") continue;
    for (let i = 0; i < action.particleCount; i++) {
      // Short staggered train of directional dots, never random jitter.
      const t = elapsed * 1.7 - i / (action.particleCount * 0.9);
      if (t < 0 || t > 1) continue;
      const at = pointOnDotCurve(action.curve, t);
      const opacity = clamp(Math.min(t * 7, (1 - t) * 7), 0, 1);
      particles.push({
        ...at,
        id: action.id + "-" + i,
        kind: action.kind,
        color: action.color,
        radius: 1.8 + 0.8 * (i % 3) / 2,
        opacity,
      });
    }
  }
  return {
    elapsedMs,
    caption: current?.caption ?? scene.plan.answer,
    actionId: active[active.length - 1]?.id ?? null,
    progress: elapsedMs / scene.plan.durationMs,
    particles, arrivals,
  };
}

/**
 * A product cannot exist before its causal synthesis/release action.
 * Its dots progressively converge into the authored shape as the
 * incoming material arrives. Return an eased formation fraction.
 */
export function dotAnswerProductFormation(
  plan: DotAnimatedAnswerPlanV1,
  objectId: string,
  timeMs: number,
): number {
  if (!Number.isFinite(timeMs) || timeMs < 0) {
    throw new RangeError("DOT product formation needs a finite timeline");
  }
  const object = plan.objects.find(q => q.id === objectId);
  if (!object) return 0;
  if (object.kind !== "product") return 1;
  const reveal = plan.actions.find(q =>
    q.toId === objectId && (q.kind === "transform" || q.kind === "release"));
  if (!reveal) return 0;
  // The visible product forms only as the traveling material reaches its
  // destination (late-midway through the action), not at action start.
  // A released molecule assembles at the leaf early enough to travel as
  // one intact DOT object. Sugars instead gather in place inside the leaf.
  const start = reveal.startMs +
    reveal.durationMs * (reveal.kind === "release" ? .29 : .40);
  const end = reveal.startMs +
    reveal.durationMs * (reveal.kind === "release" ? .72 : .78);
  const t = clamp((timeMs - start) / (end - start), 0, 1);
  // Let products dissolve into the atmosphere at the end of the repeated
  // explanation; jumping immediately from a finished molecule to nothing
  // on the next loop would break DOT Alive's visual continuity.
  const out = clamp((plan.durationMs - timeMs) / 440, 0, 1);
  const enter = t * t * (3 - 2 * t);
  const leave = out * out * (3 - 2 * out);
  return enter * leave;
}

/** Appearance opacity uses the same causal formation clock. */
export function dotAnswerObjectOpacity(
  plan: DotAnimatedAnswerPlanV1,
  objectId: string,
  timeMs: number,
): number {
  return dotAnswerProductFormation(plan, objectId, timeMs);
}
