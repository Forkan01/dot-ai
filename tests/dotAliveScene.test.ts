import { describe, expect, it } from "vitest";
import {
  createDotAliveSchoolTargets,
  dotAliveFishLayout,
  dotAliveParticleBudget,
  DOT_ALIVE_TIMELINE,
} from "../lib/dotAliveScene";

describe("DOT Alive A — deterministic 2D DOT particle fish geometry", () => {
  it("produces bounded mobile particle counts", () => {
    for (const [width, height] of [
      [320, 568], [375, 812], [390, 844], [430, 932],
    ]) {
      const count = dotAliveParticleBudget(width, height);
      expect(count).toBeGreaterThanOrEqual(750);
      expect(count).toBeLessThanOrEqual(1100);
    }
  });

  it("produces a capped desktop particle count without unbounded allocation", () => {
    expect(dotAliveParticleBudget(1920, 1080)).toBeLessThanOrEqual(1800);
    expect(dotAliveParticleBudget(1366, 768)).toBeLessThanOrEqual(1800);
  });

  it("rejects invalid viewport dimensions", () => {
    for (const dimension of [-1, 0, NaN, Infinity]) {
      expect(() => dotAliveParticleBudget(dimension, 600)).toThrow();
      expect(() => dotAliveFishLayout(600, dimension)).toThrow();
    }
  });

  it("rejects invalid or oversized particle requests", () => {
    for (const count of [-1, 4.5, NaN, Infinity, 5000]) {
      expect(() => createDotAliveSchoolTargets(count, 800, 600)).toThrow();
    }
  });

  it("supports exactly zero targets without phantom fish", () => {
    expect(createDotAliveSchoolTargets(0, 800, 600)).toEqual([]);
  });

  it("uses four curated fish with an explicit mobile composition", () => {
    const fish = dotAliveFishLayout(390, 844);
    expect(fish).toHaveLength(4);
    expect(fish.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1);
    expect(fish.every((item) => item.y / 844 < 0.70)).toBe(true);
  });

  it("keeps every sampled fish dot inside the phone screen", () => {
    const width = 390, height = 844;
    const points = createDotAliveSchoolTargets(500, width, height);
    expect(points).toHaveLength(500);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(width);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(height);
      expect(p.y).toBeLessThan(height * 0.82);
    }
  });

  it("keeps desktop silhouettes in the visible area", () => {
    for (const [width, height] of [[1024, 768], [1440, 900], [1920, 1080]]) {
      const points = createDotAliveSchoolTargets(1200, width, height);
      expect(points).toHaveLength(1200);
      for (const p of points) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(height);
      }
    }
  });

  it("creates body, tail, fin and eye parts: recognizable static fish", () => {
    const points = createDotAliveSchoolTargets(1100, 1280, 800);
    for (const part of ["body", "tail", "fin", "eye"]) {
      expect(points.some((point) => point.part === part)).toBe(true);
    }
    expect(new Set(points.map((point) => point.fish)).size).toBe(4);
  });

  it("is byte-for-byte deterministic for identical dimensions", () => {
    const a = createDotAliveSchoolTargets(600, 780, 800);
    const b = createDotAliveSchoolTargets(600, 780, 800);
    expect(a).toEqual(b);
  });

  it("changes fish composition across mobile and desktop", () => {
    const mobile = dotAliveFishLayout(390, 844);
    const desktop = dotAliveFishLayout(1280, 800);
    expect(mobile[0].length).not.toBe(desktop[0].length);
    expect(mobile[0].x / 390).not.toBe(desktop[0].x / 1280);
  });

  it("has a finite, predictable loop sequence", () => {
    const timing = DOT_ALIVE_TIMELINE;
    expect(timing.schoolMs).toBeGreaterThan(4000);
    expect(timing.wordmarkMs).toBeGreaterThan(2000);
    expect(timing.totalMs).toBe(
      timing.schoolMs + timing.morphMs + timing.wordmarkMs + timing.reformMs,
    );
  });
});
