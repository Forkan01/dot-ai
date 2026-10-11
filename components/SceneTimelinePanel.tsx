"use client";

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

/**
 * T17 scene timeline controls; commands will operate on the canvas-owned
 * scene/timeline so that the editor and renderer share one source of truth.
 */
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
  void timeline;
  void timeMs;
  void playing;
  void selectedObjectId;
  void onRecord;
  void onDelete;
  void onSeek;
  void onPlay;
  void onPause;
  void onReset;
  return (
    <section aria-label="Scene timeline" className="rounded-xl">
      <h2>Timeline</h2>
      <p>Timeline controls pending</p>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
