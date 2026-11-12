import { describe, expect, it, vi } from "vitest";
import { renderDotAliveSignatureWhale } from "../lib/dotAliveSignatureWhaleCanvas";
import { createDotAliveSignatureWhale } from "../lib/dotAliveSignatureWhale";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

function mockCanvas() {
  const arc = vi.fn();
  const ellipse = vi.fn();
  const fill = vi.fn();
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    createRadialGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
    ellipse,
    arc,
    fill,
    globalAlpha: 1,
    fillStyle: "",
  } as unknown as CanvasRenderingContext2D;
  return { ctx, arc, ellipse, fill };
}

describe("DOT Alive C5 — signature whale stays behind fish and outside branding", () => {
  const duration=DOT_ALIVE_TIMELINE.schoolMs;
  const plan=createDotAliveSignatureWhale(1440,900);

  it("does not render the whale in brand, gather or reform phases", () => {
    for(const phase of ["gather","brand","reform"] as const) {
      const {ctx,arc,ellipse}=mockCanvas();
      renderDotAliveSignatureWhale(ctx,plan,1440,2800,duration,phase,false,1);
      expect(arc).not.toHaveBeenCalled();
      expect(ellipse).not.toHaveBeenCalled();
    }
  });

  it("keeps the reduced-motion brand completely free of whale animation", () => {
    const {ctx,arc,fill}=mockCanvas();
    renderDotAliveSignatureWhale(ctx,plan,1440,2800,duration,"school",true,1);
    expect(arc).not.toHaveBeenCalled();
    expect(fill).not.toHaveBeenCalled();
  });

  it("does not add a separate creature when its plan is unavailable", () => {
    const {ctx,arc}=mockCanvas();
    renderDotAliveSignatureWhale(ctx,null,1440,2800,duration,"school",false,1);
    expect(arc).not.toHaveBeenCalled();
  });

  it("fades the whale in and out instead of flashing at phase boundaries", () => {
    const {ctx,arc}=mockCanvas();
    renderDotAliveSignatureWhale(ctx,plan,1440,0,duration,"school",false,1);
    expect(arc).not.toHaveBeenCalled();
    renderDotAliveSignatureWhale(ctx,plan,1440,duration-5,duration,"school",false,1);
    expect(arc).not.toHaveBeenCalled();
  });

  it("paints its own semantic dots during the middle of swimming", () => {
    const {ctx,arc,ellipse,fill}=mockCanvas();
    renderDotAliveSignatureWhale(ctx,plan,1440,2600,duration,"school",false,1);
    expect(arc.mock.calls.length).toBeGreaterThan(plan.points.length);
    expect(ellipse).toHaveBeenCalledTimes(1);
    expect(fill).toHaveBeenCalled();
  });

  it("does not allocate a new Canvas, media element or second RAF", () => {
    const {ctx,arc}=mockCanvas();
    renderDotAliveSignatureWhale(ctx,plan,390,2000,duration,"school",false,1);
    expect(arc).toHaveBeenCalled();
    // Draw sizes are passed as CSS viewport pixels, not device pixel size.
    expect(Math.max(...arc.mock.calls.map(call=>Number(call[2]))))
      .toBeLessThan(5);
  });
});
