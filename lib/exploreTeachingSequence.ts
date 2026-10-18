import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";
import type { VisualObject } from "@/lib/visualObjects";

/**
 * E2-C2 RED-only typed interface. This module MUST NOT implement a teaching
 * workflow until the new contract and UI tests have failed locally.
 */
export interface ExploreTeachingStepV1 {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
}

export interface ExploreTeachingSequenceV1 {
  readonly format: "dot-explore-teaching-sequence";
  readonly version: 1;
  readonly lessonId: string;
  readonly steps: readonly ExploreTeachingStepV1[];
}

export interface ExploreTeachingStepPreview {
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
  readonly role: string | null;
  readonly explanation: string | null;
  readonly question: string | null;
  readonly camera: StudentCanvasViewport;
}

export function createExploreTeachingSequence(
  value: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1
): ExploreTeachingSequenceV1 {
  void value;
  void lesson;
  void viewpoints;
  throw new RangeError("E2-C2 RED placeholder: sequence validation not implemented");
}

export function createExploreTeachingStepPreview(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreTeachingStepPreview {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E2-C2 RED placeholder: teaching step preview not implemented");
}
