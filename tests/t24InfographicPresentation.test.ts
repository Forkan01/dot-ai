import { describe, expect, it, vi } from "vitest";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import { createVisualObject } from "@/lib/visualObjects";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import {
  buildInfographicPresentation,
  renderInfographicPresentation,
  type InfographicDrawContext,
  type InfographicPresentation,
} from "@/lib/infographicPresentation";

function scene(x = 0.25, y = 0.5): MultiObjectScene {
  return createMultiObjectScene({
    id: "circuit",
    name: "Circuit",
    objects: [createVisualObject({
      id: "sun", label: "Sun", shape: "circle",
      position: { x, y }, scale: 0.25,
    })],
  });
}

function layer(): DotInfographicLayerV1 {
  return {
    nodes: [
      {
        id: "title", kind: "text", role: "heading",
        text: "Energy flows", box: {
          x: 0.1, y: 0.1, width: 0.8, height: 0.2,
        },
      },
      {
        id: "step", kind: "panel", role: "step",
        box: { x: 0.1, y: 0.4, width: 0.4, height: 0.3 },
      },
      {
        id: "picture", kind: "primitive-ref",
        objectId: "sun", role: "illustration",
      },
    ],
    links: [
      { id: "edge", from: "title", to: "picture", relation: "explains" },
      { id: "edge2", from: "step", to: "picture", relation: "causes" },
    ],
  };
}

function drawContext() {
  const calls: string[] = [];
  const ctx: InfographicDrawContext = {
    beginPath: vi.fn(() => calls.push("beginPath")),
    moveTo: vi.fn(() => calls.push("moveTo")),
    lineTo: vi.fn(() => calls.push("lineTo")),
    stroke: vi.fn(() => calls.push("stroke")),
    fillRect: vi.fn(() => calls.push("fillRect")),
    strokeStyle: "#OLD-STROKE",
    fillStyle: "#OLD-FILL",
    globalAlpha: 0.5,
  };
  return { ctx, calls };
}

function presented(): InfographicPresentation {
  return buildInfographicPresentation(layer(), scene(), 800, 600);
}

describe("T24-C RED — responsive semantic scene and particle cooperation", () => {
  it("projects normalized text and panel boxes to viewport pixels", () => {
    const projection = presented();
    expect(projection).toMatchObject({ width: 800, height: 600 });
    expect(projection.nodes[0]).toMatchObject({
      id: "title", kind: "text", text: "Energy flows",
      box: { x: 80, y: 60, width: 640, height: 120 },
    });
    expect(projection.nodes[1]).toMatchObject({
      kind: "panel", role: "step",
      box: { x: 80, y: 240, width: 320, height: 180 },
    });
  });

  it("resolves a primitive-reference anchor using its current DOT object position", () => {
    const projected = presented();
    expect(projected.nodes[2]).toEqual({
      id: "picture", kind: "primitive-ref", role: "illustration",
      objectId: "sun", label: "Sun",
      point: { x: 200, y: 300 },
    });
    expect(projected.links[0]).toMatchObject({
      id: "edge", relation: "explains",
      start: { x: 400, y: 120 },
      end: { x: 200, y: 300 },
    });
  });

  it("reacts to a new sampled object transform rather than caching saved coordinates", () => {
    const source = layer();
    const before = buildInfographicPresentation(source, scene(), 800, 600);
    const after = buildInfographicPresentation(source, scene(0.75, 0.25), 800, 600);
    expect(before.links[0].end).toEqual({ x: 200, y: 300 });
    expect(after.links[0].end).toEqual({ x: 600, y: 150 });
    expect(after.nodes[2]).toMatchObject({ point: { x: 600, y: 150 } });
    expect(source.nodes[2]).toMatchObject({ objectId: "sun" });
  });

  it("preserves deterministic node reading/draw order and link order", () => {
    const projected = presented();
    expect(projected.nodes.map((n) => n.id))
      .toEqual(["title", "step", "picture"]);
    expect(projected.links.map((n) => n.id)).toEqual(["edge", "edge2"]);
    expect(projected.links[1]).toMatchObject({
      relation: "causes", start: { x: 240, y: 330 },
      end: { x: 200, y: 300 },
    });
  });

  it("projects proportionally at a narrow viewport without changing scene semantics", () => {
    const small = buildInfographicPresentation(layer(), scene(), 320, 240);
    expect(small.nodes[0]).toMatchObject({
      box: { x: 32, y: 24, width: 256, height: 48 },
    });
    expect(small.nodes[2]).toMatchObject({ point: { x: 80, y: 120 } });
    expect(small.links[0].start).toEqual({ x: 160, y: 48 });
    expect(small.links[0].end).toEqual({ x: 80, y: 120 });
  });

  it("rejects nonexistent or stale DOT object references before projection", () => {
    const bad: DotInfographicLayerV1 = {
      nodes: [{ id: "missing", kind: "primitive-ref",
        role: "illustration", objectId: "fake-object" }],
      links: [],
    };
    expect(() => buildInfographicPresentation(bad, scene(), 800, 600))
      .toThrow(/object|reference|missing|unknown/i);
  });

  it("rejects missing endpoints and self-linked relationships", () => {
    const missing: DotInfographicLayerV1 = {
      ...layer(),
      links: [{ id: "edge", from: "title", to: "absent", relation: "explains" }],
    };
    const self: DotInfographicLayerV1 = {
      ...layer(),
      links: [{ id: "edge", from: "title", to: "title", relation: "explains" }],
    };
    expect(() => buildInfographicPresentation(missing, scene(), 800, 600))
      .toThrow(/link|endpoint|reference/i);
    expect(() => buildInfographicPresentation(self, scene(), 800, 600))
      .toThrow(/self|link/i);
  });

  it("rejects invalid viewports before doing any computation", () => {
    for (const [w, h] of [[0, 600], [800, NaN], [-1, 300], [800, Infinity]]) {
      expect(() => buildInfographicPresentation(layer(), scene(), w, h))
        .toThrow(/viewport|finite|positive|dimension/i);
    }
  });

  it("rejects malformed semantic geometry, roles and duplicate node IDs", () => {
    const malformed = {
      nodes: [
        { id: "heading", kind: "text", role: "eval", text: "unsafe",
          box: { x: -0.5, y: 0, width: 0.3, height: 0.2 } },
        { id: "heading", kind: "panel", role: "step",
          box: { x: 0, y: 0, width: 0.2, height: 0.3 } },
      ],
      links: [],
    } as unknown as DotInfographicLayerV1;
    expect(() => buildInfographicPresentation(malformed, scene(), 800, 600))
      .toThrow(/invalid|duplicate|node|box|role/i);
  });

  it("does not mutate source nodes, scene positions or particle ownership", () => {
    const input = layer();
    const dotScene = scene();
    const before = JSON.stringify({ input, dotScene });
    const projected = buildInfographicPresentation(input, dotScene, 800, 600);
    expect(JSON.stringify({ input, dotScene })).toBe(before);
    expect(projected.nodes[0]).not.toBe(input.nodes[0]);
    expect(projected.links[0]).not.toBe(input.links[0]);
    expect(dotScene.objects).toHaveLength(1);
  });
});

describe("T24-C RED — transparent Canvas2D panel and connection painting", () => {
  it("draws relationships as lines and panels as pixel rects, without clearing the dot canvas", () => {
    const { ctx, calls } = drawContext();
    renderInfographicPresentation(ctx, presented());
    expect(ctx.moveTo).toHaveBeenCalledWith(400, 120);
    expect(ctx.lineTo).toHaveBeenCalledWith(200, 300);
    expect(ctx.fillRect).toHaveBeenCalledWith(80, 240, 320, 180);
    expect(calls.filter((c) => c === "stroke")).toHaveLength(2);
    expect(calls.filter((c) => c === "fillRect")).toHaveLength(1);
    expect(calls).not.toContain("clearRect");
  });

  it("restores rendering context color and alpha after drawing", () => {
    const { ctx } = drawContext();
    renderInfographicPresentation(ctx, presented(), {
      panelFill: "#123456", linkStroke: "#ABCDEF", opacity: 0.7,
    });
    expect(ctx.fillStyle).toBe("#OLD-FILL");
    expect(ctx.strokeStyle).toBe("#OLD-STROKE");
    expect(ctx.globalAlpha).toBe(0.5);
    expect(ctx.fillRect).toHaveBeenCalledTimes(1);
  });

  it("does not draw a new DOT primitive or mutate projected objects", () => {
    const projection = presented();
    const before = JSON.stringify(projection);
    const { ctx, calls } = drawContext();
    renderInfographicPresentation(ctx, projection);
    expect(JSON.stringify(projection)).toBe(before);
    expect(calls).not.toContain("arc");
    expect(calls).not.toContain("clearRect");
  });

  it("allows empty infographic scenes without touching other layers", () => {
    const projection = buildInfographicPresentation({
      nodes: [], links: [],
    }, scene(), 800, 600);
    const { ctx, calls } = drawContext();
    renderInfographicPresentation(ctx, projection);
    expect(calls).toEqual([]);
  });

  it("validates presentation data before making any drawing calls", () => {
    const bad = { ...presented(), width: NaN };
    const { ctx, calls } = drawContext();
    expect(() => renderInfographicPresentation(ctx, bad)).toThrow();
    expect(calls).toEqual([]);
  });

  it("restores the context after a Canvas2D drawing failure", () => {
    const { ctx } = drawContext();
    vi.mocked(ctx.fillRect).mockImplementation(() => {
      throw new Error("canvas failed");
    });
    expect(() => renderInfographicPresentation(ctx, presented()))
      .toThrow("canvas failed");
    expect(ctx.fillStyle).toBe("#OLD-FILL");
    expect(ctx.strokeStyle).toBe("#OLD-STROKE");
    expect(ctx.globalAlpha).toBe(0.5);
  });
});
