import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";

/**
 * E3-A RED-only placeholder. Guide-to-object selection intent must remain
 * unimplemented until its new regression tests have failed locally.
 */
export interface ExploreGuidedInspectionIntent {
  readonly lessonId: string;
  readonly stepId: string;
  readonly stepIndex: number;
  readonly objectId: string;
  readonly objectLabel: string;
  readonly role: string;
  readonly question: string;
}

export function createExploreGuidedInspectionIntent(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreGuidedInspectionIntent | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-A RED placeholder: guided inspection intent not implemented");
}
