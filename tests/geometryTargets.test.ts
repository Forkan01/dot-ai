import { describe, expect, it } from "vitest";

import {
  createShapeTargets,
  createSquareTargets,
  createTriangleTargets,
} from "@/lib/dotEngine";

function expectPointNear(
  actual: { x: number; y: number },
  expected: { x: number; y: number }
): void {
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
}

describe("DOT geometric target sampling", () => {
  it("walks around a square in perimeter order with even spacing", () => {
    const targets = createSquareTargets(8, 0, 0, 20);

    const expected = [
      { x: -10, y: -10 },
      { x: 0, y: -10 },
      { x: 10, y: -10 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: -10, y: 10 },
      { x: -10, y: 0 },
    ];

    expect(targets).toHaveLength(expected.length);
    targets.forEach((target, index) =>
      expectPointNear(target, expected[index])
    );
  });

  it("places an arbitrary number of square targets on its perimeter", () => {
    const targets = createSquareTargets(10, 0, 0, 20);
    const perimeterLength = 80;

    const distanceFromTopLeft = ({ x, y }: { x: number; y: number }) => {
      if (Math.abs(y + 10) < 1e-8) return x + 10;
      if (Math.abs(x - 10) < 1e-8) return 20 + y + 10;
      if (Math.abs(y - 10) < 1e-8) return 40 + 10 - x;
      if (Math.abs(x + 10) < 1e-8) return 60 + 10 - y;
      throw new Error("Target is not on the square perimeter");
    };

    expect(targets).toHaveLength(10);
    targets.forEach((point, index) => {
      expect(distanceFromTopLeft(point)).toBeCloseTo(
        (index * perimeterLength) / targets.length,
        8
      );
    });
  });

  it("samples an equilateral triangle in edge order", () => {
    const centerX = 50;
    const centerY = 40;
    const size = 20;
    const height = (size * Math.sqrt(3)) / 2;

    const vertices = [
      { x: centerX, y: centerY - (2 * height) / 3 },
      { x: centerX - size / 2, y: centerY + height / 3 },
      { x: centerX + size / 2, y: centerY + height / 3 },
    ];

    const targets = createTriangleTargets(6, centerX, centerY, size);
    expect(targets).toHaveLength(6);

    vertices.forEach((vertex, edgeIndex) => {
      const next = vertices[(edgeIndex + 1) % 3];
      expectPointNear(targets[edgeIndex * 2], vertex);
      expectPointNear(targets[edgeIndex * 2 + 1], {
        x: (vertex.x + next.x) / 2,
        y: (vertex.y + next.y) / 2,
      });
    });
  });

  it("handles zero, one, and non-divisible particle budgets", () => {
    for (const makeTargets of [
      (count: number) => createSquareTargets(count, 0, 0, 20),
      (count: number) => createTriangleTargets(count, 0, 0, 20),
    ]) {
      expect(makeTargets(0)).toEqual([]);
      for (const count of [1, 5, 7, 101]) {
        const targets = makeTargets(count);
        expect(targets).toHaveLength(count);
        expect(
          targets.every(
            ({ x, y }) => Number.isFinite(x) && Number.isFinite(y)
          )
        ).toBe(true);
      }
    }
  });

  it("preserves the four existing shape generator entry points", () => {
    for (const shape of ["circle", "square", "line", "triangle"] as const) {
      const targets = createShapeTargets(shape, 100, 800, 600);
      expect(targets).toHaveLength(100);
      expect(
        targets.every(
          ({ x, y }) => Number.isFinite(x) && Number.isFinite(y)
        )
      ).toBe(true);
    }
  });
});
