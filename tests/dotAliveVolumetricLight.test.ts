import { describe, expect, it } from "vitest";
import { dotAliveLightRays } from "../lib/dotAliveVolumetricLight";
import { createDotAliveReefSegments } from "../lib/dotAliveOceanArt";

describe("DOT Alive C4 — cinematic atmospheric light without hard triangles", () => {
  it("generates a small, fixed number of soft rays per viewport", () => {
    expect(dotAliveLightRays(390, 844)).toHaveLength(4);
    expect(dotAliveLightRays(1440, 900)).toHaveLength(6);
    expect(dotAliveLightRays(1920, 1080)).toHaveLength(6);
  });

  it("keeps light corridors inside reasonable viewport bounds", () => {
    for (const [w, h] of [[320,568],[390,844],[1440,900],[1920,1080]]) {
      for (const ray of dotAliveLightRays(w, h)) {
        expect(ray.x).toBeGreaterThan(w * 0.10);
        expect(ray.x).toBeLessThan(w * 0.93);
        expect(ray.width).toBeGreaterThan(0);
        expect(ray.width).toBeLessThanOrEqual(w * 0.21);
        expect(ray.endY).toBeGreaterThan(h * 0.6);
        expect(ray.endY).toBeLessThan(h * 0.8);
        expect(Math.abs(ray.bend)).toBeLessThan(w * 0.04);
      }
    }
  });

  it("produces deterministic rays rather than sampling random shapes", () => {
    expect(dotAliveLightRays(1440, 900))
      .toEqual(dotAliveLightRays(1440, 900));
  });

  it("gives beams different softness and destinations without hard geometry", () => {
    const rays = dotAliveLightRays(1440, 900);
    expect(new Set(rays.map(r => Math.round(r.endY))).size)
      .toBeGreaterThan(1);
    expect(new Set(rays.map(r => r.intensity)).size).toBe(3);
  });

  it("grows organic coral fans while preserving side-only composition", () => {
    const desktop = createDotAliveReefSegments(1440, 900);
    expect(desktop).toHaveLength(120);
    expect(Math.min(...desktop.map(r => Math.min(r.ay, r.by))))
      .toBeLessThan(900 * 0.81);
    for (const segment of desktop) {
      expect(segment.bx < 1440 * 0.36 ||
        segment.bx > 1440 * 0.64).toBe(true);
      expect(segment.by).toBeGreaterThan(900 * 0.78);
    }
  });

  it("rejects invalid and oversized light plans", () => {
    for (const bad of [-1,0,NaN,Infinity,6001]) {
      expect(() => dotAliveLightRays(bad, 900)).toThrow();
      expect(() => dotAliveLightRays(1440,bad)).toThrow();
    }
  });
});
