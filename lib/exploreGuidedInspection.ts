import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import {
  createExploreTeachingStepPreview,
  type ExploreTeachingSequenceV1,
} from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { VisualObject } from "@/lib/visualObjects";

/**
 * E3-A: describes a learner's explicit request to inspect a real DOT object.
 * This is data only: no selection dispatch, camera, geometry or provider call.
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

/**
 * Validate with the accepted E2-C2 teaching preview so a stale/forged lesson,
 * step, live object or viewport cannot produce a selection request.
 * Overview deliberately carries no object and produces no selection intent.
 */
export function createExploreGuidedInspectionIntent(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreGuidedInspectionIntent | null {
  const step = createExploreTeachingStepPreview(
    sequence, lesson, viewpoints, liveObjects, stepIndex, width, height
  );
  if (step.objectId === null) return null;

  // E2-C2 has already validated E1 lesson identity, step metadata and *all*
  // current live object IDs, labels, ordering, shapes, and finite geometry.
  const object = liveObjects.find((candidate) => candidate.id === step.objectId);
  if (!object || typeof object.label !== "string" ||
      step.role === null || step.question === null) {
    throw new RangeError("Guided inspection target is missing trusted live metadata");
  }
  return {
    lessonId: sequence.lessonId,
    stepId: step.id,
    stepIndex: step.stepIndex,
    objectId: step.objectId,
    objectLabel: object.label,
    role: step.role,
    question: step.question,
  };
}
