import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { layoutDotAnimatedStage } from "../lib/dotAnimatedAnswerVisuals";
import {
  resolveDotSignatureMood,
  dotSignatureGlowLayers,
  renderDotSignatureBackground,
} from "../lib/dotSignatureBackground";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("DOT Alive C8C2 — one full-screen signature background", () => {
  it("uses a deterministic fixed topic palette, not model-selected colors", () => {
    expect(resolveDotSignatureMood("How does photosynthesis work?").category)
      .toBe("biology");
    expect(resolveDotSignatureMood("The solar system and planets").category)
      .toBe("space");
    expect(resolveDotSignatureMood("How does an electric circuit work?").category)
      .toBe("electronics");
    expect(resolveDotSignatureMood("What are atoms in chemistry?").category)
      .toBe("chemistry");
    expect(resolveDotSignatureMood("Explain ancient history").category)
      .toBe("humanities");
    expect(resolveDotSignatureMood("Why is water wet?").category)
      .toBe("neutral");
    expect(resolveDotSignatureMood("How does photosynthesis work?"))
      .toEqual(resolveDotSignatureMood("How does photosynthesis work?"));
    expect(resolveDotSignatureMood("<script>whatever</script>").category)
      .toBe("neutral");
  });

  it("places muted, bounded mood glows across desktop and mobile", () => {
    for (const [width, height] of [
      [320, 480], [360, 640], [390, 844], [768, 1024],
      [1024, 768], [1650, 876], [1920, 1080],
    ]) {
      const layout = layoutDotAnimatedStage(width, height);
      const bio = dotSignatureGlowLayers(
        width, height, layout, resolveDotSignatureMood("photosynthesis"),
      );
      const other = dotSignatureGlowLayers(
        width, height, layout, resolveDotSignatureMood("planet orbits"),
      );
      expect(bio).toHaveLength(4);
      expect(other).toHaveLength(2);
      for (const layer of [...bio, ...other]) {
        expect(Number.isFinite(layer.x)).toBe(true);
        expect(Number.isFinite(layer.y)).toBe(true);
        expect(layer.radius).toBeGreaterThanOrEqual(210);
        expect(layer.opacity).toBeGreaterThan(0);
        expect(layer.opacity).toBeLessThanOrEqual(.1);
        expect(layer.color).toHaveLength(3);
        expect(layer.color.every(v =>
          Number.isSafeInteger(v) && v >= 0 && v <= 255)).toBe(true);
      }
    }
    const layout = layoutDotAnimatedStage(480, 720);
    expect(() => dotSignatureGlowLayers(Infinity, 720, layout,
      resolveDotSignatureMood("photosynthesis"))).toThrow();
  });

  it("paints only full-viewport base and glows, never a smaller scenic box", () => {
    const stop = vi.fn((_offset: number, _color: string) => undefined);
    const gradient = () => ({ addColorStop: stop });
    const fillRect = vi.fn((
      _x: number, _y: number, _width: number, _height: number,
    ) => undefined);
    const createLinearGradient = vi.fn((
      _x0: number, _y0: number, _x1: number, _y1: number,
    ) => gradient());
    const createRadialGradient = vi.fn((
      _x0: number, _y0: number, _r0: number,
      _x1: number, _y1: number, _r1: number,
    ) => gradient());
    const ctx = {
      globalAlpha: 1,
      fillStyle: "",
      fillRect,
      createLinearGradient,
      createRadialGradient,
    } as unknown as CanvasRenderingContext2D;
    const stage = layoutDotAnimatedStage(1650, 876);
    renderDotSignatureBackground(
      ctx, 1650, 876, stage,
      resolveDotSignatureMood("How does photosynthesis work?"),
    );
    expect(fillRect).toHaveBeenCalledTimes(5);
    for (const call of fillRect.mock.calls) {
      expect(call).toEqual([0, 0, 1650, 876]);
    }
    expect(createLinearGradient).toHaveBeenCalledTimes(1);
    expect(createRadialGradient).toHaveBeenCalledTimes(4);
    expect(stop).toHaveBeenCalledWith(0, "#02050c");
    expect(stop).toHaveBeenCalledWith(1, "#02050c");
    expect(stop.mock.calls.some(call =>
      typeof call[1] === "string" &&
      call[1].includes("rgba(18,110,92,"))).toBe(true);
  });

  it("never paints small stage-local Sun and soil rectangles", () => {
    const painter = source("lib/dotAnimatedAnswerPainter.ts");
    const signature = source("lib/dotSignatureBackground.ts");
    const component = source("components/DotAnimatedAnswerSession.tsx");
    expect(painter).toContain("renderDotSignatureBackground(ctx, width, height, stage, mood)");
    expect(signature).toContain("ctx.fillRect(0, 0, width, height)");
    expect(signature).not.toContain("ctx.fillRect(0, 0, 480, 360)");
    expect(painter).not.toContain("soilHaze");
    expect(painter).not.toContain("solarAura");
    expect(component).toContain("resolveDotSignatureMood(plan.question)");
    expect(component).toContain("signatureMood,");
    expect(component).not.toContain("requestDotAliveAiVisual(");
    expect(signature).not.toContain("fetch(");
    expect(signature).not.toContain("Math.random(");
  });
});
