import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";

/** E3-F RED-only contract. No animation or live DOT modification. */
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

/** Intentionally inert until the user verifies the RED checkpoint. */
export function createExploreDotConstructionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotConstructionCueV1 | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-F RED placeholder: authored construction cue not implemented");
}

/** Intentionally inert: the accepted renderer/particles are untouched. */
export function sampleExploreDotConstruction(
  cue: ExploreDotConstructionCueV1,
  object: VisualObject,
  group: ExploreConstructionLiveGroup,
  startTimeMs: number,
  nowMs: number,
  reducedMotion = false
): ExploreDotConstructionFrame {
  void cue;
  void object;
  void group;
  void startTimeMs;
  void nowMs;
  void reducedMotion;
  throw new RangeError("E3-F RED placeholder: view-only DOT reveal not implemented");
}
