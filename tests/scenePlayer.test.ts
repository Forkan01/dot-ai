
import { describe, expect, it } from "vitest";

import { ScenePlayer } from "@/lib/scenePlayer";
import { shapeMorphScene } from "@/data/demos";
import type { Scene } from "@/types/scene";

const binarySearchScene: Scene = {
  name: "Binary Search",
  duration: 2000,
  shapes: ["line", "circle", "square"],
};

describe("ScenePlayer", () => {
  it("starts at the first shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.current()).toBe(0);
    expect(player.getCurrentShape()).toBe("circle");
  });

  it("moves to the next shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.next()).toBe(1);
    expect(player.getCurrentShape()).toBe("square");
  });

  it("moves to the previous shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goTo(2);

    expect(player.previous()).toBe(1);
    expect(player.getCurrentShape()).toBe("square");
  });

  it("does not move before the first shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.previous()).toBe(0);
    expect(player.isFirst()).toBe(true);
  });

  it("jumps to a valid index", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.goTo(3)).toBe(3);
    expect(player.getCurrentShape()).toBe("triangle");
  });

  it("ignores invalid indexes", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goTo(2);

    expect(player.goTo(-1)).toBe(2);
    expect(player.goTo(4)).toBe(2);
    expect(player.goTo(1.5)).toBe(2);
  });

  it("reports the correct shape count", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.total()).toBe(4);
    expect(player.getShapeCount()).toBe(4);
  });

  it("reports the correct progress", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.getProgress()).toBe(25);

    player.goTo(2);

    expect(player.getProgress()).toBe(75);

    player.goToLast();

    expect(player.getProgress()).toBe(100);
  });

  it("reports the current state correctly", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goTo(2);

    expect(player.getState()).toMatchObject({
      currentIndex: 2,
      totalShapes: 4,
      currentShape: "line",
      progress: 75,
      isFirst: false,
      isLast: false,
      isPlaying: false,
    });
  });

  it("resets to the first shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goToLast();

    expect(player.reset()).toBe(0);
    expect(player.getCurrentShape()).toBe("circle");
  });

  it("returns the correct shape for an index", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.getShapeAt(0)).toBe("circle");
    expect(player.getShapeAt(2)).toBe("line");
    expect(player.getShapeAt(4)).toBeUndefined();
  });

  it("returns the scene name and duration", () => {
    const player = new ScenePlayer(shapeMorphScene);

    expect(player.getSceneName()).toBe("Shape Morph Demo");
    expect(player.getDuration()).toBe(3000);
  });

  it("switches scenes and resets to the first shape", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goTo(2);
    player.setScene(binarySearchScene);

    expect(player.getScene()).toEqual(binarySearchScene);
    expect(player.getSceneName()).toBe("Binary Search");
    expect(player.current()).toBe(0);
    expect(player.getCurrentShape()).toBe("line");
    expect(player.total()).toBe(3);
    expect(player.getDuration()).toBe(2000);
  });

  it("stops and resets the player", () => {
    const player = new ScenePlayer(shapeMorphScene);

    player.goTo(2);

    expect(player.stop()).toBe(0);
    expect(player.isPlaying()).toBe(false);
    expect(player.getCurrentShape()).toBe("circle");
  });

  it("starts and pauses playback", () => {
    const player = new ScenePlayer(shapeMorphScene);
    const callback = () => {};

    expect(player.isPlaying()).toBe(false);

    player.play(callback);

    expect(player.isPlaying()).toBe(true);

    player.pause();

    expect(player.isPlaying()).toBe(false);
  });
});
