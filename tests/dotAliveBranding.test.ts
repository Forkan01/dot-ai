import { describe, expect, it } from "vitest";
import {
  DOT_ALIVE_BRAND_TAGLINE, DOT_ALIVE_BRAND_TITLE,
  dotAliveBrandLayout, dotAliveFrameAt,
  selectDotAliveMaskPoints,
} from "../lib/dotAliveBranding";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

describe("DOT Alive B — coordinated two-line DOT particle branding", () => {
  it("uses the exact approved brand and tagline", () => {
    expect(DOT_ALIVE_BRAND_TITLE).toBe("DOT AI");
    expect(DOT_ALIVE_BRAND_TAGLINE).toBe("LEARN VISUALLY");
  });

  it("allocates a nonzero subtitle density on small mobile viewports", () => {
    for (const [w, h, count] of [
      [320, 568, 350], [375, 812, 430],
      [390, 844, 560], [430, 932, 630],
    ]) {
      const layout = dotAliveBrandLayout(w, h, count);
      expect(layout.titleParticles).toBeGreaterThan(0);
      expect(layout.taglineParticles).toBeGreaterThan(90);
      expect(layout.titleParticles + layout.taglineParticles).toBe(count);
      expect(layout.titleCenterY).toBeLessThan(layout.taglineCenterY);
      expect(layout.taglineCenterY).toBeLessThan(h * 0.57);
      expect(layout.titleMaxWidth).toBeLessThan(w);
    }
  });

  it("retains readable title and tagline separation on desktop", () => {
    for (const [w, h, count] of [
      [1024, 768, 900], [1440, 900, 1300], [1920, 1080, 1800],
    ]) {
      const layout = dotAliveBrandLayout(w, h, count);
      expect(layout.titleParticles + layout.taglineParticles).toBe(count);
      expect(layout.titleParticles).toBeGreaterThan(layout.taglineParticles);
      expect(layout.taglineCenterY - layout.titleCenterY).toBeGreaterThan(50);
      expect(layout.taglineFontPx).toBeLessThan(layout.titleFontPx);
    }
  });

  it("makes C4 subtitle substantially larger on desktop without collision", () => {
    for (const [width, height] of [[1440, 900], [1649, 746], [1920, 1080]]) {
      const p = dotAliveBrandLayout(width, height, 1500);
      expect(p.taglineFontPx).toBeGreaterThanOrEqual(40);
      expect(p.taglineFontPx).toBeLessThan(p.titleFontPx);
      expect(p.taglineCenterY - p.titleCenterY)
        .toBeGreaterThan(p.titleFontPx * 0.80);
      expect(p.taglineParticles).toBe(Math.round(1500 * 0.43));
      expect(p.titleParticles).toBeGreaterThan(p.taglineParticles);
    }
  });

  it("keeps the upgraded mobile tagline within viewport and density bounds", () => {
    for (const [width, height] of [[320,568],[390,844],[430,932]]) {
      const p = dotAliveBrandLayout(width, height, 900);
      expect(p.taglineFontPx).toBeGreaterThanOrEqual(21);
      expect(p.taglineFontPx).toBeLessThanOrEqual(29);
      expect(p.taglineMaxWidth).toBeLessThan(width);
      expect(p.taglineParticles).toBe(Math.round(900 * 0.46));
      expect(p.titleCenterY).toBeLessThan(p.taglineCenterY);
    }
  });

  it("rejects malformed layouts and unsafe particle allocations", () => {
    for (const value of [-1, 0, NaN, Infinity]) {
      expect(() => dotAliveBrandLayout(value, 800, 600)).toThrow();
      expect(() => dotAliveBrandLayout(800, value, 600)).toThrow();
    }
    for (const count of [0, -1, 3.5, Infinity, 4001]) {
      expect(() => dotAliveBrandLayout(800, 800, count)).toThrow();
    }
  });

  it("starts with an unobstructed swimming-fish phase", () => {
    expect(dotAliveFrameAt(0)).toEqual({ phase: "school", progress: 0 });
    expect(dotAliveFrameAt(DOT_ALIVE_TIMELINE.schoolMs - 1).phase).toBe("school");
  });

  it("transitions to the full particle brand at the correct boundary", () => {
    const t = DOT_ALIVE_TIMELINE;
    expect(dotAliveFrameAt(t.schoolMs)).toEqual({
      phase: "gather", progress: 0,
    });
    expect(dotAliveFrameAt(t.schoolMs + t.morphMs - 1).phase).toBe("gather");
    expect(dotAliveFrameAt(t.schoolMs + t.morphMs)).toEqual({
      phase: "brand", progress: 0,
    });
  });

  it("holds the brand, then reforms fish, then loops without drift", () => {
    const t = DOT_ALIVE_TIMELINE;
    const reformStart = t.schoolMs + t.morphMs + t.wordmarkMs;
    expect(dotAliveFrameAt(reformStart)).toEqual({
      phase: "reform", progress: 0,
    });
    expect(dotAliveFrameAt(t.totalMs)).toEqual({
      phase: "school", progress: 0,
    });
    expect(dotAliveFrameAt(3 * t.totalMs + 10))
      .toEqual(dotAliveFrameAt(10));
  });

  it("every transition progress remains between zero and one", () => {
    const t = DOT_ALIVE_TIMELINE;
    for (let ms = 0; ms < t.totalMs * 3; ms += 73) {
      const frame = dotAliveFrameAt(ms);
      expect(frame.progress).toBeGreaterThanOrEqual(0);
      expect(frame.progress).toBeLessThan(1);
    }
  });

  it("rejects invalid timeline positions", () => {
    for (const t of [-1, NaN, Infinity]) {
      expect(() => dotAliveFrameAt(t)).toThrow();
    }
  });

  it("mask point sampling is stable and consumes the requested exact count", () => {
    const source = Array.from({ length: 701 }, (_, i) => ({ x: i, y: 2 * i }));
    const first = selectDotAliveMaskPoints(source, 180);
    expect(first).toHaveLength(180);
    expect(selectDotAliveMaskPoints(source, 180)).toEqual(first);
    expect(new Set(first.map(p => p.x)).size).toBe(first.length);
  });

  it("can sample tiny alphabets without throwing or inventing positions", () => {
    const sample = [{ x: 10 }, { x: 20 }];
    const out = selectDotAliveMaskPoints(sample, 15);
    expect(out).toHaveLength(15);
    expect(out.every(p => sample.includes(p))).toBe(true);
    expect(selectDotAliveMaskPoints(sample, 0)).toEqual([]);
    expect(selectDotAliveMaskPoints([], 5)).toEqual([]);
  });

  it("rejects invalid or excessive mask sample requests", () => {
    for (const count of [-1, 2.5, Infinity, NaN, 5000]) {
      expect(() => selectDotAliveMaskPoints([1], count)).toThrow();
    }
  });
});
