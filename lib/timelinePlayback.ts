import type { SceneTimeline } from "@/lib/sceneTimeline";

/**
 * Clock state for the editable-scene timeline. This is distinct from
 * the legacy shape-morph player; no timers or browser APIs live here.
 */
export interface TimelinePlaybackState {
  readonly timeMs: number;
  readonly playing: boolean;
  readonly lastTickMs: number | null;
}

/** Initialize an idle playhead at 0ms. */
export function createTimelinePlaybackState(
  timeline: SceneTimeline
): TimelinePlaybackState {
  void timeline;
  throw new Error("T17 playback creation implementation pending");
}

/** Start or resume playback at a known monotonic clock timestamp. */
export function playTimeline(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  nowMs: number
): TimelinePlaybackState {
  void state;
  void timeline;
  void nowMs;
  throw new Error("T17 playback start implementation pending");
}

/** Pause playback without losing the current playhead time. */
export function pauseTimeline(
  state: TimelinePlaybackState
): TimelinePlaybackState {
  void state;
  throw new Error("T17 playback pause implementation pending");
}

/** Explicit seeking pauses playback and clamps to the duration. */
export function seekTimelinePlayback(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  timeMs: number
): TimelinePlaybackState {
  void state;
  void timeline;
  void timeMs;
  throw new Error("T17 playback seeking implementation pending");
}

/** Advance by elapsed time, automatically stopping at the timeline end. */
export function advanceTimelinePlayback(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  nowMs: number
): TimelinePlaybackState {
  void state;
  void timeline;
  void nowMs;
  throw new Error("T17 playback advancing implementation pending");
}
