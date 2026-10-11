import { describe, expect, it } from "vitest";
import { createSceneTimeline } from "@/lib/sceneTimeline";
import {
  advanceTimelinePlayback,
  createTimelinePlaybackState,
  pauseTimeline,
  playTimeline,
  seekTimelinePlayback,
} from "@/lib/timelinePlayback";

const timeline = createSceneTimeline(2000);

describe("T17 pure scene-timeline playback clock", () => {
  it("creates a stopped playhead at 0ms", () => {
    expect(createTimelinePlaybackState(timeline)).toEqual({
      timeMs: 0, playing: false, lastTickMs: null,
    });
  });

  it("starts playback using the supplied monotonic timestamp", () => {
    const state = createTimelinePlaybackState(timeline);
    expect(playTimeline(state, timeline, 100)).toEqual({
      timeMs: 0, playing: true, lastTickMs: 100,
    });
    expect(state.playing).toBe(false);
  });

  it("advances according to absolute elapsed milliseconds, not frames", () => {
    const started = playTimeline(createTimelinePlaybackState(timeline), timeline, 100);
    const at350 = advanceTimelinePlayback(started, timeline, 350);
    const at800 = advanceTimelinePlayback(at350, timeline, 800);
    expect(at350).toEqual({ timeMs: 250, playing: true, lastTickMs: 350 });
    expect(at800).toEqual({ timeMs: 700, playing: true, lastTickMs: 800 });
    expect(started.timeMs).toBe(0);
  });

  it("does not advance time while stopped", () => {
    const initial = createTimelinePlaybackState(timeline);
    expect(advanceTimelinePlayback(initial, timeline, 1000)).toEqual(initial);
  });

  it("pauses without losing time and can resume without counting paused time", () => {
    const started = playTimeline(createTimelinePlaybackState(timeline), timeline, 100);
    const at600 = advanceTimelinePlayback(started, timeline, 600);
    const paused = pauseTimeline(at600);
    expect(paused).toEqual({ timeMs: 500, playing: false, lastTickMs: null });
    expect(advanceTimelinePlayback(paused, timeline, 6000)).toEqual(paused);
    const resumed = playTimeline(paused, timeline, 6000);
    expect(advanceTimelinePlayback(resumed, timeline, 6100).timeMs).toBe(600);
  });

  it("stops automatically and exactly at the timeline end", () => {
    const started = playTimeline(createTimelinePlaybackState(timeline), timeline, 5);
    expect(advanceTimelinePlayback(started, timeline, 10000)).toEqual({
      timeMs: 2000, playing: false, lastTickMs: null,
    });
  });

  it("restarts at zero when Play is pressed at the endpoint", () => {
    const atEnd = seekTimelinePlayback(createTimelinePlaybackState(timeline), timeline, 2000);
    expect(playTimeline(atEnd, timeline, 5000)).toEqual({
      timeMs: 0, playing: true, lastTickMs: 5000,
    });
  });

  it("ignores repeated Play when already running", () => {
    const started = playTimeline(createTimelinePlaybackState(timeline), timeline, 100);
    const again = playTimeline(started, timeline, 900);
    expect(again).toEqual(started);
    expect(advanceTimelinePlayback(again, timeline, 1000).timeMs).toBe(900);
  });

  it("seeking pauses, clamps time, and clears the previous clock anchor", () => {
    const playing = playTimeline(createTimelinePlaybackState(timeline), timeline, 100);
    expect(seekTimelinePlayback(playing, timeline, 1250)).toEqual({
      timeMs: 1250, playing: false, lastTickMs: null,
    });
    expect(seekTimelinePlayback(playing, timeline, -20).timeMs).toBe(0);
    expect(seekTimelinePlayback(playing, timeline, 99999).timeMs).toBe(2000);
  });

  it("supports resetting to 0ms after previous playback", () => {
    const playing = playTimeline(createTimelinePlaybackState(timeline), timeline, 1);
    const progressed = advanceTimelinePlayback(playing, timeline, 800);
    expect(seekTimelinePlayback(progressed, timeline, 0)).toEqual({
      timeMs: 0, playing: false, lastTickMs: null,
    });
  });

  it("never runs backward when the clock receives an older frame", () => {
    const started = playTimeline(createTimelinePlaybackState(timeline), timeline, 500);
    const next = advanceTimelinePlayback(started, timeline, 400);
    expect(next.timeMs).toBe(0);
    const future = advanceTimelinePlayback(next, timeline, 700);
    expect(future.timeMs).toBe(200);
  });

  it("rejects non-finite clock inputs without modifying state", () => {
    const initial = createTimelinePlaybackState(timeline);
    for (const invalid of [NaN, Infinity, -Infinity]) {
      expect(() => playTimeline(initial, timeline, invalid)).toThrow(RangeError);
      const playing = { ...initial, playing: true, lastTickMs: 1 };
      expect(() => advanceTimelinePlayback(playing, timeline, invalid)).toThrow(RangeError);
      expect(() => seekTimelinePlayback(initial, timeline, invalid)).toThrow(RangeError);
    }
    expect(initial).toEqual({ timeMs: 0, playing: false, lastTickMs: null });
  });

  it("is deterministic for identical timestamps, regardless of frame count", () => {
    const start = playTimeline(createTimelinePlaybackState(timeline), timeline, 0);
    const direct = advanceTimelinePlayback(start, timeline, 1500);
    const increments = [100, 200, 300, 500, 1000, 1500]
      .reduce((state, now) => advanceTimelinePlayback(state, timeline, now), start);
    expect(increments).toEqual(direct);
  });

  it("does not schedule its own timers or mutate previous snapshots", () => {
    const start = createTimelinePlaybackState(timeline);
    const started = playTimeline(start, timeline, 0);
    const advanced = advanceTimelinePlayback(started, timeline, 600);
    expect(start.timeMs).toBe(0);
    expect(start.playing).toBe(false);
    expect(started.timeMs).toBe(0);
    expect(advanced.timeMs).toBe(600);
  });
});
