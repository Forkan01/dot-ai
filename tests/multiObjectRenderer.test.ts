import { describe, expect, it, vi } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  createMultiObjectScene,
  type MultiObjectScene,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import {
  renderMultiObjectScene,
  type MultiObjectRenderContext,
} from "@/lib/multiObjectRenderer";
import { createVisualObject } from "@/lib/visualObjects";

function makeDot(
  id: number,
  x: number,
  y: number,
  radius = 3,
  opacity = 1
): Dot {
  return {
    id,
    x,
    y,
    targetX: x + 900,
    targetY: y + 900,
    radius,
    opacity,
  };
}

function makeScene(): MultiObjectScene {
  return createMultiObjectScene({
    id: "solar-system",
    name: "Solar System",
    objects: [
      createVisualObject({
        id: "sun",
        label: "Sun",
        shape: "circle",
        position: { x: 0.25, y: 0.5 },
        scale: 0.25,
      }),
      createVisualObject({
        id: "earth",
        label: "Earth",
        shape: "circle",
        position: { x: 0.75, y: 0.5 },
        scale: 0.2,
      }),
    ],
  });
}

type PaintedDot = {
  x: number;
  y: number;
  radius: number;
  from: number;
  to: number;
  fillStyle: string;
  alpha: number;
};

function makeContext() {
  const painted: PaintedDot[] = [];
  const commands: string[] = [];
  let lastArc: Omit<PaintedDot, "fillStyle" | "alpha"> | null = null;

  const context: MultiObjectRenderContext = {
    fillStyle: "#C0FFEE",
    globalAlpha: 0.37,
    clearRect: vi.fn(() => commands.push("clear")),
    beginPath: vi.fn(() => commands.push("begin")),
    arc: vi.fn((x: number, y: number, radius: number, from: number, to: number) => {
      commands.push("arc");
      lastArc = { x, y, radius, from, to };
    }),
    fill: vi.fn(() => {
      commands.push("fill");
      if (!lastArc) throw new Error("No arc was drawn before fill");
      painted.push({
        ...lastArc,
        fillStyle: String(context.fillStyle),
        alpha: context.globalAlpha,
      });
    }),
  };

  return { context, painted, commands };
}

describe("T12 Canvas 2D multi-object rendering", () => {
  it("draws objects in scene order regardless of particle-group order", () => {
    const scene = makeScene();
    const sun = makeDot(0, 120, 150, 5, 0.8);
    const earth = makeDot(1, 600, 320, 2, 0.45);
    const groups: SceneDotGroup[] = [
      { objectId: "earth", dots: [earth] },
      { objectId: "sun", dots: [sun] },
    ];
    const { context, painted, commands } = makeContext();

    renderMultiObjectScene(context, scene, groups, 800, 600, {
      objectColors: { sun: "#FDB813", earth: "#60A5FA" },
    });

    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 800, 600);
    expect(commands).toEqual([
      "clear", "begin", "arc", "fill", "begin", "arc", "fill",
    ]);
    expect(painted).toEqual([
      {
        x: 120, y: 150, radius: 5, from: 0, to: Math.PI * 2,
        fillStyle: "#FDB813", alpha: 0.8,
      },
      {
        x: 600, y: 320, radius: 2, from: 0, to: Math.PI * 2,
        fillStyle: "#60A5FA", alpha: 0.45,
      },
    ]);
  });

  it("renders live dot positions rather than destination coordinates", () => {
    const scene = makeScene();
    const dot = makeDot(7, 40, 60);
    dot.targetX = 700;
    dot.targetY = 500;
    const groups = [
      { objectId: "sun", dots: [dot] },
      { objectId: "earth", dots: [] },
    ];
    const { context, painted } = makeContext();

    renderMultiObjectScene(context, scene, groups, 800, 600);

    expect(painted).toHaveLength(1);
    expect(painted[0]).toMatchObject({ x: 40, y: 60, radius: 3 });
    expect(dot.targetX).toBe(700);
    expect(dot.targetY).toBe(500);
  });

  it("uses white by default, allows a fallback color and restores canvas state", () => {
    const scene = makeScene();
    const groups = [
      { objectId: "sun", dots: [makeDot(0, 100, 100)] },
      { objectId: "earth", dots: [makeDot(1, 200, 200, 2, 0.2)] },
    ];

    const first = makeContext();
    renderMultiObjectScene(first.context, scene, groups, 800, 600);
    expect(first.painted.map((dot) => dot.fillStyle)).toEqual([
      "#FFFFFF", "#FFFFFF",
    ]);
    expect(first.context.fillStyle).toBe("#C0FFEE");
    expect(first.context.globalAlpha).toBe(0.37);

    const second = makeContext();
    renderMultiObjectScene(second.context, scene, groups, 800, 600, {
      defaultColor: "#AABBCC",
      objectColors: { sun: "#FFAA00" },
    });
    expect(second.painted.map((dot) => dot.fillStyle)).toEqual([
      "#FFAA00", "#AABBCC",
    ]);
    expect(second.painted.map((dot) => dot.alpha)).toEqual([1, 0.2]);
    expect(second.context.fillStyle).toBe("#C0FFEE");
    expect(second.context.globalAlpha).toBe(0.37);
  });

  it("clears exactly once and skips groups containing no dots", () => {
    const scene = makeScene();
    const { context, painted, commands } = makeContext();

    renderMultiObjectScene(context, scene, [
      { objectId: "sun", dots: [] },
      { objectId: "earth", dots: [makeDot(3, 420, 300)] },
    ], 320, 240);

    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 320, 240);
    expect(painted).toHaveLength(1);
    expect(commands[0]).toBe("clear");
  });

  it("supports an empty scene without drawing any circles", () => {
    const empty = createMultiObjectScene({
      id: "blank",
      name: "Blank",
      objects: [],
    });
    const { context, painted, commands } = makeContext();

    renderMultiObjectScene(context, empty, [], 120, 80);

    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 120, 80);
    expect(painted).toEqual([]);
    expect(commands).toEqual(["clear"]);
  });

  it("rejects invalid viewport sizes before touching the canvas", () => {
    const scene = makeScene();
    const groups = [
      { objectId: "sun", dots: [] },
      { objectId: "earth", dots: [] },
    ];

    for (const [width, height] of [
      [0, 600],
      [800, NaN],
      [Infinity, 600],
      [800, -1],
    ]) {
      const { context, commands } = makeContext();
      expect(() =>
        renderMultiObjectScene(context, scene, groups, width, height)
      ).toThrow(RangeError);
      expect(commands).toEqual([]);
    }
  });

  it("rejects incomplete, duplicate, and unknown object groups before rendering", () => {
    const scene = makeScene();
    const sunGroup = { objectId: "sun", dots: [makeDot(0, 30, 40)] };

    for (const groups of [
      [sunGroup],
      [sunGroup, sunGroup],
      [sunGroup, { objectId: "moon", dots: [] }],
    ]) {
      const { context, commands } = makeContext();
      expect(() => renderMultiObjectScene(context, scene, groups, 800, 600))
        .toThrow(RangeError);
      expect(commands).toEqual([]);
    }
  });

  it("never mutates scene objects, particle identity, positions, or targets", () => {
    const scene = makeScene();
    const groups = [
      { objectId: "sun", dots: [makeDot(20, 200, 300)] },
      { objectId: "earth", dots: [makeDot(40, 500, 300)] },
    ];
    const before = JSON.parse(JSON.stringify({ scene, groups }));
    const { context } = makeContext();

    renderMultiObjectScene(context, scene, groups, 800, 600);

    expect({ scene, groups }).toEqual(before);
    expect(groups[0].dots[0].id).toBe(20);
    expect(groups[1].dots[0].id).toBe(40);
  });
});
