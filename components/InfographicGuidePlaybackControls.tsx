"use client";

import type { JSX } from "react";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import {
  infographicGuidePlaybackDuration,
  validateInfographicGuidePlaybackState,
  type InfographicGuidePlaybackAction,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";

/**
 * T24-R3-B2-A — opt-in, native-keyboard, accessible teaching playback.
 * The caller owns every state transition and the browser clock. This component
 * never drives a timeline, reads OS settings or mutates DOT particles.
 */
export interface InfographicGuidePlaybackControlsProps {
  readonly guide: InfographicGuideV1;
  readonly state: InfographicGuidePlaybackState;
  readonly onAction: (action: InfographicGuidePlaybackAction) => void;
}

export default function InfographicGuidePlaybackControls({
  guide, state, onAction,
}: InfographicGuidePlaybackControlsProps): JSX.Element {
  // Fail closed on an untrusted/expired guide or inconsistent playback state.
  const current = validateInfographicGuidePlaybackState(guide, state);
  const duration = infographicGuidePlaybackDuration(guide);

  if (current.mode === "manual") {
    return (
      <section role="region" aria-label="Guided teaching animation"
        className="mt-2 rounded-lg border border-white/20 p-2">
        <button type="button" aria-label="Animate explanation"
          onClick={() => onAction({ type: "start" })}
          className="rounded-md border border-sky-400/60 px-3 py-1.5 text-xs text-sky-100 hover:bg-sky-500/20
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
          Animate explanation
        </button>
      </section>
    );
  }

  return (
    <section role="region" aria-label="Guided teaching animation"
      className="mt-2 space-y-2 rounded-lg border border-sky-400/35 p-3">
      <p className="text-xs text-white/80">
        {"Step " + (current.stepIndex + 1) + " of " + guide.steps.length}
        {" — teaching timeline"}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button"
          aria-label={current.playing
            ? "Pause guided explanation" : "Play guided explanation"}
          onClick={() => onAction({
            type: current.playing ? "pause" : "resume",
          })}
          className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-medium hover:bg-sky-600
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
          {current.playing ? "Pause guide" : "Play guide"}
        </button>
        <button type="button" aria-label="Restart guided explanation"
          onClick={() => onAction({ type: "restart" })}
          className="rounded-md border border-white/30 px-3 py-1.5 text-xs hover:bg-white/10
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
          Restart guide
        </button>
        <button type="button" aria-label="Exit guided animation"
          onClick={() => onAction({ type: "exit-animation" })}
          className="rounded-md border border-white/30 px-3 py-1.5 text-xs hover:bg-white/10
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
          Manual guide
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-white/80">
        Teaching progress
        <input type="range" aria-label="Seek guided explanation timeline"
          min={0} max={duration} step={1} value={current.timeMs}
          onChange={(event) => onAction({
            type: "seek", timeMs: Number(event.currentTarget.value),
          })}
          className="min-w-0 flex-1 accent-sky-400"/>
      </label>
      <output className="block text-right text-xs tabular-nums text-white/70"
        aria-label="Guided explanation time">
        {(current.timeMs / 1000).toFixed(1)}s
      </output>
    </section>
  );
}
