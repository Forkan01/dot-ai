import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";
import type { ExploreParticleDrillDownCueV1 } from "@/lib/exploreParticleDrillDown";

/** E3-G RED contract — separate measure mode reuses trusted E3-D cue. */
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

/** Intentionally inert until E3-G RED is verified by the user. */
export function createExploreDotDistanceCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotDistanceCueV1 | null {
  void sequence; void lesson; void viewpoints; void liveObjects;
  void stepIndex; void width; void height;
  throw new RangeError("E3-G RED placeholder: authored two-dot measurement cue not implemented");
}

/** Intentionally inert: no real DOT groups or renderer behavior modified. */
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
  void cue; void object; void group;
  void firstDotId; void secondDotId;
  void width; void height; void cameraZoom;
  throw new RangeError("E3-G RED placeholder: real two-DOT distance not implemented");
}
