import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";

/** E3-B RED-only data. No animation is implemented at this checkpoint. */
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

/** RED placeholder: strictly pure authored cue, implemented only after RED. */
export function createExploreDotEmphasisCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotEmphasisCueV1 | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-B RED placeholder: authored cue not implemented");
}

/** RED placeholder: deterministic color sampling without a separate RAF. */
export function sampleExploreDotEmphasis(
  cue: ExploreDotEmphasisCueV1,
  startTimeMs: number,
  nowMs: number,
  reducedMotion = false
): ExploreDotEmphasisSample {
  void cue;
  void startTimeMs;
  void nowMs;
  void reducedMotion;
  throw new RangeError("E3-B RED placeholder: pulse sampling not implemented");
}
