import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import {
  validateInfographicGuidePlaybackState,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";

export type StudentLessonStepPosition = "past" | "current" | "upcoming";

export interface StudentInfographicProgressStep {
  readonly id: string;
  readonly title: string;
  readonly number: number;
  readonly position: StudentLessonStepPosition;
}

export interface StudentInfographicLessonProgress {
  readonly currentStep: number;
  readonly totalSteps: number;
  readonly currentTitle: string;
  readonly currentNarration: string;
  readonly steps: readonly StudentInfographicProgressStep[];
}

/**
 * A read-only projection of the actual validated T24 guide and its independent
 * playback state. Positional "past" means a preceding step, NOT mastery or
 * completion. No new animation clock, fabricated content or scene mutation.
 *
 * The existing validator checks authored guide structure and rejects stale,
 * malformed or inconsistent guide/playback combinations with RangeError.
 */
export function createStudentInfographicLessonProgress(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState
): StudentInfographicLessonProgress {
  const current = validateInfographicGuidePlaybackState(guide, state);
  const index = current.stepIndex;

  return {
    currentStep: index + 1,
    totalSteps: guide.steps.length,
    currentTitle: guide.steps[index].title,
    currentNarration: guide.steps[index].narration,
    steps: guide.steps.map((step, stepIndex): StudentInfographicProgressStep => ({
      id: step.id,
      title: step.title,
      number: stepIndex + 1,
      position: stepIndex < index ? "past"
        : stepIndex === index ? "current" : "upcoming",
    })),
  };
}
