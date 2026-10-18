import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { SceneDotGroup } from "@/lib/multiObjectScenes";
import type { Dot } from "@/lib/dotEngine";
import type { VisualObject } from "@/lib/visualObjects";

/** E3-E RED-only, typed but intentionally inert. No active render changes. */
export interface ExploreObjectIsolationCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dimOpacity: 0.16;
  readonly maxDots: 8192;
}

export function createExploreObjectIsolationCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreObjectIsolationCueV1 | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-E RED placeholder: trusted isolation cue not implemented");
}

/** Supports frozen source arrays while returning renderer-compatible groups. */
export type ExploreIsolationLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;

export function buildExploreObjectIsolationGroups(
  cue: ExploreObjectIsolationCueV1,
  liveObjects: readonly VisualObject[],
  liveGroups: readonly ExploreIsolationLiveGroup[]
): readonly SceneDotGroup[] {
  void cue;
  void liveObjects;
  void liveGroups;
  throw new RangeError("E3-E RED placeholder: view-only isolation groups not implemented");
}
