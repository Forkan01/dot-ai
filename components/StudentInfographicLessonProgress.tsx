import type { JSX } from "react";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";
import { createStudentInfographicLessonProgress } from "@/lib/studentInfographicLessonProgress";

export interface StudentInfographicLessonProgressProps {
  readonly guide: InfographicGuideV1;
  readonly state: InfographicGuidePlaybackState;
}

/**
 * A semantic, read-only overview. T24 owns the actual navigation, teaching
 * narration and animation; this component only shows the current position.
 */
export default function StudentInfographicLessonProgress({
  guide, state,
}: StudentInfographicLessonProgressProps): JSX.Element {
  const lesson = createStudentInfographicLessonProgress(guide, state);

  return (
    <section aria-label="Lesson progress"
      className="min-w-0 rounded-xl border border-sky-300/15 bg-[#07182d]/90 p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-sky-100">
          {"Step " + lesson.currentStep + " of " + lesson.totalSteps}
        </p>
        <p className="text-xs text-slate-400">Lesson position</p>
      </div>
      <progress aria-label="Lesson step position"
        value={lesson.currentStep} max={lesson.totalSteps}
        className="block h-2 w-full overflow-hidden rounded-full accent-sky-400" />
      <ol aria-label="Lesson steps"
        className="mt-3 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-2">
        {lesson.steps.map((step) => (
          <li key={step.id}
            aria-current={step.position === "current" ? "step" : undefined}
            className={
              "min-w-0 max-w-[210px] flex-[0_0_145px] rounded-lg border px-3 py-2 sm:flex-[1_0_0] " +
              (step.position === "current"
                ? "border-sky-300/60 bg-sky-400/15 text-white"
                : step.position === "past"
                  ? "border-white/10 bg-white/[0.06] text-slate-300"
                  : "border-white/[0.08] bg-white/[0.02] text-slate-400")
            }>
            <span className="block text-[11px] font-semibold uppercase tracking-wide">
              {"Step " + step.number}
            </span>
            <span className="mt-1 block break-words text-xs leading-5 sm:text-sm">
              {step.title}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
