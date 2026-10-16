import type { JSX } from "react";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";

export interface StudentInfographicLessonProgressProps {
  readonly guide: InfographicGuideV1;
  readonly state: InfographicGuidePlaybackState;
}

/** T25-A3-B RED-only display stub. Does not read/alter the guide clock. */
export default function StudentInfographicLessonProgress({
  guide, state,
}: StudentInfographicLessonProgressProps): JSX.Element {
  void guide;
  void state;
  return <section aria-label="Lesson progress" />;
}
