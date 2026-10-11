import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import SolarSystemCanvas from "@/components/SolarSystemCanvas";
import { beginDotTransition, updateDotTransition } from "@/lib/dotTransition";
import {
  renderMultiObjectScene,
  type MultiObjectRenderContext,
} from "@/lib/multiObjectRenderer";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
} from "@/lib/solarSystemPreview";

interface PaintedDot {
  x: number;
  y: number;
  color: string;
}

function makeContext() {
  const painted: PaintedDot[] = [];
  let lastX = 0;
  let lastY = 0;
  const context: MultiObjectRenderContext = {
    fillStyle: "#111111",
    globalAlpha: 0.5,
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn((x: number, y: number) => {
      lastX = x;
      lastY = y;
    }),
    fill: vi.fn(() => {
      painted.push({
        x: lastX,
        y: lastY,
        color: String(context.fillStyle),
      });
    }),
  };
  return { context, painted };
}

const colors = { sun: "#FBBF24", earth: "#60A5FA" };

describe("T12 preview-to-workspace integration", () => {
  it("keeps legacy shape playback as the initial UI and exposes both preview choices", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));

    expect(html).toContain('aria-label="DOT preview mode"');
    expect(html).toContain("Shape Morph");
    expect(html).toContain("Sun &amp; Earth");
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="First shape"');
    expect(html).toContain('aria-label="Start playback"');
    expect(html).not.toContain("Multi-Object Scene Preview");
    expect(html).not.toContain("Move Earth");
  });

  it("exposes a separate interactive Sun/Earth drawing canvas", () => {
    const html = renderToStaticMarkup(
      createElement(SolarSystemCanvas, {
        earthPosition: { x: 0.72, y: 0.53 },
      })
    );
    expect(html).toContain("<canvas");
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
    expect(html).toContain("touch-none");
    expect(html).not.toContain("pointer-events-none");
    expect(html).not.toContain('aria-hidden="true"');
  });

  it("renders Sun and Earth together with separate object colors and 100 total dots", () => {
    const preview = createSolarSystemPreview(800, 600);
    const { context, painted } = makeContext();

    renderMultiObjectScene(context, preview.scene, preview.groups, 800, 600, {
      objectColors: colors,
    });

    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 800, 600);
    expect(painted).toHaveLength(100);
    expect(painted.slice(0, 64).every((dot) => dot.color === colors.sun))
      .toBe(true);
    expect(painted.slice(64).every((dot) => dot.color === colors.earth))
      .toBe(true);
  });

  it("animates only Earth's live dots and paints the new positions", () => {
    const preview = createSolarSystemPreview(800, 600);
    const sunDots = preview.groups[0].dots;
    const earthDots = preview.groups[1].dots;
    const sunBefore = sunDots.map(({ x, y }) => ({ x, y }));
    const earthBefore = earthDots.map(({ x, y }) => ({ x, y }));

    const moved = movePreviewEarth(
      preview,
      { x: 0.56, y: 0.35 },
      800,
      600
    );
    const transition = beginDotTransition(
      moved.groups.flatMap((group) => group.dots),
      1200,
      0,
      "ease-in-out"
    );
    expect(updateDotTransition(transition, 1200)).toBe(true);

    expect(sunDots.map(({ x, y }) => ({ x, y }))).toEqual(sunBefore);
    expect(earthDots.map(({ x, y }) => ({ x, y }))).not.toEqual(earthBefore);

    const { context, painted } = makeContext();
    renderMultiObjectScene(context, moved.scene, moved.groups, 800, 600, {
      objectColors: colors,
    });

    expect(painted[0]).toMatchObject({ ...sunBefore[0], color: colors.sun });
    expect(painted[64]).toMatchObject({
      x: earthDots[0].x,
      y: earthDots[0].y,
      color: colors.earth,
    });
  });

  it("resizes both groups without changing dot identities or jumping live positions", () => {
    const preview = createSolarSystemPreview(800, 600);
    const dots = preview.groups.flatMap((group) => group.dots);
    const before = dots.map(({ id, x, y }) => ({ id, x, y }));

    resizeSolarSystemPreview(preview, 400, 300);
    expect(dots.map(({ id, x, y }) => ({ id, x, y }))).toEqual(before);

    const transition = beginDotTransition(dots, 900, 0, "ease-in-out");
    expect(updateDotTransition(transition, 900)).toBe(true);

    const { context, painted } = makeContext();
    renderMultiObjectScene(context, preview.scene, preview.groups, 400, 300, {
      objectColors: colors,
    });
    expect(painted).toHaveLength(100);
    expect(dots.map((dot) => dot.id)).toEqual(before.map((dot) => dot.id));
    expect(dots.every((dot) =>
      dot.x === dot.targetX && dot.y === dot.targetY
    )).toBe(true);
  });
});
