import { describe, expect, it } from "vitest";

import { createShapeTargets, type ShapeType } from "@/lib/dotEngine";
import {
  createVisualObject,
  createVisualObjectTargets,
  updateVisualObject,
  type ObjectPosition,
} from "@/lib/visualObjects";

function expectPointNear(
  actual: ObjectPosition,
  expected: ObjectPosition
): void {
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
}

describe("T10 semantic visual objects", () => {
  it("creates an identifiable, JSON-serializable shape with defaults", () => {
    const sun = createVisualObject({
      id: "sun",
      label: "Sun",
      shape: "circle",
    });

    expect(sun).toEqual({
      id: "sun",
      label: "Sun",
      shape: "circle",
      position: { x: 0.5, y: 0.5 },
      scale: 1,
      rotation: 0,
    });
    expect(JSON.parse(JSON.stringify(sun))).toEqual(sun);
  });

  it("rejects empty IDs, invalid shape types and empty labels", () => {
    for (const id of ["", " ", "\n\t"]) {
      expect(() => createVisualObject({ id, shape: "circle" })).toThrow(
        RangeError
      );
    }

    expect(() =>
      createVisualObject({
        id: "bad-shape",
        shape: "hexagon" as ShapeType,
      })
    ).toThrow(RangeError);

    expect(() =>
      createVisualObject({ id: "unnamed", shape: "line", label: "  " })
    ).toThrow(RangeError);
  });

  it("updates object properties without changing the original or its identity", () => {
    const initialPosition = { x: 0.25, y: 0.75 };
    const original = createVisualObject({
      id: "orbit",
      label: "Orbit",
      shape: "circle",
      position: initialPosition,
    });

    const updated = updateVisualObject(original, {
      label: "Planetary orbit",
      position: { x: 0.8, y: 0.4 },
      scale: 0.5,
      rotation: Math.PI / 4,
    });

    expect(updated).toMatchObject({
      id: "orbit",
      shape: "circle",
      label: "Planetary orbit",
      position: { x: 0.8, y: 0.4 },
      scale: 0.5,
      rotation: Math.PI / 4,
    });
    expect(original).toMatchObject({
      id: "orbit",
      shape: "circle",
      label: "Orbit",
      position: { x: 0.25, y: 0.75 },
      scale: 1,
      rotation: 0,
    });
    expect(original.position).not.toBe(initialPosition);
    expect(updated.position).not.toBe(original.position);
  });

  it("validates finite positions, nonzero positive scale and finite rotation", () => {
    for (const invalid of [NaN, Infinity, -Infinity]) {
      expect(() =>
        createVisualObject({
          id: "bad-x",
          shape: "circle",
          position: { x: invalid, y: 0.5 },
        })
      ).toThrow(RangeError);
      expect(() =>
        createVisualObject({
          id: "bad-y",
          shape: "circle",
          position: { x: 0.5, y: invalid },
        })
      ).toThrow(RangeError);
      expect(() =>
        createVisualObject({ id: "bad-rotation", shape: "line", rotation: invalid })
      ).toThrow(RangeError);
    }

    for (const scale of [0, -1, NaN, Infinity]) {
      expect(() =>
        createVisualObject({ id: "bad-scale", shape: "square", scale })
      ).toThrow(RangeError);
    }

    const triangle = createVisualObject({ id: "triangle", shape: "triangle" });
    expect(() => updateVisualObject(triangle, { scale: -2 })).toThrow(RangeError);

    // Off-canvas centers are permitted for future enter/exit animations.
    const entering = createVisualObject({
      id: "entering",
      shape: "circle",
      position: { x: -0.2, y: 1.2 },
    });
    expect(entering.position).toEqual({ x: -0.2, y: 1.2 });
  });

  it("preserves existing T08 geometry for every default centered shape", () => {
    for (const shape of [
      "circle", "square", "line", "triangle",
    ] as const) {
      const object = createVisualObject({ id: shape, shape });
      const targets = createVisualObjectTargets(object, 16, 800, 600);
      const legacy = createShapeTargets(shape, 16, 800, 600);

      expect(targets).toHaveLength(16);
      targets.forEach((point, index) =>
        expectPointNear(point, legacy[index])
      );
    }
  });

  it("positions objects using normalized coordinates on different canvases", () => {
    const object = createVisualObject({
      id: "planet",
      shape: "circle",
      position: { x: 0.25, y: 0.75 },
    });

    // Reference circle radius: 150 pixels.
    expectPointNear(createVisualObjectTargets(object, 4, 800, 600)[0], {
      x: 350,
      y: 450,
    });

    // Half-size canvas retains proportional circle radius: 75 pixels.
    expectPointNear(createVisualObjectTargets(object, 4, 400, 300)[0], {
      x: 175,
      y: 225,
    });
  });

  it("scales and rotates geometry around each object's own center", () => {
    const scaled = createVisualObject({
      id: "small-line",
      shape: "line",
      scale: 0.5,
    });

    const scaledTargets = createVisualObjectTargets(scaled, 2, 800, 600);
    expectPointNear(scaledTargets[0], { x: 280, y: 300 });
    expectPointNear(scaledTargets[1], { x: 520, y: 300 });

    const rotated = updateVisualObject(scaled, {
      rotation: Math.PI / 2,
      scale: 1,
    });
    const rotatedTargets = createVisualObjectTargets(rotated, 2, 800, 600);
    expectPointNear(rotatedTargets[0], { x: 400, y: 60 });
    expectPointNear(rotatedTargets[1], { x: 400, y: 540 });
  });

  it("keeps two instances of the same shape independent and does not mutate them", () => {
    const left = createVisualObject({
      id: "left-node",
      label: "Input",
      shape: "square",
      position: { x: 0.25, y: 0.5 },
    });
    const right = createVisualObject({
      id: "right-node",
      label: "Output",
      shape: "square",
      position: { x: 0.75, y: 0.5 },
    });
    const leftBefore = JSON.parse(JSON.stringify(left));
    const rightBefore = JSON.parse(JSON.stringify(right));

    const leftTargets = createVisualObjectTargets(left, 4, 800, 600);
    const rightTargets = createVisualObjectTargets(right, 4, 800, 600);

    expect(left.id).not.toBe(right.id);
    leftTargets.forEach((point, index) => {
      expectPointNear(rightTargets[index], { x: point.x + 400, y: point.y });
    });
    expect(left).toEqual(leftBefore);
    expect(right).toEqual(rightBefore);
  });

  it("handles zero dots and passes invalid count or viewport sizes to geometry validation", () => {
    const object = createVisualObject({ id: "empty", shape: "triangle" });

    expect(createVisualObjectTargets(object, 0, 800, 600)).toEqual([]);
    expect(() => createVisualObjectTargets(object, -1, 800, 600)).toThrow(
      RangeError
    );
    expect(() => createVisualObjectTargets(object, 2, 0, 600)).toThrow(
      RangeError
    );
    expect(() => createVisualObjectTargets(object, 2, 800, NaN)).toThrow(
      RangeError
    );
  });
});
