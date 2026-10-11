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

function assertDuration(timeline: SceneTimeline): void {
  if (!timeline || typeof timeline.durationMs !== "number" ||
      !Number.isFinite(timeline.durationMs) || timeline.durationMs <= 0) {
    throw new RangeError("Playback requires a positive finite timeline duration");
  }
}

function assertFiniteTime(timeMs: number): void {
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs)) {
    throw new RangeError("Playback clock must be finite");
  }
}

function assertState(state: TimelinePlaybackState): void {
  if (!state || typeof state !== "object" ||
      typeof state.playing !== "boolean" ||
      typeof state.timeMs !== "number" || !Number.isFinite(state.timeMs) ||
      state.timeMs < 0 ||
      (state.lastTickMs !== null &&
       (typeof state.lastTickMs !== "number" || !Number.isFinite(state.lastTickMs))) ||
      (state.playing && state.lastTickMs === null)) {
    throw new RangeError("Playback state is malformed");
  }
}

/** Initialize an idle playhead at 0ms. */
export function createTimelinePlaybackState(
  timeline: SceneTimeline
): TimelinePlaybackState {
  assertDuration(timeline);
  return { timeMs: 0, playing: false, lastTickMs: null };
}

/** Start or resume playback at a known monotonic clock timestamp. */
export function playTimeline(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  nowMs: number
): TimelinePlaybackState {
  assertDuration(timeline);
  assertState(state);
  assertFiniteTime(nowMs);
  if (state.playing) return state;
  return {
    timeMs: state.timeMs >= timeline.durationMs ? 0 : state.timeMs,
    playing: true,
    lastTickMs: nowMs,
  };
}

/** Pause playback without losing the current playhead time. */
export function pauseTimeline(
  state: TimelinePlaybackState
): TimelinePlaybackState {
  assertState(state);
  if (!state.playing && state.lastTickMs === null) return state;
  return { timeMs: state.timeMs, playing: false, lastTickMs: null };
}

/** Explicit seeking pauses playback and clamps to the duration. */
export function seekTimelinePlayback(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  timeMs: number
): TimelinePlaybackState {
  assertDuration(timeline);
  assertState(state);
  assertFiniteTime(timeMs);
  return {
    timeMs: Math.max(0, Math.min(timeMs, timeline.durationMs)),
    playing: false,
    lastTickMs: null,
  };
}

/** Advance by elapsed time, automatically stopping at the timeline end. */
export function advanceTimelinePlayback(
  state: TimelinePlaybackState,
  timeline: SceneTimeline,
  nowMs: number
): TimelinePlaybackState {
  assertDuration(timeline);
  assertState(state);
  assertFiniteTime(nowMs);
  if (!state.playing) return state;

  // A clock going backward must not rewind the animation or re-anchor time.
  const delta = Math.max(0, nowMs - state.lastTickMs!);
  const nextTimeMs = Math.min(timeline.durationMs, state.timeMs + delta);

  if (nextTimeMs >= timeline.durationMs) {
    return { timeMs: timeline.durationMs, playing: false, lastTickMs: null };
  }

  return {
    timeMs: nextTimeMs,
    playing: true,
    lastTickMs: Math.max(state.lastTickMs!, nowMs),
  };
}
