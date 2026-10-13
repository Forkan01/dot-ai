import { describe, expect, it, vi } from "vitest";
import {
  createInfographicLiveFrame,
  DOT_INFOGRAPHIC_DEMO_DURATION_MS,
} from "@/lib/infographicLiveDemo";
import {
  renderMultiObjectScene,
  type MultiObjectRenderContext,
} from "@/lib/multiObjectRenderer";
import {
  renderInfographicPresentation,
  type InfographicDrawContext,
} from "@/lib/infographicPresentation";

const W = 800;
const H = 600;
const frame = (t = 0, w = W, h = H) =>
  createInfographicLiveFrame(t, w, h);

describe("T24-D RED — unified live DOT/infographic frame", () => {
  it("reuses DOT's named Sun and Earth semantic objects", () => {
    const f = frame();
    expect(f.scene.objects.map((o) => o.id)).toEqual(["sun", "earth"]);
    expect(f.groups.map((g) => g.objectId)).toEqual(["sun", "earth"]);
    expect(f.groups.map((g) => g.dots.length)).toEqual([64, 36]);
  });

  it("retains all 100 unique numeric particle IDs and non-shared ownership", () => {
    const f = frame();
    const ids = f.groups.flatMap((g) => g.dots.map((d) => d.id));
    expect(ids).toHaveLength(100);
    expect(new Set(ids).size).toBe(100);
    expect(new Set(f.groups.flatMap((g) => g.dots)).size).toBe(100);
  });

  it("presents the DOT animation as a read-only explanation, not a physics claim", () => {
    const f = frame();
    expect(f.presentation.nodes.some(
      (n) => n.kind === "text" && /motion|keyframe/i.test(n.text)
    )).toBe(true);
    expect(f.presentation.links.some((l) =>
      l.relation === "explains" && l.to === "earth-ref"
    )).toBe(true);
  });

  it("uses the same T17 sampled Earth coordinates for particles and semantic links", () => {
    const start = frame(0);
    const mid = frame(2000);
    const last = frame(DOT_INFOGRAPHIC_DEMO_DURATION_MS);
    const earth = (f: ReturnType<typeof frame>) =>
      f.scene.objects.find((o) => o.id === "earth")!.position;
    expect(earth(start)).toEqual({ x: 0.72, y: 0.53 });
    expect(earth(mid)).toEqual({ x: 0.56, y: 0.3 });
    expect(earth(last)).toEqual(earth(start));
    for (const f of [start, mid, last]) {
      const connector = f.presentation.links.find((l) => l.to === "earth-ref")!;
      expect(connector.end.x).toBeCloseTo(earth(f).x * W, 6);
      expect(connector.end.y).toBeCloseTo(earth(f).y * H, 6);
      const reference = f.presentation.nodes.find((n) => n.id === "earth-ref");
      expect(reference).toMatchObject({
        kind: "primitive-ref", objectId: "earth",
        point: { x: connector.end.x, y: connector.end.y },
      });
    }
  });

  it("updates live particle positions with the same timeline sample", () => {
    const start = frame(0);
    const mid = frame(2000);
    expect(mid.groups[1].dots.map((d) => d.id))
      .toEqual(start.groups[1].dots.map((d) => d.id));
    expect(mid.groups[1].dots.map((d) => [d.x, d.y]))
      .not.toEqual(start.groups[1].dots.map((d) => [d.x, d.y]));
    expect(mid.groups[1].dots.every((d) =>
      d.x === d.targetX && d.y === d.targetY
    )).toBe(true);
  });

  it("keeps the unchanged Sun particle positions and IDs during Earth motion", () => {
    const start = frame(0);
    const mid = frame(2000);
    expect(mid.groups[0]).toEqual(start.groups[0]);
    expect(mid.scene.objects[0]).toEqual(start.scene.objects[0]);
  });

  it("scales all semantics and particle positions consistently to mobile viewport", () => {
    const desktop = frame(2000);
    const mobile = frame(2000, 320, 240);
    const earthRef = mobile.presentation.nodes.find((n) => n.id === "earth-ref");
    expect(earthRef).toMatchObject({
      point: { x: 0.56 * 320, y: 0.3 * 240 },
    });
    expect(mobile.groups[1].dots[0].x)
      .toBeCloseTo(desktop.groups[1].dots[0].x * 0.4, 5);
    expect(mobile.groups[1].dots[0].y)
      .toBeCloseTo(desktop.groups[1].dots[0].y * 0.4, 5);
  });

  it("samples deterministically without changing an earlier frame", () => {
    const first = frame(1250);
    const json = JSON.stringify(first);
    expect(frame(1250)).toEqual(first);
    frame(2400);
    expect(JSON.stringify(first)).toBe(json);
  });

  it("rejects non-finite, negative, or out-of-range playheads", () => {
    for (const t of [NaN, Infinity, -1, 4001]) {
      expect(() => frame(t)).toThrow(/time|playhead|range|invalid/i);
    }
    expect(frame(4000).timeMs).toBe(4000);
  });

  it("rejects malformed viewports before updating any scene", () => {
    for (const [w, h] of [[0, 600], [-1, 600], [800, NaN], [Infinity, 1]]) {
      expect(() => frame(1000, w, h)).toThrow(/viewport|finite|dimension|positive/i);
    }
  });

  it("renders DOT particles and infographic overlays separately without clearing the latter", () => {
    const f = frame(1400);
    const particle: MultiObjectRenderContext = {
      clearRect: vi.fn(), beginPath: vi.fn(),
      arc: vi.fn(), fill: vi.fn(), fillStyle: "#fff", globalAlpha: 1,
    };
    const links: InfographicDrawContext = {
      beginPath: vi.fn(), moveTo: vi.fn(),
      lineTo: vi.fn(), stroke: vi.fn(), fillRect: vi.fn(),
      fillStyle: "#fff", strokeStyle: "#fff", globalAlpha: 1,
    };
    renderMultiObjectScene(particle, f.scene, f.groups, W, H);
    renderInfographicPresentation(links, f.presentation);
    expect(particle.clearRect).toHaveBeenCalledOnce();
    expect(particle.arc).toHaveBeenCalledTimes(100);
    expect(links.stroke).toHaveBeenCalled();
    expect(links.fillRect).toHaveBeenCalled();
    expect("clearRect" in links).toBe(false);
  });

  it("does not make model, network or provider requests", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      frame(1500);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
