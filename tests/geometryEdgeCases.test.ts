import { describe, expect, it } from "vitest";

import {
  createCircleTargets,
  createLineTargets,
  createSquareTargets,
  createTriangleTargets,
} from "@/lib/dotEngine";

type Point = { x: number; y: number };

function expectPointNear(actual: Point, expected: Point): void {
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
}

describe("DOT geometry edge cases (T05)", () => {
  it("samples a circle at equally spaced angles and preserves its radius", () => {
    const center = { x: 12, y: -7 };
    const radius = 15;
    const count = 8;
    const targets = createCircleTargets(count, center.x, center.y, radius);

    expect(targets).toHaveLength(count);
    targets.forEach((point, i) => {
      expect(Math.hypot(point.x - center.x, point.y - center.y)).toBeCloseTo(radius, 8);
      const angle = (i / count) * 2 * Math.PI;
      expectPointNear(point, {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      });
    });
  });

  it("includes both line endpoints and samples intermediate points evenly", () => {
    const targets = createLineTargets(5, -10, 20, 30, -20);

    expect(targets).toHaveLength(5);
    targets.forEach((point, i) => {
      expectPointNear(point, { x: -10 + i * 10, y: 20 - i * 10 });
    });
  });

  it("returns no targets for zero particles and the correct first target for one", () => {
    expect(createCircleTargets(0, 3, 4, 5)).toEqual([]);
    expect(createSquareTargets(0, 3, 4, 10)).toEqual([]);
    expect(createLineTargets(0, 1, 2, 3, 4)).toEqual([]);
    expect(createTriangleTargets(0, 3, 4, 10)).toEqual([]);

    expectPointNear(createCircleTargets(1, 3, 4, 5)[0], { x: 8, y: 4 });
    expectPointNear(createSquareTargets(1, 3, 4, 10)[0], { x: -2, y: -1 });
    expectPointNear(createLineTargets(1, 1, 2, 3, 4)[0], { x: 1, y: 2 });

    const triangleHeight = (10 * Math.sqrt(3)) / 2;
    expectPointNear(createTriangleTargets(1, 3, 4, 10)[0], {
      x: 3,
      y: 4 - (2 / 3) * triangleHeight,
    });
  });

  it("keeps degenerate geometry finite and centered", () => {
    const center = { x: -25, y: 60 };

    for (const targets of [
      createCircleTargets(9, center.x, center.y, 0),
      createSquareTargets(9, center.x, center.y, 0),
      createLineTargets(9, center.x, center.y, center.x, center.y),
      createTriangleTargets(9, center.x, center.y, 0),
    ]) {
      expect(targets).toHaveLength(9);
      targets.forEach((point) => expectPointNear(point, center));
    }
  });

  it("places seven triangle targets at equal distances along its perimeter", () => {
    const size = 30;
    const height = (size * Math.sqrt(3)) / 2;
    const vertices: Point[] = [
      { x: 0, y: -(2 / 3) * height },
      { x: -size / 2, y: height / 3 },
      { x: size / 2, y: height / 3 },
    ];

    const targets = createTriangleTargets(7, 0, 0, size);
    expect(targets).toHaveLength(7);

    targets.forEach((point, i) => {
      let perimeterDistance: number | undefined;

      for (let edge = 0; edge < 3; edge++) {
        const start = vertices[edge];
        const end = vertices[(edge + 1) % 3];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const t = ((point.x - start.x) * dx + (point.y - start.y) * dy) / (size * size);
        const cross = (point.x - start.x) * dy - (point.y - start.y) * dx;

        if (t >= -1e-9 && t <= 1 + 1e-9 && Math.abs(cross) < 1e-7) {
          perimeterDistance = (edge + t) * size;
          break;
        }
      }

      expect(perimeterDistance).toBeDefined();
      expect(perimeterDistance!).toBeCloseTo((i * 3 * size) / 7, 8);
    });
  });

  it("rejects invalid particle counts rather than generating inconsistent targets", () => {
    const generators = [
      (count: number) => createCircleTargets(count, 0, 0, 10),
      (count: number) => createSquareTargets(count, 0, 0, 10),
      (count: number) => createLineTargets(count, 0, 0, 10, 0),
      (count: number) => createTriangleTargets(count, 0, 0, 10),
    ];

    for (const generator of generators) {
      for (const count of [-1, 1.5, Number.NaN]) {
        expect(() => generator(count)).toThrow(RangeError);
      }
    }
  });
});
