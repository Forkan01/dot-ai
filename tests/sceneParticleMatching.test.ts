import { describe, expect, it } from "vitest";

import {
  createShapeTargets,
  type Dot,
  type ShapeType,
} from "@/lib/dotEngine";
import {
  beginDotTransition,
  updateDotTransition,
} from "@/lib/dotTransition";
import { applySceneShape } from "@/lib/scenePlayer";
import type { Scene } from "@/types/scene";

const lineScene: Scene = {
  name: "Matching integration",
  duration: 1000,
  shapes: ["line"],
};

function makeDot(id: number, x: number, y = 300): Dot {
  return {
    id,
    x,
    y,
    targetX: x,
    targetY: y,
    radius: 3,
    opacity: 1,
  };
}

function squaredTravel(dots: readonly Dot[], targets: readonly { x: number; y: number }[]) {
  return dots.reduce((cost, dot, index) => {
    const dx = dot.x - targets[index].x;
    const dy = dot.y - targets[index].y;
    return cost + dx * dx + dy * dy;
  }, 0);
}

describe("T09 scene shape particle matching integration", () => {
  it("assigns reversed line targets without unnecessary motion", () => {
    // createLineTargets(2) returns (160,300), then (640,300).
    // The two dots are deliberately arranged in the opposite order.
    const dots = [makeDot(8, 640), makeDot(3, 160)];

    applySceneShape(dots, lineScene, 0, 800, 600);

    expect(dots.map(({ targetX, targetY }) => ({ x: targetX, y: targetY })))
      .toEqual([{ x: 640, y: 300 }, { x: 160, y: 300 }]);
    expect(dots.map((dot) => dot.id)).toEqual([8, 3]);
    expect(dots.map(({ x, y }) => ({ x, y })))
      .toEqual([{ x: 640, y: 300 }, { x: 160, y: 300 }]);
  });

  it("uses current positions instead of stale destination positions", () => {
    const dots = [makeDot(0, 640), makeDot(1, 160)];
    dots[0].targetX = 160;
    dots[1].targetX = 640;

    applySceneShape(dots, lineScene, 0, 800, 600);

    expect(dots.map((dot) => dot.targetX)).toEqual([640, 160]);
  });

  it("never increases the optimal squared travel cost across all four shapes", () => {
    for (const shape of [
      "circle", "square", "line", "triangle",
    ] as ShapeType[]) {
      const scene: Scene = {
        name: shape,
        duration: 1000,
        shapes: [shape],
      };
      const originalTargets = createShapeTargets(shape, 12, 800, 600);
      const dots = [...originalTargets]
        .reverse()
        .map((point, id) => makeDot(id, point.x, point.y));

      const indexedCost = squaredTravel(dots, originalTargets);
      expect(indexedCost).toBeGreaterThan(0);

      applySceneShape(dots, scene, 0, 800, 600);

      const matchedTargets = dots.map((dot) => ({
        x: dot.targetX,
        y: dot.targetY,
      }));

      expect(squaredTravel(dots, matchedTargets)).toBeLessThanOrEqual(indexedCost);
      expect(squaredTravel(dots, matchedTargets)).toBeCloseTo(0, 8);
      // The matcher changes which target each dot receives, not the shapes.
      expect(matchedTargets.map((p) => JSON.stringify(p)).sort()).toEqual(
        originalTargets.map((p) => JSON.stringify(p)).sort()
      );
    }
  });

  it("can retarget in the middle of an existing precise transition", () => {
    const dots = [makeDot(0, 160), makeDot(1, 640)];
    dots[0].targetX = 640;
    dots[1].targetX = 160;

    const first = beginDotTransition(dots, 1000, 0, "ease-in-out");
    updateDotTransition(first, 250);

    // ease-in-out at 0.25 = 0.125.
    expect(dots[0].x).toBeCloseTo(220, 8);
    expect(dots[1].x).toBeCloseTo(580, 8);

    applySceneShape(dots, lineScene, 0, 800, 600);

    expect(dots.map((dot) => dot.targetX)).toEqual([160, 640]);
    expect(dots[0].x).toBeCloseTo(220, 8);
    expect(dots[1].x).toBeCloseTo(580, 8);

    const second = beginDotTransition(dots, 1000, 250, "ease-in-out");
    updateDotTransition(second, 750);
    expect(dots[0].x).toBeCloseTo(190, 8);
    expect(dots[1].x).toBeCloseTo(610, 8);
    expect(updateDotTransition(second, 1250)).toBe(true);
    expect(dots.map((dot) => dot.x)).toEqual([160, 640]);
  });

  it("keeps invalid shape-index operations as no-ops", () => {
    const dots = [makeDot(1, 200), makeDot(2, 600)];
    const before = dots.map((dot) => ({ ...dot }));
    applySceneShape(dots, lineScene, 9, 800, 600);
    expect(dots).toEqual(before);
  });

  it("handles an empty set of dots and a single dot", () => {
    const empty: Dot[] = [];
    expect(() => applySceneShape(empty, lineScene, 0, 800, 600)).not.toThrow();
    expect(empty).toEqual([]);

    const one = [makeDot(99, 640)];
    applySceneShape(one, lineScene, 0, 800, 600);

    expect(one).toMatchObject([
      { id: 99, x: 640, targetX: 160, targetY: 300 },
    ]);
  });
});
