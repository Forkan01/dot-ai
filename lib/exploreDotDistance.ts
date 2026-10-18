import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";
import {
  createExploreParticleDrillDownCue,
  pickExploreLiveParticle,
  type ExploreParticleDrillDownCueV1,
} from "@/lib/exploreParticleDrillDown";

/** E3-G reuses the strictly validated E3-D authored object and real-dot cue. */
export type ExploreDotDistanceCueV1 = ExploreParticleDrillDownCueV1;

export type ExploreDotDistanceLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;

export interface ExploreDotDistanceV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly firstDotId: number;
  readonly secondDotId: number;
  readonly firstX: number;
  readonly firstY: number;
  readonly secondX: number;
  readonly secondY: number;
  readonly dx: number;
  readonly dy: number;
  readonly distancePx: number;
}

/**
 * Pure authored cue; E3-D already checks lesson, viewpoints, scene and
 * active real component. Overview remains validated and returns null.
 */
export function createExploreDotDistanceCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotDistanceCueV1 | null {
  return createExploreParticleDrillDownCue(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
}

/**
 * Report the current distance between two distinct actual live DOT IDs.
 * This never edits the canonical scene and never converts to physical units.
 */
export function measureExploreLiveDotPair(
  cue: ExploreDotDistanceCueV1,
  object: VisualObject,
  group: ExploreDotDistanceLiveGroup,
  firstDotId: number,
  secondDotId: number,
  width: number,
  height: number,
  cameraZoom: number
): ExploreDotDistanceV1 {
  // Reuse accepted E3-D validation of the entire group, authored five-field
  // cue, visual object, zoom, dimensions and every live particle. This probe
  // is discarded: it does not select any real dot or modify source state.
  pickExploreLiveParticle(
    cue, object, group, { x: -1e9, y: -1e9 }, width, height, cameraZoom
  );
  if (!Number.isSafeInteger(firstDotId) || firstDotId < 0 ||
      !Number.isSafeInteger(secondDotId) || secondDotId < 0 ||
      firstDotId === secondDotId) {
    throw new RangeError("Select two distinct safe real DOT particle IDs");
  }
  // The entire group was validated above; lookup by stable numeric ID, not
  // pointer order, array index, author-created placeholder or targetX/Y.
  const first = group.dots.find(dot => dot.id === firstDotId);
  const second = group.dots.find(dot => dot.id === secondDotId);
  if (!first || !second) {
    throw new RangeError("One or both DOT particles are absent from the live group");
  }
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distancePx = Math.hypot(dx, dy);
  if (!Number.isFinite(dx) || !Number.isFinite(dy) ||
      !Number.isFinite(distancePx)) {
    throw new RangeError("DOT distance overflowed finite canvas coordinates");
  }
  return {
    lessonId: cue.lessonId, stepId: cue.stepId, objectId: cue.objectId,
    firstDotId, secondDotId,
    firstX: first.x, firstY: first.y,
    secondX: second.x, secondY: second.y,
    dx, dy, distancePx,
  };
}
