"use client";

import { useState } from "react";
import type { EasingType } from "@/lib/easing";
import type { SceneTimeline } from "@/lib/sceneTimeline";

export interface SceneTimelinePanelProps {
  readonly timeline: SceneTimeline;
  readonly timeMs: number;
  readonly playing: boolean;
  readonly selectedObjectId: string | null;
  readonly status: string | null;
  readonly onRecord: (easing: EasingType) => void;
  readonly onDelete: () => void;
  readonly onSeek: (timeMs: number) => void;
  readonly onPlay: () => void;
  readonly onPause: () => void;
  readonly onReset: () => void;
}

const easingOptions: { readonly value: EasingType; readonly name: string }[] = [
  { value: "linear", name: "Linear" },
  { value: "ease-in", name: "Ease In" },
  { value: "ease-out", name: "Ease Out" },
  { value: "ease-in-out", name: "Ease In/Out" },
];

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}

const buttonClass = "rounded-lg border border-white/20 bg-white/5 px-2 py-2 text-xs font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-35";

/** T17's editor-facing controls; T12's legacy player remains separate. */
export default function SceneTimelinePanel({
  timeline,
  timeMs,
  playing,
  selectedObjectId,
  status,
  onRecord,
  onDelete,
  onSeek,
  onPlay,
  onPause,
  onReset,
}: SceneTimelinePanelProps) {
  const [easing, setEasing] = useState<EasingType>("linear");
  const selectedTrack = timeline.tracks.find(
    (track) => track.objectId === selectedObjectId
  );
  const keys = selectedTrack?.keyframes ?? [];
  const hasCurrentKey = keys.some((frame) => frame.timeMs === timeMs);
  const keyCount = keys.length;
  const canPlay = timeline.tracks.some((track) => track.keyframes.length > 0);

  return (
    <section aria-label="Scene timeline" className="rounded-xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white/90">Timeline</h2>
        <span className="text-xs tabular-nums text-white/60">
          {seconds(timeMs)} / {seconds(timeline.durationMs)}
        </span>
      </div>
      <input
        type="range"
        aria-label="Timeline playhead"
        min={0}
        max={timeline.durationMs}
        step={1}
        value={timeMs}
        onChange={(event) => onSeek(Number(event.currentTarget.value))}
        className="w-full accent-blue-400"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={playing ? "Pause timeline" : "Play timeline"}
          disabled={!playing && !canPlay}
          onClick={playing ? onPause : onPlay}
          className={`flex-1 ${buttonClass}`}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          aria-label="Reset timeline"
          onClick={onReset}
          className={`flex-1 ${buttonClass}`}
        >
          Reset
        </button>
      </div>
      <div className="mt-4 border-t border-white/10 pt-3">
        <p className="mb-2 text-xs text-white/70">
          {selectedObjectId === null
            ? "Select an object to record keyframes"
            : `${selectedObjectId} · ${keyCount} ${keyCount === 1 ? "keyframe" : "keyframes"}`}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-label="Add Keyframe"
            disabled={selectedObjectId === null}
            onClick={() => onRecord(easing)}
            className={buttonClass}
          >
            Add Keyframe
          </button>
          <button
            type="button"
            aria-label="Delete Keyframe"
            disabled={selectedObjectId === null || !hasCurrentKey}
            onClick={onDelete}
            className={buttonClass}
          >
            Delete Keyframe
          </button>
        </div>
        <div className="mt-3">
          <label htmlFor="scene-keyframe-easing" className="mb-1 block text-xs text-white/60">
            Segment easing
          </label>
          <select
            id="scene-keyframe-easing"
            aria-label="Keyframe easing"
            value={easing}
            onChange={(event) => setEasing(event.currentTarget.value as EasingType)}
            className="w-full rounded-lg border border-white/20 bg-slate-900 px-2 py-2 text-xs text-white"
          >
            {easingOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
        {keys.length > 0 && (
          <div aria-label="Selected object keyframes" className="mt-3 flex flex-wrap gap-1.5">
            {keys.map((frame) => (
              <button
                key={frame.timeMs}
                type="button"
                aria-label={`Keyframe at ${frame.timeMs}ms`}
                aria-pressed={frame.timeMs === timeMs}
                onClick={() => onSeek(frame.timeMs)}
                className={`rounded-md border px-2 py-1 text-xs tabular-nums ${frame.timeMs === timeMs
                  ? "border-blue-400 bg-blue-500/30 text-blue-100"
                  : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10"}`}
              >
                {seconds(frame.timeMs)}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-white/45">
        Capture a pose with Add Keyframe. Seek to another time and move the
        object to record its next pose.
      </p>
      <p className="mt-2 text-xs text-amber-200/70">
        Animation tracks are currently session-only. The existing scene
        Save/Export actions do not include keyframes yet.
      </p>
      {status && (
        <p role="status" aria-live="polite" className="mt-2 text-xs text-blue-200">
          {status}
        </p>
      )}
    </section>
  );
}
