import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import SolarSystemCanvas from "@/components/SolarSystemCanvas";
import {
  renderSelectionOutline,
  type SelectionOutlineContext,
} from "@/lib/selectionOutline";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

function makeContext() {
  const painted: Array<{ color: string; lineWidth: number }> = [];
  const context: SelectionOutlineContext = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(() => {
      painted.push({
        color: String(context.strokeStyle),
        lineWidth: context.lineWidth,
      });
    }),
    setLineDash: vi.fn(),
    strokeStyle: "#000000",
    lineWidth: 1,
  };
  return { context, painted };
}

describe("T13 interactive canvas and object selection outline", () => {
  it("keeps Shape Morph as the default mode with the original playback controls", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));

    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain("Sun &amp; Earth");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).toContain('aria-label="Previous shape"');
    expect(html).not.toContain("Move Earth");
  });

  it("makes the preview canvas a labeled direct pointer target for mouse and touch", () => {
    const html = renderToStaticMarkup(
      createElement(SolarSystemCanvas, {
        earthPosition: { x: 0.72, y: 0.53 },
      })
    );

    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
    expect(html).toContain("touch-none");
    expect(html).not.toContain("pointer-events-none");
    expect(html).not.toContain('aria-hidden="true"');
  });

  it("leaves drawing state untouched when no object is selected", () => {
    const preview = createSolarSystemPreview(800, 600);
    const { context } = makeContext();

    renderSelectionOutline(context, preview.scene, null, 800, 600);

    expect(context.save).not.toHaveBeenCalled();
    expect(context.stroke).not.toHaveBeenCalled();
    expect(context.arc).not.toHaveBeenCalled();
  });

  it("draws a dashed, highlighted selection ring at the Sun's scene position", () => {
    const preview = createSolarSystemPreview(800, 600);
    const sceneSnapshot = JSON.parse(JSON.stringify(preview.scene));
    const { context, painted } = makeContext();

    renderSelectionOutline(context, preview.scene, "sun", 800, 600);

    expect(context.save).toHaveBeenCalledTimes(1);
    expect(context.restore).toHaveBeenCalledTimes(1);
    expect(context.beginPath).toHaveBeenCalledTimes(1);
    expect(context.arc).toHaveBeenCalledExactlyOnceWith(
      0.28 * 800, 0.47 * 600, 150 * 0.55 + 12, 0, Math.PI * 2
    );
    expect(context.setLineDash).toHaveBeenCalledWith([6, 5]);
    expect(context.stroke).toHaveBeenCalledTimes(1);
    expect(painted).toEqual([{ color: "#F8FAFC", lineWidth: 2 }]);
    expect(preview.scene).toEqual(sceneSnapshot);
  });

  it("sizes and positions Earth's selection ring for a resized canvas", () => {
    const preview = createSolarSystemPreview(800, 600);
    const { context } = makeContext();

    renderSelectionOutline(context, preview.scene, "earth", 400, 300);

    expect(context.arc).toHaveBeenCalledExactlyOnceWith(
      0.72 * 400, 0.53 * 300,
      150 * 0.30 * 0.5 + 12,
      0,
      Math.PI * 2
    );
    expect(context.restore).toHaveBeenCalledTimes(1);
  });

  it("ignores unknown selections without modifying drawing context", () => {
    const preview = createSolarSystemPreview(800, 600);
    const { context } = makeContext();

    renderSelectionOutline(context, preview.scene, "unknown", 800, 600);

    expect(context.save).not.toHaveBeenCalled();
    expect(context.stroke).not.toHaveBeenCalled();
  });

  it("rejects invalid canvas sizes without drawing anything", () => {
    const preview = createSolarSystemPreview(800, 600);
    const { context } = makeContext();

    expect(() =>
      renderSelectionOutline(context, preview.scene, "sun", 0, 600)
    ).toThrow(RangeError);
    expect(() =>
      renderSelectionOutline(context, preview.scene, "sun", 800, Infinity)
    ).toThrow(RangeError);

    expect(context.save).not.toHaveBeenCalled();
    expect(context.stroke).not.toHaveBeenCalled();
  });
});
