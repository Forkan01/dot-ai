import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";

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
 * T25-A3-B RED-only typed placeholder. Derived lesson presentation must
 * eventually use the validated T24 guide/playback, never invented copy.
 */
export function createStudentInfographicLessonProgress(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState
): StudentInfographicLessonProgress {
  void guide;
  void state;
  return {
    currentStep: 0,
    totalSteps: 0,
    currentTitle: "",
    currentNarration: "",
    steps: [],
  };
}
