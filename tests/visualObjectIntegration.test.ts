import { describe, expect, it } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  beginDotTransition,
  updateDotTransition,
} from "@/lib/dotTransition";
import { applyVisualObject } from "@/lib/scenePlayer";
import {
  createVisualObject,
  createVisualObjectTargets,
  updateVisualObject,
} from "@/lib/visualObjects";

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

function expectTargetsNear(
  actual: readonly Dot[],
  expected: readonly { x: number; y: number }[]
): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expect(actual[i].targetX).toBeCloseTo(expected[i].x, 8);
    expect(actual[i].targetY).toBeCloseTo(expected[i].y, 8);
  }
}

describe("T10 semantic object to dot animation integration", () => {
  it("reuses optimal particle matching for a translated, scaled object", () => {
    const object = createVisualObject({
      id: "planet",
      shape: "circle",
      position: { x: 0.25, y: 0.5 },
      scale: 0.5,
    });
    const targets = createVisualObjectTargets(object, 4, 800, 600);
    const dots = [...targets].reverse().map((point, i) =>
      makeDot(i + 10, point.x, point.y)
    );

    applyVisualObject(dots, object, 800, 600);

    // All dots are already on the shape: optimal matching keeps them still.
    expectTargetsNear(dots, [...targets].reverse());
    expect(dots.map((dot) => dot.id)).toEqual([10, 11, 12, 13]);
  });

  it("independently moves an existing group between two semantic objects", () => {
    const left = createVisualObject({
      id: "input",
      label: "Input",
      shape: "square",
      position: { x: 0.25, y: 0.5 },
    });
    const right = createVisualObject({
      id: "output",
      label: "Output",
      shape: "square",
      position: { x: 0.75, y: 0.5 },
    });
    const dots = createVisualObjectTargets(left, 4, 800, 600)
      .map((point, id) => makeDot(id, point.x, point.y));
    const before = JSON.parse(JSON.stringify({ left, right }));

    applyVisualObject(dots, left, 800, 600);
    expectTargetsNear(dots, createVisualObjectTargets(left, 4, 800, 600));

    applyVisualObject(dots, right, 800, 600);
    // Square sampling remains in the same order under pure translation.
    expectTargetsNear(dots, createVisualObjectTargets(right, 4, 800, 600));
    expect({ left, right }).toEqual(before);
  });

  it("preserves dot identity, appearance and live positions", () => {
    const object = createVisualObject({
      id: "connector",
      shape: "line",
      rotation: Math.PI / 2,
    });
    const dots = [makeDot(42, 160), makeDot(17, 640)];
    dots[0].radius = 6;
    dots[1].opacity = 0.25;
    const initial = dots.map(({ id, x, y, radius, opacity }) => ({
      id, x, y, radius, opacity,
    }));

    applyVisualObject(dots, object, 800, 600);

    expect(dots.map(({ id, x, y, radius, opacity }) => ({
      id, x, y, radius, opacity,
    }))).toEqual(initial);
    // 90-degree rotation may leave tiny floating-point cosine residuals.
    dots.forEach((dot) => expect(dot.targetX).toBeCloseTo(400, 8));
    expect(dots.map((dot) => dot.targetY).sort((a, b) => a - b))
      .toEqual([60, 540]);
  });

  it("can retarget an object mid-transition without teleporting dots", () => {
    const left = createVisualObject({
      id: "node",
      shape: "line",
      position: { x: 0.25, y: 0.5 },
    });
    const right = updateVisualObject(left, {
      position: { x: 0.75, y: 0.5 },
    });
    const dots = [makeDot(0, 160), makeDot(1, 640)];

    applyVisualObject(dots, left, 800, 600);
    const first = beginDotTransition(dots, 1000, 0, "ease-in-out");
    updateDotTransition(first, 500);
    expect(dots[0].x).toBeCloseTo(60, 8);
    expect(dots[1].x).toBeCloseTo(540, 8);

    applyVisualObject(dots, right, 800, 600);
    expect(dots[0].x).toBeCloseTo(60, 8);
    expect(dots[1].x).toBeCloseTo(540, 8);
    expect(dots.map((dot) => dot.targetX)).toEqual([360, 840]);

    const second = beginDotTransition(dots, 1000, 500, "ease-in-out");
    updateDotTransition(second, 1000);
    expect(dots[0].x).toBeCloseTo(210, 8);
    expect(dots[1].x).toBeCloseTo(690, 8);
    expect(updateDotTransition(second, 1500)).toBe(true);
    expect(dots.map((dot) => dot.x)).toEqual([360, 840]);
  });

  it("handles empty particles and resizing without changing the object", () => {
    const object = createVisualObject({
      id: "mobile",
      shape: "triangle",
      position: { x: 0.4, y: 0.6 },
    });
    const empty: Dot[] = [];
    const snapshot = JSON.parse(JSON.stringify(object));

    expect(() => applyVisualObject(empty, object, 320, 568)).not.toThrow();
    expect(empty).toEqual([]);

    const dots = [makeDot(7, 160)];
    applyVisualObject(dots, object, 800, 600);
    const desktopTarget = { x: dots[0].targetX, y: dots[0].targetY };
    applyVisualObject(dots, object, 400, 300);

    expect(dots[0].targetX).toBeCloseTo(desktopTarget.x / 2, 8);
    expect(dots[0].targetY).toBeCloseTo(desktopTarget.y / 2, 8);
    expect(object).toEqual(snapshot);
  });

  it("rejects invalid viewport dimensions without modifying dot targets", () => {
    const object = createVisualObject({ id: "shape", shape: "circle" });
    const dots = [makeDot(1, 10), makeDot(2, 20)];
    const before = dots.map((dot) => ({ ...dot }));

    expect(() => applyVisualObject(dots, object, 0, 600)).toThrow(RangeError);
    expect(() => applyVisualObject(dots, object, 800, NaN)).toThrow(RangeError);
    expect(dots).toEqual(before);
  });
});
