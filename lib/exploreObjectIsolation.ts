import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { SceneDotGroup } from "@/lib/multiObjectScenes";
import type { Dot } from "@/lib/dotEngine";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";

export interface ExploreObjectIsolationCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dimOpacity: 0.16;
  readonly maxDots: 8192;
}

/** Supports frozen live input without weakening existing editor group types. */
export type ExploreIsolationLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;

const CUE_KEYS = ["lessonId", "stepId", "objectId", "dimOpacity", "maxDots"] as const;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

function validatedCue(cue: ExploreObjectIsolationCueV1): ExploreObjectIsolationCueV1 {
  if (cue === null || typeof cue !== "object" || Array.isArray(cue)) {
    throw new RangeError("Solo View requires an authored object cue");
  }
  const c = cue as unknown as Record<string, unknown>;
  if (Object.keys(c).length !== CUE_KEYS.length ||
      Object.keys(c).some(key => !CUE_KEYS.includes(key as typeof CUE_KEYS[number])) ||
      typeof c.lessonId !== "string" || !SAFE_ID.test(c.lessonId) ||
      typeof c.stepId !== "string" || !SAFE_ID.test(c.stepId) ||
      typeof c.objectId !== "string" || !SAFE_ID.test(c.objectId) ||
      c.dimOpacity !== 0.16 || c.maxDots !== 8192) {
    throw new RangeError("Invalid or forged Solo View cue");
  }
  return {
    lessonId: c.lessonId, stepId: c.stepId, objectId: c.objectId,
    dimOpacity: 0.16, maxDots: 8192,
  };
}

/** Reuses accepted E3-A verification of teaching, current objects and viewport. */
export function createExploreObjectIsolationCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreObjectIsolationCueV1 | null {
  const trusted = createExploreGuidedInspectionIntent(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
  if (trusted === null) return null;
  return {
    lessonId: trusted.lessonId,
    stepId: trusted.stepId,
    objectId: trusted.objectId,
    dimOpacity: 0.16,
    maxDots: 8192,
  };
}

/**
 * Completely validates canonical scene/groups before creating any draw-only
 * opacity copies. Live groups, dots, IDs, targets and attributes are untouched.
 */
export function buildExploreObjectIsolationGroups(
  cue: ExploreObjectIsolationCueV1,
  liveObjects: readonly VisualObject[],
  liveGroups: readonly ExploreIsolationLiveGroup[]
): readonly SceneDotGroup[] {
  const trusted = validatedCue(cue);
  if (!Array.isArray(liveObjects) || !Array.isArray(liveGroups) ||
      liveObjects.length < 2 || liveObjects.length !== liveGroups.length) {
    throw new RangeError("Solo View requires matching live objects and particle groups");
  }
  const objectIds = new Set<string>();
  const dotIds = new Set<number>();
  const dotReferences = new Set<object>();
  let targetFound = false;
  let count = 0;

  for (let i = 0; i < liveObjects.length; i++) {
    const input = liveObjects[i];
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new RangeError("Invalid live Solo View object");
    }
    const object = createVisualObject(input);
    if (!SAFE_ID.test(object.id) || objectIds.has(object.id)) {
      throw new RangeError("Invalid or repeated Solo View object ID");
    }
    objectIds.add(object.id);
    if (object.id === trusted.objectId) targetFound = true;

    const group = liveGroups[i];
    if (!group || typeof group !== "object" || Array.isArray(group) ||
        group.objectId !== object.id || !Array.isArray(group.dots)) {
      throw new RangeError("Solo View DOT group must match authored object order");
    }
    count += group.dots.length;
    if (count > trusted.maxDots) {
      throw new RangeError("Solo View DOT group count exceeds safe limit");
    }
    for (const dot of group.dots) {
      if (!dot || typeof dot !== "object" || Array.isArray(dot) ||
          dotReferences.has(dot) || !Number.isSafeInteger(dot.id) || dot.id < 0 ||
          dotIds.has(dot.id) ||
          !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
          !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
          !Number.isFinite(dot.radius) || dot.radius < 0 ||
          !Number.isFinite(dot.opacity) || dot.opacity < 0 || dot.opacity > 1) {
        throw new RangeError("Invalid or shared live DOT in Solo View");
      }
      dotIds.add(dot.id);
      dotReferences.add(dot);
    }
  }
  if (!targetFound) throw new RangeError("Isolated object does not exist in live scene");

  return liveGroups.map(group => {
    if (group.objectId === trusted.objectId) {
      // Deliberately preserve authoritative target references. The existing
      // renderer only reads the group; no writable reference escapes to edits.
      return group as SceneDotGroup;
    }
    return {
      objectId: group.objectId,
      dots: group.dots.map((dot: Readonly<Dot>) => ({
        id: dot.id, x: dot.x, y: dot.y,
        targetX: dot.targetX, targetY: dot.targetY,
        radius: dot.radius,
        opacity: Math.round(dot.opacity * trusted.dimOpacity * 1e6) / 1e6,
      })),
    };
  });
}
