import { describe, expect, it } from "vitest";
import { dotAliveFishAura, dotAliveFishLightStyle } from "../lib/dotAliveFishLighting";
import { dotAliveFishLayout, createDotAliveSchoolTargets } from "../lib/dotAliveScene";

describe("DOT Alive C4 — deterministic semantic fish lighting", () => {
  const fishes = dotAliveFishLayout(1440, 900);
  const points = createDotAliveSchoolTargets(1200, 1440, 900);

  it("styles every fish anatomy class with a bounded, visible particle", () => {
    const parts = new Set(points.map(p => p.part));
    expect(parts.size).toBe(8);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const style = dotAliveFishLightStyle(p, fishes[p.fish], i);
      expect(style.fill).toMatch(/^#[0-9a-f]{6}$/i);
      expect(style.radiusScale).toBeGreaterThan(0);
      expect(style.radiusScale).toBeLessThanOrEqual(1.5);
      expect(style.alpha).toBeGreaterThanOrEqual(0.75);
      expect(style.alpha).toBeLessThanOrEqual(1);
      expect(style.haloAlpha).toBeGreaterThanOrEqual(0);
      expect(style.haloAlpha).toBeLessThanOrEqual(0.25);
    }
  });

  it("gives the eye a bright ring and the pupil a smaller dark center", () => {
    const fish = fishes[0];
    const common = { x: fish.x + fish.length * 0.28,
      y: fish.y - fish.length * 0.065, fish: 0 };
    const eye = dotAliveFishLightStyle({ ...common, part: "eye" }, fish, 20);
    const pupil = dotAliveFishLightStyle({ ...common, part: "pupil" }, fish, 21);
    expect(eye.fill).toBe("#fff9db");
    expect(pupil.fill).toBe("#042239");
    expect(eye.radiusScale).toBeGreaterThan(pupil.radiusScale);
  });

  it("separates lit dorsal and darker ventral interior particles", () => {
    const fish = fishes[0];
    const top = dotAliveFishLightStyle(
      { x: fish.x, y: fish.y - fish.length * 0.12,
        fish: 0, part: "body" }, fish, 8);
    const lower = dotAliveFishLightStyle(
      { x: fish.x, y: fish.y + fish.length * 0.14,
        fish: 0, part: "body" }, fish, 8);
    expect(top.fill).not.toBe(lower.fill);
    expect(top.alpha).toBeGreaterThan(lower.alpha);
  });

  it("adds sparse deterministic glints without turning every dot into a halo", () => {
    const fish = fishes[0];
    const source = { x: fish.x, y: fish.y - fish.length * 0.12,
      fish: 0, part: "body" as const };
    const glint = dotAliveFishLightStyle(source, fish, 22);
    const plain = dotAliveFishLightStyle(source, fish, 23);
    expect(glint.haloAlpha).toBeGreaterThan(0);
    expect(plain.haloAlpha).toBe(0);
    expect(glint).toEqual(dotAliveFishLightStyle(source, fish, 22));
  });

  it("keeps anatomy lighting stable and never mutates the fish targets", () => {
    const source = structuredClone(points[0]);
    const fish = structuredClone(fishes[0]);
    const a = dotAliveFishLightStyle(source, fish, 0);
    const b = dotAliveFishLightStyle(source, fish, 0);
    expect(a).toEqual(b);
    expect(source).toEqual(points[0]);
    expect(fish).toEqual(fishes[0]);
  });

  it("renders restrained body aura colors for each fish palette", () => {
    const auras = fishes.map((fish, i) =>
      dotAliveFishAura(fish, i, 2.5, -1.5));
    expect(new Set(auras.map(a => a.color)).size).toBe(4);
    for (let i = 0; i < fishes.length; i++) {
      expect(auras[i].x).toBeCloseTo(fishes[i].x + 2.5);
      expect(auras[i].y).toBeCloseTo(fishes[i].y - 1.5);
      expect(auras[i].radiusX).toBeCloseTo(fishes[i].length * 0.39);
      expect(auras[i].alpha).toBeLessThan(0.10);
    }
  });

  it("does not introduce non-finite values for tiny mobile fish", () => {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      const fish = dotAliveFishLayout(width, height);
      const school = createDotAliveSchoolTargets(1000, width, height);
      for (let i = 0; i < school.length; i++) {
        const point = school[i];
        const style = dotAliveFishLightStyle(point, fish[point.fish], i);
        expect(Number.isFinite(style.alpha)).toBe(true);
      }
    }
  });

  it("rejects invalid coordinates, count and palette input", () => {
    expect(() => dotAliveFishLightStyle(
      {...points[0], x: NaN}, fishes[0], 0)).toThrow();
    expect(() => dotAliveFishLightStyle(points[0], fishes[0], -1)).toThrow();
    expect(() => dotAliveFishAura(fishes[0], -1, 0, 0)).toThrow();
    expect(() => dotAliveFishAura(fishes[0], 0, Infinity, 0)).toThrow();
  });
});
