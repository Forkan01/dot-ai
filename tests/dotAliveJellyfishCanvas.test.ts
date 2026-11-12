import { describe, expect, it, vi } from "vitest";
import { renderDotAliveJellyfish } from "../lib/dotAliveJellyfishCanvas";
import { createDotAliveJellyfish } from "../lib/dotAliveJellyfish";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

function mockCanvas() {
  const arc=vi.fn(), ellipse=vi.fn(), fill=vi.fn();
  const ctx = {
    save:vi.fn(),restore:vi.fn(),beginPath:vi.fn(),
    createRadialGradient:vi.fn(() => ({
      addColorStop:vi.fn(),
    })),
    arc,ellipse,fill,globalAlpha:1,fillStyle:"",
  } as unknown as CanvasRenderingContext2D;
  return {ctx,arc,ellipse,fill};
}
const duration=DOT_ALIVE_TIMELINE.schoolMs;

describe("DOT Alive C5B — glowing jellyfish painter isolation", () => {
  const desktop=createDotAliveJellyfish(1440,900);
  const mobile=createDotAliveJellyfish(390,844);

  it("renders no jellyfish during text formation, hold or reform", () => {
    for(const phase of ["gather","brand","reform"] as const){
      const {ctx,arc,ellipse}=mockCanvas();
      renderDotAliveJellyfish(ctx,desktop,1440,2800,duration,phase,false,1);
      expect(arc).not.toHaveBeenCalled();
      expect(ellipse).not.toHaveBeenCalled();
    }
  });

  it("does not animate in reduced motion, preserving a static DOT wordmark", () => {
    const {ctx,arc,fill}=mockCanvas();
    renderDotAliveJellyfish(ctx,desktop,1440,2800,duration,"school",true,1);
    expect(arc).not.toHaveBeenCalled();
    expect(fill).not.toHaveBeenCalled();
  });

  it("does nothing when the viewport has no supported jellyfish plan", () => {
    const {ctx,arc}=mockCanvas();
    renderDotAliveJellyfish(ctx,[],390,2800,duration,"school",false,1);
    expect(arc).not.toHaveBeenCalled();
  });

  it("fades its glow away before the fish-to-typography boundary", () => {
    const {ctx,arc}=mockCanvas();
    renderDotAliveJellyfish(ctx,desktop,1440,0,duration,"school",false,1);
    expect(arc).not.toHaveBeenCalled();
    renderDotAliveJellyfish(
      ctx,desktop,1440,duration-5,duration,"school",false,1,
    );
    expect(arc).not.toHaveBeenCalled();
  });

  it("paints separate translucent bell underlights and DOT particles", () => {
    const {ctx,arc,ellipse,fill}=mockCanvas();
    renderDotAliveJellyfish(ctx,desktop,1440,2800,duration,"school",false,1);
    const particles=desktop.reduce((total,plan)=>total+plan.points.length,0);
    expect(arc.mock.calls.length).toBeGreaterThan(particles);
    expect(ellipse).toHaveBeenCalledTimes(2);
    expect(fill).toHaveBeenCalled();
  });

  it("uses one lower-budget creature on mobile and CSS-pixel DOT sizes", () => {
    const {ctx,arc,ellipse}=mockCanvas();
    renderDotAliveJellyfish(ctx,mobile,390,2400,duration,"school",false,1);
    expect(ellipse).toHaveBeenCalledTimes(1);
    expect(arc.mock.calls.length).toBeGreaterThan(156);
    expect(Math.max(...arc.mock.calls.map(c=>Number(c[2]))))
      .toBeLessThan(5);
  });

  it("keeps quiet-mode creature visible without animating tentacle positions", () => {
    const {ctx,arc,ellipse}=mockCanvas();
    renderDotAliveJellyfish(ctx,mobile,390,2400,duration,"school",false,0);
    expect(ellipse).toHaveBeenCalledTimes(1);
    expect(arc).toHaveBeenCalled();
  });
});
