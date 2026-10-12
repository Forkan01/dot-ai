"use client";

import { useState, type ChangeEvent } from "react";
import type { SceneSequence, SequenceClip } from "@/lib/sceneSequence";
import type { SceneTimeline } from "@/lib/sceneTimeline";
import type { VisualObject } from "@/lib/visualObjects";

/**
 * The canvas owns sequence and playback state. The panel only emits commands,
 * never mutating its input scene or sequence.
 */
export interface SceneSequencePanelProps {
  readonly sequence: SceneSequence;
  readonly timeline: SceneTimeline;
  readonly objects: readonly VisualObject[];
  readonly selectedObjectId: string | null;
  readonly timeMs: number;
  readonly playing: boolean;
  readonly status: string | null;
  readonly selectedClipId: string | null;
  readonly onSelectClip: (clipId: string | null) => void;
  readonly onAdd: (draft: Omit<SequenceClip, "id">) => void;
  readonly onUpdate: (
    clipId: string,
    changes: Partial<Omit<SequenceClip, "id">>
  ) => void;
  readonly onDelete: (clipId: string) => void;
  readonly onSeek: (timeMs: number) => void;
  readonly onPlay: () => void;
  readonly onPause: () => void;
  readonly onReset: () => void;
}

const buttonClass =
  "rounded-lg border border-white/20 bg-white/5 px-2 py-2 text-xs font-medium text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-35";
const inputClass =
  "w-full rounded-md border border-white/20 bg-slate-900 px-2 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-blue-400";

function asSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}

interface ClipFieldsProps {
  readonly sequence: SceneSequence;
  readonly timeline: SceneTimeline;
  readonly eligibleObjects: readonly VisualObject[];
  readonly selectedObjectId: string | null;
  readonly selectedClip: SequenceClip | null;
  readonly onAdd: SceneSequencePanelProps["onAdd"];
  readonly onUpdate: SceneSequencePanelProps["onUpdate"];
  readonly onDelete: SceneSequencePanelProps["onDelete"];
}

/**
 * This component is keyed by clip ID or object selection, making its draft
 * fields independently editable without copying props in an effect.
 */
function ClipFields({
  sequence,
  timeline,
  eligibleObjects,
  selectedObjectId,
  selectedClip,
  onAdd,
  onUpdate,
  onDelete,
}: ClipFieldsProps) {
  const selectedAnimated = eligibleObjects.some(
    (object) => object.id === selectedObjectId
  );
  const [label, setLabel] = useState(
    selectedClip?.label ?? "New explanation clip"
  );
  const [startMs, setStartMs] = useState(
    selectedClip?.startMs ?? 0
  );
  const [durationMs, setDurationMs] = useState(
    selectedClip?.durationMs ?? Math.min(1000, sequence.durationMs)
  );
  const [sourceStartMs, setSourceStartMs] = useState(
    selectedClip?.sourceStartMs ?? 0
  );
  const [sourceDurationMs, setSourceDurationMs] = useState(
    selectedClip?.sourceDurationMs ?? Math.min(1000, timeline.durationMs)
  );
  const [objectIds, setObjectIds] = useState<readonly string[]>(
    selectedClip?.objectIds ?? (selectedAnimated ? [selectedObjectId!] : [])
  );

  const draft: Omit<SequenceClip, "id"> = {
    label, startMs, durationMs, sourceStartMs, sourceDurationMs,
    objectIds: [...objectIds],
  };
  const canAdd = selectedAnimated && objectIds.length > 0;
  const canModify = selectedClip !== null;

  const changeNumber = (
    set: (value: number) => void
  ) => (event: ChangeEvent<HTMLInputElement>) => {
    set(Number(event.currentTarget.value));
  };

  return (
    <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
      <h3 className="text-xs font-semibold text-white/75">
        {selectedClip ? "Edit selected clip" : "Create a sequence clip"}
      </h3>
      {eligibleObjects.length === 0 && (
        <p className="text-xs text-amber-200/85">
          Record keyframes in the Timeline panel before creating a sequence clip.
        </p>
      )}
      <div>
        <label className="mb-1 block text-xs text-white/60" htmlFor="sequence-label">
          Clip name
        </label>
        <input
          id="sequence-label"
          type="text"
          aria-label="Sequence clip label"
          value={label}
          onChange={(event) => setLabel(event.currentTarget.value)}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {([
          ["Clip start (ms)", startMs, setStartMs],
          ["Clip duration (ms)", durationMs, setDurationMs],
          ["Source start (ms)", sourceStartMs, setSourceStartMs],
          ["Source duration (ms)", sourceDurationMs, setSourceDurationMs],
        ] as const).map(([name, value, set]) => (
          <label key={name} className="block text-xs text-white/60">
            {name}
            <input
              type="number"
              aria-label={name}
              min={name.includes("duration") ? 1 : 0}
              step={1}
              value={value}
              onChange={changeNumber(set)}
              className={`mt-1 ${inputClass}`}
            />
          </label>
        ))}
      </div>
      {eligibleObjects.length > 0 && (
        <fieldset className="space-y-1">
          <legend className="mb-1 text-xs text-white/60">Animate objects</legend>
          {eligibleObjects.map((object) => (
            <label key={object.id} className="flex items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                aria-label={`Animate ${object.label ?? object.id}`}
                checked={objectIds.includes(object.id)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setObjectIds((current) => checked
                    ? [...current, object.id]
                    : current.filter((id) => id !== object.id));
                }}
                className="accent-blue-400"
              />
              {object.label ?? object.id}
            </label>
          ))}
        </fieldset>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label="Add sequence clip"
          disabled={!canAdd}
          onClick={() => onAdd(draft)}
          className={buttonClass}
        >
          Add clip
        </button>
        <button
          type="button"
          aria-label="Update selected clip"
          disabled={!canModify}
          onClick={() => {
            if (selectedClip) onUpdate(selectedClip.id, draft);
          }}
          className={buttonClass}
        >
          Update clip
        </button>
        <button
          type="button"
          aria-label="Delete selected clip"
          disabled={!canModify}
          onClick={() => {
            if (selectedClip) onDelete(selectedClip.id);
          }}
          className={`col-span-2 ${buttonClass}`}
        >
          Delete selected clip
        </button>
      </div>
      <p className="text-xs text-white/45">
        Choose a source range from T17 keyframes, then place and retime it in
        this sequence. Clips may overlap only when their objects are different.
      </p>
    </div>
  );
}

/** Accessible, deterministic presentation of one editable choreography. */
export default function SceneSequencePanel({
  sequence,
  timeline,
  objects,
  selectedObjectId,
  timeMs,
  playing,
  status,
  selectedClipId,
  onSelectClip,
  onAdd,
  onUpdate,
  onDelete,
  onSeek,
  onPlay,
  onPause,
  onReset,
}: SceneSequencePanelProps) {
  const selectedClip = sequence.clips.find(
    (clip) => clip.id === selectedClipId
  ) ?? null;
  const animatedObjectIds = new Set(
    timeline.tracks.filter((track) => track.keyframes.length > 0)
      .map((track) => track.objectId)
  );
  const eligibleObjects = objects.filter(
    (object) => animatedObjectIds.has(object.id)
  );

  return (
    <section aria-label="Scene sequence editor" className="rounded-xl">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white/90">Sequence Editor</h2>
        <span className="text-xs tabular-nums text-white/60">
          {asSeconds(timeMs)} / {asSeconds(sequence.durationMs)}
        </span>
      </div>
      <input
        type="range"
        aria-label="Sequence playhead"
        min={0}
        max={sequence.durationMs}
        step={1}
        value={timeMs}
        onChange={(event) => onSeek(Number(event.currentTarget.value))}
        className="mt-3 w-full accent-violet-400"
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label={playing ? "Pause sequence" : "Play sequence"}
          disabled={!playing && sequence.clips.length === 0}
          onClick={playing ? onPause : onPlay}
          className={buttonClass}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          aria-label="Reset sequence"
          onClick={onReset}
          className={buttonClass}
        >
          Reset
        </button>
      </div>
      <div className="mt-3">
        {sequence.clips.length === 0 ? (
          <p className="text-xs text-white/60">
            No sequence clips yet. Add an animation clip to begin your explanation.
          </p>
        ) : (
          <div className="max-h-40 space-y-1.5 overflow-y-auto" aria-label="Sequence clips">
            {sequence.clips.map((clip) => (
              <button
                key={clip.id}
                type="button"
                aria-label={`Select clip ${clip.id}`}
                aria-pressed={selectedClipId === clip.id}
                onClick={() => onSelectClip(clip.id)}
                className={`w-full rounded-lg border px-2 py-2 text-left text-xs ${selectedClipId === clip.id
                  ? "border-violet-400 bg-violet-500/20 text-white"
                  : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"}`}
              >
                <span className="block font-medium">{clip.label}</span>
                <span className="mt-1 block tabular-nums text-white/55">
                  {clip.startMs}ms · {clip.durationMs}ms · {clip.objectIds.join(", ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <ClipFields
        key={selectedClip?.id ?? `new:${selectedObjectId ?? "none"}`}
        sequence={sequence}
        timeline={timeline}
        eligibleObjects={eligibleObjects}
        selectedObjectId={selectedObjectId}
        selectedClip={selectedClip}
        onAdd={onAdd}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
      <p className="mt-3 text-xs text-white/50">
        Save Scene now preserves sequence clips, their baseline, and T17
        keyframes. Export JSON downloads a portable DOT project v2 backup.
      </p>
      {status && (
        <p role="status" aria-live="polite" className="mt-2 text-xs text-violet-200">
          {status}
        </p>
      )}
    </section>
  );
}
