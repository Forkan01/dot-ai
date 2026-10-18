import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";

export interface ExploreDotEmphasisCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 960;
  readonly cycles: 2;
}

export interface ExploreDotEmphasisSample {
  readonly objectId: string;
  readonly color: string | null;
  readonly complete: boolean;
}

const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CUE_KEYS = ["lessonId", "stepId", "objectId", "durationMs", "cycles"] as const;
const START_COLOR = [255, 255, 255] as const;
const PEAK_COLOR = [34, 211, 238] as const;

function validatedCue(value: ExploreDotEmphasisCueV1): ExploreDotEmphasisCueV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("DOT emphasis cue must be an authored object");
  }
  const source = value as unknown as Record<string, unknown>;
  if (Object.keys(source).length !== CUE_KEYS.length ||
      Object.keys(source).some((key) => !CUE_KEYS.includes(key as typeof CUE_KEYS[number])) ||
      source.durationMs !== 960 || source.cycles !== 2 ||
      !SAFE_ID.test(source.lessonId as string) ||
      !SAFE_ID.test(source.stepId as string) ||
      !SAFE_ID.test(source.objectId as string) ||
      typeof source.lessonId !== "string" ||
      typeof source.stepId !== "string" ||
      typeof source.objectId !== "string") {
    throw new RangeError("Unsupported or malformed DOT emphasis cue");
  }
  return {
    lessonId: source.lessonId,
    stepId: source.stepId,
    objectId: source.objectId,
    durationMs: 960,
    cycles: 2,
  };
}

function clockValue(value: number, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(label + " must be a finite nonnegative timestamp");
  }
  return value;
}

/** Trusted E3-A preview supplies actual authored/live object identity. */
export function createExploreDotEmphasisCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotEmphasisCueV1 | null {
  const intent = createExploreGuidedInspectionIntent(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
  if (intent === null) return null;
  return {
    lessonId: intent.lessonId,
    stepId: intent.stepId,
    objectId: intent.objectId,
    durationMs: 960,
    cycles: 2,
  };
}

/**
 * Pure two-pulse color envelope over 960ms.
 * Returning null for the baseline preserves the renderer's default color.
 * Never mutates particles, scene objects, selection or camera transforms.
 */
export function sampleExploreDotEmphasis(
  cue: ExploreDotEmphasisCueV1,
  startTimeMs: number,
  nowMs: number,
  reducedMotion = false
): ExploreDotEmphasisSample {
  const trusted = validatedCue(cue);
  const start = clockValue(startTimeMs, "DOT emphasis start");
  const now = clockValue(nowMs, "DOT emphasis sample");
  if (typeof reducedMotion !== "boolean") {
    throw new RangeError("Reduced-motion preference must be a boolean");
  }
  const elapsed = now - start;
  if (reducedMotion || elapsed >= trusted.durationMs) {
    return { objectId: trusted.objectId, color: null, complete: true };
  }
  if (elapsed <= 0) {
    return { objectId: trusted.objectId, color: null, complete: false };
  }

  const progress = elapsed / trusted.durationMs;
  const intensity = Math.sin(Math.PI * trusted.cycles * progress) ** 2;
  if (intensity < 1e-12) {
    return { objectId: trusted.objectId, color: null, complete: false };
  }
  const color = START_COLOR.map((startChannel, index) => {
    const destination = PEAK_COLOR[index];
    return Math.round(startChannel + (destination - startChannel) * intensity)
      .toString(16).padStart(2, "0").toUpperCase();
  }).join("");
  return { objectId: trusted.objectId, color: "#" + color, complete: false };
}
