"use client";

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

/** RED placeholder: accessible clip controls will be added in T18 GREEN. */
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
  void sequence;
  void timeline;
  void objects;
  void selectedObjectId;
  void timeMs;
  void playing;
  void selectedClipId;
  void onSelectClip;
  void onAdd;
  void onUpdate;
  void onDelete;
  void onSeek;
  void onPlay;
  void onPause;
  void onReset;

  return (
    <section aria-label="Scene sequence editor" className="rounded-xl">
      <h2>Sequence Editor</h2>
      <p>Sequence controls pending</p>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
