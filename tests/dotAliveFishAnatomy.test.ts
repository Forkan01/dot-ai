import { describe, expect, it } from "vitest";
import {
  DOT_ALIVE_FISH_EXTENTS, dotAliveFishLocalPoint,
  type DotAliveFishPart,
} from "../lib/dotAliveFishAnatomy";
import { createDotAliveSchoolTargets, dotAliveFishLayout } from "../lib/dotAliveScene";

describe("DOT Alive C2 — detailed deterministic fish anatomy", () => {
  it("creates every recognizable anatomical part at realistic scene density", () => {
    const parts = new Set<DotAliveFishPart>();
    for (let i = 0; i < 320; i++) {
      parts.add(dotAliveFishLocalPoint(i, 320).part);
    }
    expect([...parts].sort()).toEqual(
      ["body", "contour", "eye", "fin", "gill", "pupil", "scale", "tail"],
    );
  });

  it("keeps all fish parts within their declared local-space bounds", () => {
    for (const count of [8, 96, 320, 700]) {
      for (let i = 0; i < count; i++) {
        const p = dotAliveFishLocalPoint(i, count);
        expect(p.x).toBeGreaterThanOrEqual(DOT_ALIVE_FISH_EXTENTS.minX);
        expect(p.x).toBeLessThanOrEqual(DOT_ALIVE_FISH_EXTENTS.maxX);
        expect(p.y).toBeGreaterThanOrEqual(DOT_ALIVE_FISH_EXTENTS.minY);
        expect(p.y).toBeLessThanOrEqual(DOT_ALIVE_FISH_EXTENTS.maxY);
      }
    }
  });

  it("contains a pointed forward head and split rear tail", () => {
    const points = Array.from({ length: 400 },
      (_, i) => dotAliveFishLocalPoint(i, 400));
    const body = points.filter(p => p.part === "body");
    const tail = points.filter(p => p.part === "tail");
    expect(Math.max(...body.map(p => p.x))).toBeGreaterThan(0.25);
    expect(Math.min(...tail.map(p => p.x))).toBeLessThan(-0.52);
    expect(tail.some(p => p.y < -0.03)).toBe(true);
    expect(tail.some(p => p.y > 0.03)).toBe(true);
  });

  it("places the eye forward of the gill and has small pupil marks", () => {
    const points = Array.from({length: 400},
      (_, i) => dotAliveFishLocalPoint(i, 400));
    const eye = points.filter(p => p.part === "eye");
    const pupil = points.filter(p => p.part === "pupil");
    const gill = points.filter(p => p.part === "gill");
    expect(eye.length).toBeGreaterThan(4);
    expect(pupil.length).toBeGreaterThan(1);
    expect(Math.min(...eye.map(p => p.x))).toBeGreaterThan(
      Math.max(...gill.map(p => p.x)));
  });

  it("preserves exact sampling with no frame randomness", () => {
    const a = Array.from({length: 250}, (_,i) => dotAliveFishLocalPoint(i, 250));
    const b = Array.from({length: 250}, (_,i) => dotAliveFishLocalPoint(i, 250));
    expect(a).toEqual(b);
    expect(new Set(a.map(p => p.x + "," + p.y)).size).toBeGreaterThan(150);
  });

  it("rejects invalid and out-of-range index requests", () => {
    for (const [index, count] of [
      [-1, 100], [100, 100], [0, 0], [0, -1], [1.5, 50],
      [0, NaN], [0, Infinity],
    ]) {
      expect(() => dotAliveFishLocalPoint(index, count)).toThrow();
    }
  });

  it("maintains four direction-correct fish in responsive school coordinates", () => {
    for (const [width, height] of [[390,844],[1440,900]]) {
      const layout = dotAliveFishLayout(width, height);
      const scene = createDotAliveSchoolTargets(1000, width, height);
      expect(layout).toHaveLength(4);
      expect(scene).toHaveLength(1000);
      for (const fishIndex of [0, 1, 2, 3]) {
        const points = scene.filter(p => p.fish === fishIndex);
        const eyes = points.filter(p => p.part === "eye");
        const tails = points.filter(p => p.part === "tail");
        const dir = layout[fishIndex].direction;
        expect(eyes.length).toBeGreaterThan(0);
        expect(tails.length).toBeGreaterThan(0);
        const avg = (list: typeof points) =>
          list.reduce((sum,p) => sum + p.x,0) / list.length;
        expect((avg(eyes) - avg(tails)) * dir).toBeGreaterThan(0);
      }
    }
  });

  it("does not allow scenic density to push dots beyond phone boundaries", () => {
    for (const [width, height] of [[320,568],[390,844]]) {
      const scene = createDotAliveSchoolTargets(1000, width, height);
      for (const p of scene) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThan(height * 0.82);
      }
    }
  });
});
