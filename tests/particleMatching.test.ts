import { describe, expect, it } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  matchDotsToTargets,
  type ParticleTarget,
} from "@/lib/particleMatching";

function makeDot(id: number, x: number, y = 0): Dot {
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

function squaredTravel(dots: readonly Dot[], matched: readonly ParticleTarget[]) {
  return dots.reduce((total, dot, i) => {
    const dx = dot.x - matched[i].x;
    const dy = dot.y - matched[i].y;
    return total + dx * dx + dy * dy;
  }, 0);
}

describe("T09 one-to-one particle matching", () => {
  it("reorders reversed targets so nearby dots need not cross", () => {
    const dots = [makeDot(5, 0), makeDot(6, 100)];
    const targets = [{ x: 100, y: 0 }, { x: 0, y: 0 }];

    expect(matchDotsToTargets(dots, targets)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]);
  });

  it("finds a global minimum where simple nearest-pair greedy matching fails", () => {
    // A global nearest-pair greedy strategy would assign 5->6 and 4->3,
    // forcing 0->10 for a squared travel cost of 102.
    // The optimal one-to-one assignment has cost 38.
    const dots = [makeDot(0, 0), makeDot(1, 4), makeDot(2, 5)];
    const targets = [
      { x: 3, y: 0 },
      { x: 6, y: 0 },
      { x: 10, y: 0 },
    ];

    const matched = matchDotsToTargets(dots, targets);

    expect(matched).toEqual(targets);
    expect(squaredTravel(dots, matched)).toBe(38);
  });

  it("matches using current particle positions, not their previous targets", () => {
    const dots = [makeDot(7, 10), makeDot(8, 90)];
    dots[0].targetX = 90;
    dots[1].targetX = 10;

    const matched = matchDotsToTargets(dots, [
      { x: 90, y: 0 },
      { x: 10, y: 0 },
    ]);

    expect(matched).toEqual([
      { x: 10, y: 0 },
      { x: 90, y: 0 },
    ]);
  });

  it("uses both x and y coordinates for an optimal 2D assignment", () => {
    const dots = [
      makeDot(0, 0, 0),
      makeDot(1, 10, 0),
      makeDot(2, 0, 10),
      makeDot(3, 10, 10),
    ];
    const targets = [
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 10, y: 0 },
      { x: 0, y: 0 },
    ];

    const matched = matchDotsToTargets(dots, targets);

    expect(matched).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 },
      { x: 10, y: 10 },
    ]);
    expect(squaredTravel(dots, matched)).toBe(0);
  });

  it("does not mutate the dots, their identities, or the original target list", () => {
    const dots = [makeDot(17, 0), makeDot(42, 100)];
    dots[0].radius = 5;
    dots[1].opacity = 0.4;
    const targets = [{ x: 100, y: 0 }, { x: 0, y: 0 }];
    const initialDots = dots.map((dot) => ({ ...dot }));
    const initialTargets = targets.map((target) => ({ ...target }));

    const matched = matchDotsToTargets(dots, targets);

    expect(matched).not.toBe(targets);
    expect(dots).toEqual(initialDots);
    expect(targets).toEqual(initialTargets);
    expect(dots.map((dot) => dot.id)).toEqual([17, 42]);
  });

  it("is deterministic with equal-cost ties and still assigns every target once", () => {
    const dots = [makeDot(0, 0), makeDot(1, 0)];
    const targets = [{ x: 1, y: 0 }, { x: -1, y: 0 }];

    const first = matchDotsToTargets(dots, targets);

    expect(matchDotsToTargets(dots, targets)).toEqual(first);
    expect(matchDotsToTargets(dots, targets)).toEqual(first);
    expect(first).toHaveLength(2);
    expect(first).toEqual(expect.arrayContaining(targets));
  });

  it("handles zero particles and a single particle", () => {
    expect(matchDotsToTargets([], [])).toEqual([]);
    expect(matchDotsToTargets([makeDot(9, 8, 7)], [{ x: 2, y: 3 }])).toEqual([
      { x: 2, y: 3 },
    ]);
  });

  it("rejects mismatched counts and non-finite dot or target coordinates", () => {
    const dot = makeDot(1, 0);

    expect(() => matchDotsToTargets([dot], [])).toThrow(RangeError);
    expect(() => matchDotsToTargets([], [{ x: 0, y: 0 }])).toThrow(
      RangeError
    );

    for (const invalid of [NaN, Infinity, -Infinity]) {
      expect(() =>
        matchDotsToTargets([{ ...dot, x: invalid }], [{ x: 1, y: 1 }])
      ).toThrow(RangeError);
      expect(() =>
        matchDotsToTargets([{ ...dot, y: invalid }], [{ x: 1, y: 1 }])
      ).toThrow(RangeError);
      expect(() =>
        matchDotsToTargets([dot], [{ x: invalid, y: 1 }])
      ).toThrow(RangeError);
      expect(() =>
        matchDotsToTargets([dot], [{ x: 1, y: invalid }])
      ).toThrow(RangeError);
    }
  });

  it("matches 100 reordered targets uniquely without changing particle order", () => {
    const dots = Array.from({ length: 100 }, (_, i) => makeDot(i, i * 10));
    const targets = Array.from({ length: 100 }, (_, i) => ({
      x: (99 - i) * 10,
      y: 0,
    }));

    const matched = matchDotsToTargets(dots, targets);

    expect(matched).toHaveLength(dots.length);
    expect(squaredTravel(dots, matched)).toBe(0);
    expect(dots.map((dot) => dot.id)).toEqual(
      Array.from({ length: 100 }, (_, i) => i)
    );
  });
});
