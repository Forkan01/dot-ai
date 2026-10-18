import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";
import { createVisualObject } from "@/lib/visualObjects";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";

export interface ExploreDotMotionCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 1200;
  readonly amplitudePx: 8;
}

export interface ExploreDotMotionSample {
  readonly objectId: string;
  readonly dots: readonly Dot[] | null;
  readonly complete: boolean;
}

const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CUE_KEYS = ["lessonId", "stepId", "objectId", "durationMs", "amplitudePx"] as const;
const MAX_VIEW_DOTS = 8192;

function validateCue(input: ExploreDotMotionCueV1): ExploreDotMotionCueV1 {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("DOT motion cue must be an authored object");
  }
  const value = input as unknown as Record<string, unknown>;
  if (Object.keys(value).length !== CUE_KEYS.length ||
      Object.keys(value).some((key) => !CUE_KEYS.includes(key as typeof CUE_KEYS[number])) ||
      typeof value.lessonId !== "string" ||
      typeof value.stepId !== "string" ||
      typeof value.objectId !== "string" ||
      !SAFE_ID.test(value.lessonId) ||
      !SAFE_ID.test(value.stepId) ||
      !SAFE_ID.test(value.objectId) ||
      value.durationMs !== 1200 || value.amplitudePx !== 8) {
    throw new RangeError("Unsupported or malformed DOT motion cue");
  }
  return {
    lessonId: value.lessonId,
    stepId: value.stepId,
    objectId: value.objectId,
    durationMs: 1200,
    amplitudePx: 8,
  };
}

function finiteNonnegative(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(name + " must be finite and nonnegative");
  }
}

function validateDots(dots: readonly Dot[]): void {
  if (!Array.isArray(dots) || dots.length > MAX_VIEW_DOTS) {
    throw new RangeError("Invalid or excessive DOT motion target group");
  }
  const seenIds = new Set<number>();
  const seenReferences = new Set<object>();
  for (const dot of dots) {
    if (dot === null || typeof dot !== "object" || Array.isArray(dot) ||
        seenReferences.has(dot) || !Number.isSafeInteger(dot.id) ||
        seenIds.has(dot.id) ||
        !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
        !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
        !Number.isFinite(dot.radius) || dot.radius < 0 ||
        !Number.isFinite(dot.opacity) || dot.opacity < 0 || dot.opacity > 1) {
      throw new RangeError("Invalid live DOT particle in motion target group");
    }
    seenReferences.add(dot);
    seenIds.add(dot.id);
  }
}

/** Return a pure bounded cue for an actual E3-A validated lesson object. */
export function createExploreDotMotionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotMotionCueV1 | null {
  const intent = createExploreGuidedInspectionIntent(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
  if (intent === null) return null;
  return {
    lessonId: intent.lessonId,
    stepId: intent.stepId,
    objectId: intent.objectId,
    durationMs: 1200,
    amplitudePx: 8,
  };
}

/**
 * Compute detached view-only dot positions from *current* live pixels.
 * The canonical DOT target group is never mutated, held or restored.
 */
export function sampleExploreDotMotion(
  cue: ExploreDotMotionCueV1,
  object: VisualObject,
  liveDots: readonly Dot[],
  width: number,
  height: number,
  startTimeMs: number,
  nowMs: number,
  reducedMotion = false
): ExploreDotMotionSample {
  const trusted = validateCue(cue);
  if (object === null || typeof object !== "object" || Array.isArray(object)) {
    throw new RangeError("DOT motion target must be a live visual object");
  }
  const liveObject = createVisualObject(object);
  if (liveObject.id !== trusted.objectId) {
    throw new RangeError("DOT motion cue target does not match live object");
  }
  if (typeof width !== "number" || !Number.isFinite(width) || width <= 0 ||
      typeof height !== "number" || !Number.isFinite(height) || height <= 0) {
    throw new RangeError("DOT motion dimensions must be positive and finite");
  }
  finiteNonnegative(startTimeMs, "DOT motion start");
  finiteNonnegative(nowMs, "DOT motion sample");
  if (typeof reducedMotion !== "boolean") {
    throw new RangeError("Reduced-motion setting must be boolean");
  }
  // Validate every canonical input even for a zero displacement or
  // reduced-motion request: no malformed group is silently accepted.
  validateDots(liveDots);
  const elapsed = nowMs - startTimeMs;
  if (reducedMotion || elapsed >= trusted.durationMs) {
    return { objectId: trusted.objectId, dots: null, complete: true };
  }
  if (elapsed <= 0 || liveDots.length === 0) {
    return { objectId: trusted.objectId, dots: null, complete: false };
  }
  const progress = elapsed / trusted.durationMs;
  const distance = trusted.amplitudePx *
    Math.min(width / 800, height / 600) *
    Math.sin(2 * Math.PI * progress);
  if (Math.abs(distance) < 1e-10) {
    return { objectId: trusted.objectId, dots: null, complete: false };
  }
  const centerX = liveObject.position.x * width;
  const centerY = liveObject.position.y * height;
  if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) {
    throw new RangeError("DOT motion center is outside finite canvas geometry");
  }
  const detachedDots = liveDots.map((dot) => {
    const dx = dot.x - centerX;
    const dy = dot.y - centerY;
    const magnitude = Math.hypot(dx, dy);
    if (!Number.isFinite(magnitude)) {
      throw new RangeError("DOT motion radial distance must be finite");
    }
    const ux = magnitude === 0 ? 1 : dx / magnitude;
    const uy = magnitude === 0 ? 0 : dy / magnitude;
    return {
      id: dot.id,
      x: dot.x + ux * distance,
      y: dot.y + uy * distance,
      targetX: dot.targetX,
      targetY: dot.targetY,
      radius: dot.radius,
      opacity: dot.opacity,
    };
  });
  return { objectId: trusted.objectId, dots: detachedDots, complete: false };
}
