"use client";

import dynamic from "next/dynamic";
import type { JSX } from "react";
import {
  dotAliveAlternativeLesson, dotAliveLessonTitle,
  type DotAliveLesson,
} from "@/lib/dotAliveUnifiedLesson";

// Reuse the actual vetted renderers, loaded only after a curated lesson
// opens. The aquarium never runs a second background animation loop here.
const ExploreLesson = dynamic(() => import("@/components/StudentExplore"), {
  ssr: false,
  loading: () => <p role="status" className="px-5 pt-24 text-sm text-cyan-100">Preparing interactive DOT objects…</p>,
});
const InfographicLesson = dynamic(() => import("@/components/StudentInfographic"), {
  ssr: false,
  loading: () => <p role="status" className="px-5 pt-24 text-sm text-cyan-100">Preparing guided DOT infographic…</p>,
});
const AdaptiveLesson = dynamic(() => import("@/components/AkStudentAdaptiveExplore"), {
  ssr: false,
  loading: () => <p role="status" className="px-5 pt-24 text-sm text-cyan-100">Preparing adaptive DOT objects…</p>,
});

export interface DotAliveLearningSessionProps {
  readonly lesson: DotAliveLesson;
  readonly onClose: () => void;
  readonly onSwitch: (next: DotAliveLesson) => void;
}

/**
 * C7A: one in-page learning journey. The aquarium is the entry scene;
 * this shell directly mounts the original offline Explore/Infographic
 * renderer instead of navigating to a second user-facing workspace.
 * Scene rendering, object selection and guide state remain owned by the
 * existing DOT components. No network/model call or duplicate lesson engine.
 */
export default function DotAliveLearningSession({
  lesson, onClose, onSwitch,
}: DotAliveLearningSessionProps): JSX.Element {
  const other = dotAliveAlternativeLesson(lesson);
  const title = dotAliveLessonTitle(lesson);

  return (
    <section role="region" aria-label="DOT visual learning session"
      data-dot-learning-session={lesson.intent}
      data-dot-learning-topic={lesson.topic}
      className={"relative h-[100dvh] min-h-[440px] w-full bg-[#07101e] text-white " +
        (lesson.topic === "adaptive-dot-objects" ? "overflow-y-auto" : "overflow-hidden")}>
      {lesson.topic === "adaptive-dot-objects" ? (
        <AdaptiveLesson embedded />
      ) : lesson.intent === "explore" ? (
        <ExploreLesson key={lesson.topic} embedded embeddedTopic={lesson.topic} />
      ) : (
        <InfographicLesson key={lesson.topic} embedded />
      )}
      <header aria-label="DOT learning session controls"
        className="pointer-events-none absolute inset-x-0 top-[max(0.65rem,env(safe-area-inset-top))] z-[70] flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="pointer-events-auto rounded-full border border-cyan-200/45 bg-[#061d34]/95 px-4 py-2.5 text-sm font-semibold text-white shadow-lg backdrop-blur-xl transition hover:bg-[#153b5d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          <span aria-hidden="true">←</span> Aquarium
        </button>
        <p className="pointer-events-none hidden max-w-[min(55vw,360px)] truncate rounded-full border border-white/15 bg-[#061d34]/80 px-4 py-2 text-center text-xs font-medium text-cyan-100 shadow-lg backdrop-blur-md md:block"
          aria-live="polite">
          {title} · {lesson.intent === "explore" ? "Explore" : "Infographic"}
        </p>
        {other ? (
          <button type="button" onClick={() => onSwitch(other)}
            aria-label={other.intent === "explore"
              ? "Switch to Explore lesson" : "Switch to Infographic lesson"}
            className="pointer-events-auto rounded-full border border-cyan-200/25 bg-[#061d34]/95 px-3.5 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-xl transition hover:bg-[#153b5d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:text-sm">
            {other.intent === "explore" ? "Explore mode" : "Infographic mode"}
          </button>
        ) : (
          <span aria-hidden="true" />
        )}
      </header>
    </section>
  );
}
