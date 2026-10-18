import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";

/** E3-C RED-only placeholder; this module must not move any live DOT dots. */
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

export function createExploreDotMotionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotMotionCueV1 | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-C RED placeholder: guided particle motion cue not implemented");
}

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
  void cue;
  void object;
  void liveDots;
  void width;
  void height;
  void startTimeMs;
  void nowMs;
  void reducedMotion;
  throw new RangeError("E3-C RED placeholder: render-only particle positions not implemented");
}
