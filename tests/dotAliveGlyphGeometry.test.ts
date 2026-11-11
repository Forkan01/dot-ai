import { describe, expect, it } from "vitest";
import {
  sampleDotAliveGlyphInk, allocateDotAliveGlyphCounts,
  matchDotAliveTargets,
} from "../lib/dotAliveGlyphGeometry";

function mask(
  width: number, height: number,
  visible: (x: number, y: number) => boolean,
): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (visible(x, y)) rgba[(y * width + x) * 4 + 3] = 255;
    }
  }
  return rgba;
}

describe("DOT Alive C1 — balanced spatial glyph geometry and morph mapping", () => {
  it("produces distinct pixel targets from a filled glyph mask", () => {
    const data = mask(50, 30, (x, y) =>
      x >= 3 && x <= 46 && y >= 4 && y <= 25);
    const samples = sampleDotAliveGlyphInk(data, 50, 30, 220);
    expect(samples).toHaveLength(220);
    expect(new Set(samples.map(p => p.x + "," + p.y)).size).toBe(220);
    expect(samples.every(p =>
      p.x >= 3 && p.x <= 46 && p.y >= 4 && p.y <= 25)).toBe(true);
  });

  it("distributes glyph targets across the whole glyph rather than one edge", () => {
    const data = mask(80, 30, (x, y) =>
      (x < 13 || x > 66 || (x > 30 && x < 50)) &&
      y >= 4 && y < 27);
    const samples = sampleDotAliveGlyphInk(data, 80, 30, 240);
    expect(samples.filter(p => p.x < 20).length).toBeGreaterThan(25);
    expect(samples.filter(p => p.x > 60).length).toBeGreaterThan(25);
    expect(samples.filter(p => p.x >= 30 && p.x < 50).length)
      .toBeGreaterThan(25);
  });

  it("is byte-for-byte stable for the same glyph mask", () => {
    const data = mask(27, 22, (x, y) => x > 2 && x < 24 && y % 3 !== 0);
    expect(sampleDotAliveGlyphInk(data, 27, 22, 88))
      .toEqual(sampleDotAliveGlyphInk(data, 27, 22, 88));
  });

  it("preserves empty masks and zero sample requests", () => {
    expect(sampleDotAliveGlyphInk(mask(20, 20, () => false), 20, 20, 50))
      .toEqual([]);
    expect(sampleDotAliveGlyphInk(mask(20, 20, () => true), 20, 20, 0))
      .toEqual([]);
  });

  it("rejects malformed image buffers, dimensions and counts", () => {
    expect(() => sampleDotAliveGlyphInk(new Uint8ClampedArray(4), 20, 20, 5))
      .toThrow();
    for (const n of [-1, 1.2, NaN, Infinity, 4001]) {
      expect(() => sampleDotAliveGlyphInk(mask(2, 2, () => true), 2, 2, n))
        .toThrow();
    }
    expect(() => sampleDotAliveGlyphInk(new Uint8ClampedArray(), 0, 1, 2))
      .toThrow();
  });

  it("preserves exactly the requested total across varied glyph ink areas", () => {
    const result = allocateDotAliveGlyphCounts([85, 90, 5, 120, 0, 40], 320);
    expect(result.reduce((a, b) => a + b, 0)).toBe(320);
    expect(result[4]).toBe(0);
    expect(result[2]).toBeGreaterThanOrEqual(12);
    expect(result[3]).toBeGreaterThan(result[2]);
  });

  it("gives thin letters a minimum count even when surrounding ink is large", () => {
    const counts = allocateDotAliveGlyphCounts(
      [500, 6, 900, 8, 660, 0], 200,
    );
    expect(counts[1]).toBeGreaterThanOrEqual(12);
    expect(counts[3]).toBeGreaterThanOrEqual(12);
    expect(counts[5]).toBe(0);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(200);
  });

  it("handles empty and small glyph budgets without inventing a count", () => {
    expect(allocateDotAliveGlyphCounts([], 20)).toEqual([]);
    expect(allocateDotAliveGlyphCounts([0, 0], 20)).toEqual([0, 0]);
    expect(allocateDotAliveGlyphCounts([100, 10, 20], 2)
      .reduce((a, b) => a + b, 0)).toBe(2);
  });

  it("rejects negative and nonintegral glyph allocations", () => {
    expect(() => allocateDotAliveGlyphCounts([2, -3], 10)).toThrow();
    expect(() => allocateDotAliveGlyphCounts([NaN], 10)).toThrow();
    expect(() => allocateDotAliveGlyphCounts([2], 1.5)).toThrow();
  });

  it("matches leftmost fish positions with leftmost text positions", () => {
    const fish = [{x: 90, y: 10}, {x: 10, y: 0}, {x: 70, y: 10}];
    const title = [
      {x: 200, y: 30, role: "title"},
      {x: 50, y: 30, role: "tagline"},
      {x: 130, y: 30, role: "title"},
    ];
    const matched = matchDotAliveTargets(fish, title);
    expect(matched.map(p => p.x)).toEqual([200, 50, 130]);
    expect(matched[1].role).toBe("tagline");
    expect(title[0].x).toBe(200); // no input mutation
  });

  it("handles count zero and rejects mismatched or nonfinite coordinates", () => {
    expect(matchDotAliveTargets([], [])).toEqual([]);
    expect(() => matchDotAliveTargets([{x:0,y:0}], [])).toThrow();
    expect(() => matchDotAliveTargets(
      [{x:0,y:0}], [{x:Infinity,y:1}],
    )).toThrow();
  });
});
