import { describe, expect, it } from "vitest";

import { createShapeTargets, type ShapeType } from "@/lib/dotEngine";

const shapes: ShapeType[] = ["circle", "square", "line", "triangle"];
type Point = { x: number; y: number };

function expectPointNear(actual: Point, expected: Point): void {
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
}

function expectScaledLayout(
  width: number,
  height: number,
  scale: number
): void {
  const referenceCenter = { x: 400, y: 300 };
  const viewportCenter = { x: width / 2, y: height / 2 };

  for (const shape of shapes) {
    const reference = createShapeTargets(shape, 16, 800, 600);
    const scaled = createShapeTargets(shape, 16, width, height);

    expect(scaled).toHaveLength(reference.length);
    scaled.forEach((point, index) => {
      expectPointNear(point, {
        x: viewportCenter.x + (reference[index].x - referenceCenter.x) * scale,
        y: viewportCenter.y + (reference[index].y - referenceCenter.y) * scale,
      });
    });
  }
}

describe("T08 responsive canvas coordinate scaling", () => {
  it("preserves all four shapes at the original 800x600 design size", () => {
    expectPointNear(createShapeTargets("circle", 8, 800, 600)[0], {
      x: 550,
      y: 300,
    });
    expectPointNear(createShapeTargets("square", 8, 800, 600)[0], {
      x: 250,
      y: 150,
    });

    const line = createShapeTargets("line", 8, 800, 600);
    expectPointNear(line[0], { x: 160, y: 300 });
    expectPointNear(line[7], { x: 640, y: 300 });

    expectPointNear(createShapeTargets("triangle", 8, 800, 600)[0], {
      x: 400,
      y: 300 - 100 * Math.sqrt(3),
    });
  });

  it("halves all shape coordinates proportionally on a 400x300 canvas", () => {
    expectScaledLayout(400, 300, 0.5);
  });

  it("doubles all shape coordinates proportionally on a 1600x1200 canvas", () => {
    expectScaledLayout(1600, 1200, 2);
  });

  it("centers shapes in portrait mode and limits scale by the narrow width", () => {
    // 320/800 = 0.4, versus 720/600 = 1.2: width must win.
    expectScaledLayout(320, 720, 0.4);
  });

  it("limits ultrawide canvas scaling by height rather than stretching shapes", () => {
    // 1600/800 = 2, versus 600/600 = 1: height must win.
    expectScaledLayout(1600, 600, 1);
  });

  it("keeps every target within the canvas on common and tiny viewports", () => {
    for (const [width, height] of [
      [320, 240],
      [390, 844],
      [1024, 768],
      [1920, 1080],
      [240, 80],
      [40, 30],
    ]) {
      for (const shape of shapes) {
        const targets = createShapeTargets(shape, 101, width, height);

        expect(targets).toHaveLength(101);
        targets.forEach(({ x, y }) => {
          expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
          expect(x).toBeGreaterThanOrEqual(-1e-8);
          expect(y).toBeGreaterThanOrEqual(-1e-8);
          expect(x).toBeLessThanOrEqual(width + 1e-8);
          expect(y).toBeLessThanOrEqual(height + 1e-8);
        });
      }
    }
  });

  it("rejects non-positive or non-finite canvas dimensions", () => {
    for (const shape of shapes) {
      for (const invalid of [0, -10, NaN, Infinity, -Infinity]) {
        expect(() => createShapeTargets(shape, 8, invalid, 600)).toThrow(
          RangeError
        );
        expect(() => createShapeTargets(shape, 8, 800, invalid)).toThrow(
          RangeError
        );
      }

      expect(createShapeTargets(shape, 0, 800, 600)).toEqual([]);
    }
  });
});
