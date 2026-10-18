import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";

export interface ExploreDotConstructionCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 1600;
  readonly maxDots: 8192;
}

export type ExploreConstructionLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;

export interface ExploreDotConstructionFrame {
  readonly objectId: string;
  readonly dots: readonly Dot[] | null;
  readonly visibleCount: number;
  readonly totalDots: number;
  readonly complete: boolean;
}

const CUE_KEYS = ["lessonId", "stepId", "objectId", "durationMs", "maxDots"] as const;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

function validateCue(input: ExploreDotConstructionCueV1): ExploreDotConstructionCueV1 {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("DOT construction requires an authored cue");
  }
  const value = input as unknown as Record<string, unknown>;
  if (Object.keys(value).length !== CUE_KEYS.length ||
      Object.keys(value).some(key => !CUE_KEYS.includes(key as typeof CUE_KEYS[number])) ||
      typeof value.lessonId !== "string" || !SAFE_ID.test(value.lessonId) ||
      typeof value.stepId !== "string" || !SAFE_ID.test(value.stepId) ||
      typeof value.objectId !== "string" || !SAFE_ID.test(value.objectId) ||
      value.durationMs !== 1600 || value.maxDots !== 8192) {
    throw new RangeError("Unsupported or forged DOT construction cue");
  }
  return {
    lessonId: value.lessonId,
    stepId: value.stepId,
    objectId: value.objectId,
    durationMs: 1600,
    maxDots: 8192,
  };
}

function finiteNonnegative(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(name + " must be finite and nonnegative");
  }
}

function validateGroup(
  group: ExploreConstructionLiveGroup,
  expectedObjectId: string,
  maxDots: number
): void {
  if (group === null || typeof group !== "object" || Array.isArray(group) ||
      group.objectId !== expectedObjectId || !Array.isArray(group.dots) ||
      group.dots.length > maxDots) {
    throw new RangeError("Invalid or unowned live DOT construction group");
  }
  const ids = new Set<number>();
  const references = new Set<object>();
  for (const dot of group.dots) {
    if (dot === null || typeof dot !== "object" || Array.isArray(dot) ||
        references.has(dot) || !Number.isSafeInteger(dot.id) || dot.id < 0 ||
        ids.has(dot.id) ||
        !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
        !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
        !Number.isFinite(dot.radius) || dot.radius < 0 ||
        !Number.isFinite(dot.opacity) || dot.opacity < 0 || dot.opacity > 1) {
      throw new RangeError("Invalid or repeated DOT particle in construction group");
    }
    references.add(dot);
    ids.add(dot.id);
  }
}

/** Validate authored lesson/objects using accepted E3-A inspection rules. */
export function createExploreDotConstructionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotConstructionCueV1 | null {
  const intent = createExploreGuidedInspectionIntent(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
  if (intent === null) return null;
  return {
    lessonId: intent.lessonId,
    stepId: intent.stepId,
    objectId: intent.objectId,
    durationMs: 1600,
    maxDots: 8192,
  };
}

/**
 * Detached display-only opacity mask of the current real particles.
 * Output always retains the original DOT group ordering and identities.
 */
export function sampleExploreDotConstruction(
  cue: ExploreDotConstructionCueV1,
  object: VisualObject,
  group: ExploreConstructionLiveGroup,
  startTimeMs: number,
  nowMs: number,
  reducedMotion = false
): ExploreDotConstructionFrame {
  const trusted = validateCue(cue);
  if (object === null || typeof object !== "object" || Array.isArray(object)) {
    throw new RangeError("Missing live DOT construction object");
  }
  const actual = createVisualObject(object);
  if (actual.id !== trusted.objectId) {
    throw new RangeError("Authored DOT construction object does not match live scene");
  }
  finiteNonnegative(startTimeMs, "Construction start");
  finiteNonnegative(nowMs, "Construction frame");
  if (typeof reducedMotion !== "boolean") {
    throw new RangeError("Reduced motion must be a boolean");
  }
  // Always validate, including on complete/reduced-motion/empty frames.
  validateGroup(group, trusted.objectId, trusted.maxDots);
  const totalDots = group.dots.length;
  const base = { objectId: trusted.objectId, totalDots };
  if (totalDots === 0 || reducedMotion || nowMs - startTimeMs >= trusted.durationMs) {
    return { ...base, dots: null, visibleCount: totalDots, complete: true };
  }
  if (nowMs < startTimeMs) {
    return { ...base, dots: null, visibleCount: 0, complete: false };
  }
  const progress = Math.max(0, Math.min(1, (nowMs - startTimeMs) / trusted.durationMs));
  const visibleCount = Math.max(1, Math.ceil(progress * totalDots));

  // Order by current pixel coordinates; source DOT array order is never changed.
  const sorted = group.dots.map((dot, index) => ({ dot, index }));
  sorted.sort((a, b) =>
    a.dot.x - b.dot.x || a.dot.y - b.dot.y || a.dot.id - b.dot.id
  );
  const visibleIndices = new Set(sorted.slice(0, visibleCount).map(item => item.index));
  const dots: Dot[] = group.dots.map((dot: Readonly<Dot>, index: number) => ({
    id: dot.id,
    x: dot.x,
    y: dot.y,
    targetX: dot.targetX,
    targetY: dot.targetY,
    radius: dot.radius,
    opacity: visibleIndices.has(index) ? dot.opacity : 0,
  }));
  return { ...base, dots, visibleCount, complete: false };
}
