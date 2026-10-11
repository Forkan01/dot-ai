import { describe, expect, it } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  beginDotTransition,
  updateDotTransition,
} from "@/lib/dotTransition";

function makeDot(
  id: number,
  x: number,
  y: number,
  targetX: number,
  targetY: number
): Dot {
  return { id, x, y, targetX, targetY, radius: 3, opacity: 1 };
}

describe("Precise DOT transitions (T06)", () => {
  it("does not jump at creation and reaches exact positions over the duration", () => {
    const dot = makeDot(1, 0, 10, 100, 70);
    const transition = beginDotTransition([dot], 1000, 2000);

    expect({ x: dot.x, y: dot.y }).toEqual({ x: 0, y: 10 });

    expect(updateDotTransition(transition, 2250)).toBe(false);
    expect(dot.x).toBeCloseTo(25, 10);
    expect(dot.y).toBeCloseTo(25, 10);

    expect(updateDotTransition(transition, 2500)).toBe(false);
    expect(dot.x).toBeCloseTo(50, 10);
    expect(dot.y).toBeCloseTo(40, 10);

    expect(updateDotTransition(transition, 3000)).toBe(true);
    expect(dot.x).toBe(100);
    expect(dot.y).toBe(70);
  });

  it("finishes exactly after a skipped frame and never overshoots", () => {
    const dot = makeDot(1, 0, 0, 100, -100);
    const transition = beginDotTransition([dot], 1000, 0);

    expect(updateDotTransition(transition, 2000)).toBe(true);
    expect(dot.x).toBe(100);
    expect(dot.y).toBe(-100);

    expect(updateDotTransition(transition, 9000)).toBe(true);
    expect(dot.x).toBe(100);
    expect(dot.y).toBe(-100);
  });

  it("produces the same position regardless of frame subdivision", () => {
    const a = makeDot(1, 10, -10, 110, 190);
    const b = makeDot(1, 10, -10, 110, 190);
    const ta = beginDotTransition([a], 1000, 100);
    const tb = beginDotTransition([b], 1000, 100);

    updateDotTransition(ta, 600);
    for (const time of [200, 300, 450, 600]) {
      updateDotTransition(tb, time);
    }

    expect(a.x).toBeCloseTo(b.x, 10);
    expect(a.y).toBeCloseTo(b.y, 10);
    expect(a.x).toBeCloseTo(60, 10);
    expect(a.y).toBeCloseTo(90, 10);
  });

  it("retargets from a dot's current position without jumping", () => {
    const dot = makeDot(1, 0, 0, 100, 0);
    const first = beginDotTransition([dot], 1000, 0);
    updateDotTransition(first, 500);

    expect(dot.x).toBeCloseTo(50, 10);
    dot.targetX = 200;

    const second = beginDotTransition([dot], 1000, 500);
    expect(dot.x).toBeCloseTo(50, 10);

    updateDotTransition(second, 1000);
    expect(dot.x).toBeCloseTo(125, 10);

    updateDotTransition(second, 1500);
    expect(dot.x).toBe(200);
  });

  it("animates multiple dots while preserving identity and appearance", () => {
    const dots = [
      makeDot(7, 0, 0, 50, 100),
      makeDot(8, 30, 40, -20, -60),
    ];
    dots[1].radius = 5;
    dots[1].opacity = 0.4;

    const transition = beginDotTransition(dots, 400, 1000);
    updateDotTransition(transition, 1200);

    expect(dots.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 25, y: 50 },
      { x: 5, y: -10 },
    ]);
    expect(dots.map((dot) => dot.id)).toEqual([7, 8]);
    expect(dots.map((dot) => dot.radius)).toEqual([3, 5]);
    expect(dots.map((dot) => dot.opacity)).toEqual([1, 0.4]);
  });

  it("supports zero-duration transitions and clamps time before the start", () => {
    const instant = makeDot(1, 0, 0, 20, 30);
    const instantTransition = beginDotTransition([instant], 0, 100);

    expect(updateDotTransition(instantTransition, 100)).toBe(true);
    expect(instant.x).toBe(20);
    expect(instant.y).toBe(30);

    const dot = makeDot(2, 5, 6, 100, 200);
    const transition = beginDotTransition([dot], 1000, 100);

    expect(updateDotTransition(transition, 50)).toBe(false);
    expect(dot.x).toBe(5);
    expect(dot.y).toBe(6);
  });

  it("rejects invalid durations and timestamps", () => {
    const dots = [makeDot(1, 0, 0, 10, 10)];

    for (const duration of [-1, Number.NaN, Infinity]) {
      expect(() => beginDotTransition(dots, duration, 0)).toThrow(RangeError);
    }

    expect(() => beginDotTransition(dots, 1000, Number.NaN)).toThrow(RangeError);

    const transition = beginDotTransition(dots, 1000, 0);
    expect(() => updateDotTransition(transition, Infinity)).toThrow(RangeError);
  });
});
