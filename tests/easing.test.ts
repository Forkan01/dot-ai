import { describe, expect, it } from "vitest";
import { applyEasing, type EasingType } from "@/lib/easing";

const modes: EasingType[] = [
  "linear",
  "ease-in",
  "ease-out",
  "ease-in-out",
];

describe("DOT animation easing (T07)", () => {
  it("preserves both animation endpoints for every easing mode", () => {
    for (const mode of modes) {
      expect(applyEasing(0, mode)).toBe(0);
      expect(applyEasing(1, mode)).toBe(1);
    }
  });

  it("keeps linear animation unchanged and uses it as the default", () => {
    for (const time of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
      expect(applyEasing(time, "linear")).toBeCloseTo(time, 12);
      expect(applyEasing(time)).toBeCloseTo(time, 12);
    }
  });

  it("ease-in starts slowly then accelerates", () => {
    expect(applyEasing(0.25, "ease-in")).toBeCloseTo(0.0625, 12);
    expect(applyEasing(0.5, "ease-in")).toBeCloseTo(0.25, 12);
    expect(applyEasing(0.75, "ease-in")).toBeCloseTo(0.5625, 12);
  });

  it("ease-out starts quickly then decelerates", () => {
    expect(applyEasing(0.25, "ease-out")).toBeCloseTo(0.4375, 12);
    expect(applyEasing(0.5, "ease-out")).toBeCloseTo(0.75, 12);
    expect(applyEasing(0.75, "ease-out")).toBeCloseTo(0.9375, 12);
  });

  it("ease-in-out accelerates, then decelerates symmetrically", () => {
    expect(applyEasing(0.25, "ease-in-out")).toBeCloseTo(0.125, 12);
    expect(applyEasing(0.5, "ease-in-out")).toBeCloseTo(0.5, 12);
    expect(applyEasing(0.75, "ease-in-out")).toBeCloseTo(0.875, 12);

    for (const t of [0.1, 0.2, 0.4]) {
      expect(applyEasing(t, "ease-in-out")).toBeCloseTo(
        1 - applyEasing(1 - t, "ease-in-out"),
        12
      );
    }
  });

  it("remains monotonic and within bounds throughout the transition", () => {
    for (const mode of modes) {
      let previous = 0;

      for (let i = 0; i <= 100; i++) {
        const value = applyEasing(i / 100, mode);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
        expect(value).toBeGreaterThanOrEqual(previous);
        previous = value;
      }
    }
  });

  it("clamps out-of-range finite progress and rejects non-finite progress", () => {
    for (const mode of modes) {
      expect(applyEasing(-0.5, mode)).toBe(0);
      expect(applyEasing(1.5, mode)).toBe(1);

      for (const invalid of [Number.NaN, Infinity, -Infinity]) {
        expect(() => applyEasing(invalid, mode)).toThrow(RangeError);
      }
    }
  });
});
