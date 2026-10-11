import { describe, expect, it } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  beginDotTransition,
  updateDotTransition,
} from "@/lib/dotTransition";

function dotAt(start: number, target: number): Dot {
  return {
    id: 0,
    x: start,
    y: 0,
    targetX: target,
    targetY: 0,
    radius: 3,
    opacity: 1,
  };
}

describe("T07 easing integration with precise dot transitions", () => {
  it("keeps the existing three-argument API linear by default", () => {
    const dot = dotAt(0, 100);
    const transition = beginDotTransition([dot], 1000, 100);

    expect(transition.easing).toBe("linear");
    expect(updateDotTransition(transition, 350)).toBe(false);
    expect(dot.x).toBeCloseTo(25, 10);
    expect(updateDotTransition(transition, 1100)).toBe(true);
    expect(dot.x).toBe(100);
  });

  it("applies ease-in and ease-out to particle movement", () => {
    const easeInDot = dotAt(0, 100);
    const easeOutDot = dotAt(0, 100);

    const easeIn = beginDotTransition([easeInDot], 1000, 0, "ease-in");
    const easeOut = beginDotTransition([easeOutDot], 1000, 0, "ease-out");

    updateDotTransition(easeIn, 250);
    updateDotTransition(easeOut, 250);

    expect(easeInDot.x).toBeCloseTo(6.25, 10);
    expect(easeOutDot.x).toBeCloseTo(43.75, 10);

    expect(updateDotTransition(easeIn, 1000)).toBe(true);
    expect(updateDotTransition(easeOut, 1000)).toBe(true);
    expect(easeInDot.x).toBe(100);
    expect(easeOutDot.x).toBe(100);
  });

  it("uses ease-in-out without changing the exact finish time", () => {
    const dot = dotAt(0, 100);
    const transition = beginDotTransition([dot], 1000, 500, "ease-in-out");

    expect(updateDotTransition(transition, 750)).toBe(false);
    expect(dot.x).toBeCloseTo(12.5, 10);

    expect(updateDotTransition(transition, 1000)).toBe(false);
    expect(dot.x).toBeCloseTo(50, 10);

    expect(updateDotTransition(transition, 1250)).toBe(false);
    expect(dot.x).toBeCloseTo(87.5, 10);

    expect(updateDotTransition(transition, 1500)).toBe(true);
    expect(dot.x).toBe(100);
    expect(updateDotTransition(transition, 1600)).toBe(true);
    expect(dot.x).toBe(100);
  });

  it("can interrupt an eased transition without jumping", () => {
    const dot = dotAt(0, 100);
    const first = beginDotTransition([dot], 1000, 0, "ease-in-out");

    updateDotTransition(first, 250);
    expect(dot.x).toBeCloseTo(12.5, 10);

    dot.targetX = 200;
    const second = beginDotTransition([dot], 1000, 250, "ease-in-out");

    expect(dot.x).toBeCloseTo(12.5, 10);
    expect(updateDotTransition(second, 750)).toBe(false);
    expect(dot.x).toBeCloseTo(106.25, 10);

    expect(updateDotTransition(second, 1250)).toBe(true);
    expect(dot.x).toBe(200);
  });
});
