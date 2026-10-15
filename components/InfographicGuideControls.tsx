"use client";

import type { JSX } from "react";
import type {
  InfographicGuideNavigation,
  InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";

/**
 * T24-R2 — explicitly controlled, keyboard-native learner navigation.
 * This component never generates guidance, mutates the source or advances
 * animation on its own; the parent owns the current step and lifecycle.
 */
export interface InfographicGuideControlsProps {
  readonly guide: InfographicGuideV1;
  readonly stepIndex: number;
  readonly onNavigate: (action: InfographicGuideNavigation) => void;
  readonly onExit: () => void;
  readonly disabled?: boolean;
}

export default function InfographicGuideControls({
  guide, stepIndex, onNavigate, onExit, disabled = false,
}: InfographicGuideControlsProps): JSX.Element {
  if (!Number.isInteger(stepIndex) ||
      stepIndex < 0 || stepIndex >= guide.steps.length) {
    throw new RangeError("Invalid guided explanation step index");
  }

  const current = guide.steps[stepIndex];
  const first = stepIndex === 0;
  const last = stepIndex === guide.steps.length - 1;
  const nav = (
    label: string,
    text: string,
    action: InfographicGuideNavigation,
    blocked: boolean
  ) => (
    <button
      key={action}
      type="button"
      aria-label={label}
      disabled={disabled || blocked}
      onClick={() => onNavigate(action)}
      className="rounded-md border border-white/25 px-2 py-1.5 text-xs
        text-white hover:bg-white/10 focus-visible:outline-2
        focus-visible:outline-offset-2 focus-visible:outline-blue-300
        disabled:cursor-not-allowed disabled:opacity-40"
    >
      {text}
    </button>
  );

  return (
    <section role="region" aria-label="Guided infographic explanation"
      className="rounded-xl border border-sky-400/35 bg-slate-900/95 p-3 text-white"
    >
      <div aria-live="polite" aria-atomic="true" className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">
          { "Step " + (stepIndex + 1) + " of " + guide.steps.length }
        </p>
        <h2 className="text-base font-semibold">{current.title}</h2>
        <p className="text-sm leading-relaxed text-white/85">{current.narration}</p>
      </div>
      <nav aria-label="Guided lesson step navigation"
        className="mt-3 flex flex-wrap items-center gap-2"
      >
        {nav("First guided step", "First", "first", first)}
        {nav("Previous guided step", "Previous", "previous", first)}
        {nav("Next guided step", "Next", "next", last)}
        {nav("Last guided step", "Last", "last", last)}
        <button type="button" aria-label="Exit guided explanation"
          onClick={onExit}
          className="rounded-md border border-sky-400/60 px-3 py-1.5 text-xs
            text-sky-100 hover:bg-sky-400/20 focus-visible:outline-2
            focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          Exit guide
        </button>
      </nav>
    </section>
  );
}
