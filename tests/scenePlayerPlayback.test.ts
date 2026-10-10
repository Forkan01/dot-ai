import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { ScenePlayer } from "@/lib/scenePlayer";
import { shapeMorphScene } from "@/data/demos";

describe("ScenePlayer automatic playback", () => {
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("advances to the next shape after the scene duration", () => {
    vi.useFakeTimers();

    const player = new ScenePlayer(shapeMorphScene);
    const callback = vi.fn();

    player.play(callback);

    expect(player.getCurrentShape()).toBe("circle");

    vi.advanceTimersByTime(shapeMorphScene.duration);

    expect(player.getCurrentShape()).toBe("square");
    expect(callback).toHaveBeenCalledTimes(1);

    player.destroy();
  });

  it("does not advance after playback is paused", () => {
    vi.useFakeTimers();

    const player = new ScenePlayer(shapeMorphScene);

    player.play(() => { });
    player.pause();

    vi.advanceTimersByTime(shapeMorphScene.duration * 2);

    expect(player.getCurrentShape()).toBe("circle");
    expect(player.isPlaying()).toBe(false);

    player.destroy();
  });

  it("stops manual Next at the last shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goToLast();

    expect(player.next()).toBe(3);
    expect(player.getCurrentShape()).toBe("triangle");
  });

  it("stops manual Previous at the first shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.previous()).toBe(0);
    expect(player.getCurrentShape()).toBe("circle");
  });

  it("loops to the first shape during automatic playback", () => {
    vi.useFakeTimers();

    const player = new ScenePlayer(shapeMorphScene);
    const callback = vi.fn();

    player.goToLast();
    player.play(callback);

    vi.advanceTimersByTime(shapeMorphScene.duration);

    expect(player.getCurrentShape()).toBe("circle");
    expect(player.getCurrentShapeIndex()).toBe(0);
    expect(callback).toHaveBeenCalledWith(0);

    player.destroy();
  });
});