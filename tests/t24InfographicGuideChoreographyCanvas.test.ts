import { describe, expect, it, vi } from "vitest";
import { renderInfographicGuideChoreography } from "@/lib/infographicGuideChoreographyCanvas";
import { sampleInfographicGuideChoreography } from "@/lib/infographicGuideChoreography";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import type { InfographicDrawContext } from "@/lib/infographicPresentation";

const W = 800, H = 600;
function choreography(guideMs = 1350, dotMs = 2000, reducedMotion = false) {
  const layer = createEditableInfographicDemoLayer();
  const scene = createInfographicLiveFrame(dotMs, W, H).scene;
  const guide = createInfographicDemoGuide(layer, scene);
  if (!guide) throw new Error("The known DOT guide should be available");
  return sampleInfographicGuideChoreography(
    guide, layer, scene, W, H, guideMs, reducedMotion
  );
}
function drawing() {
  const events: Array<{kind: string; alpha: number; args?: number[]}> = [];
  const ctx: InfographicDrawContext = {
    beginPath: vi.fn(() => { events.push({kind: "beginPath", alpha: ctx.globalAlpha}); }),
    moveTo: vi.fn((x: number,y: number) => { events.push({kind: "moveTo", alpha: ctx.globalAlpha, args: [x,y]}); }),
    lineTo: vi.fn((x: number,y: number) => { events.push({kind: "lineTo", alpha: ctx.globalAlpha, args: [x,y]}); }),
    stroke: vi.fn(() => { events.push({kind: "stroke", alpha: ctx.globalAlpha}); }),
    fillRect: vi.fn((x: number,y: number,w: number,h: number) => { events.push({kind: "fillRect", alpha: ctx.globalAlpha, args: [x,y,w,h]}); }),
    fillStyle: "#OLD-FILL", strokeStyle: "#OLD-STROKE", globalAlpha: 0.42,
  };
  return {ctx, events};
}

describe("T24-R3-B1 RED — deterministic per-element Canvas choreography", () => {
  it("draws the new relationship and one panel without adding a canvas or particles", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography());
    expect(events.filter((event) => event.kind === "stroke")).toHaveLength(1);
    expect(events.filter((event) => event.kind === "fillRect")).toHaveLength(1);
    expect(events.some((event) => event.kind === "clearRect")).toBe(false);
  });

  it("uses the R3-A eased 0.75 opacity for both introduced shapes", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography());
    expect(events.find((event) => event.kind === "stroke")?.alpha).toBeCloseTo(0.75, 10);
    expect(events.find((event) => event.kind === "fillRect")?.alpha).toBeCloseTo(0.75, 10);
  });

  it("multiplies guide opacity by a caller-supplied global style opacity", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(), {opacity:0.8});
    expect(events.find((event) => event.kind === "stroke")?.alpha).toBeCloseTo(0.6, 10);
    expect(events.find((event) => event.kind === "fillRect")?.alpha).toBeCloseTo(0.6, 10);
  });

  it("retains full opacity for previously visible content during recap", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(3000));
    expect(events.find((event) => event.kind === "stroke")?.alpha).toBe(1);
    expect(events.find((event) => event.kind === "fillRect")?.alpha).toBe(1);
  });

  it("draws no relationship or panel during introductory heading-only step", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(0));
    expect(events).toEqual([]);
  });

  it("draws matching projected link anchors from the caller-sampled DOT pose", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(1500,2000));
    const end = events.find((event) => event.kind === "lineTo");
    expect(end?.args?.[0]).toBeCloseTo(0.56 * W,6);
    expect(end?.args?.[1]).toBeCloseTo(0.30 * H,6);
  });

  it("fully reveals objects and relationships for reduced motion", () => {
    const {ctx, events} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(1200,2000,true));
    expect(events.filter((v) => v.kind === "stroke" || v.kind === "fillRect")
      .every((v) => v.alpha === 1)).toBe(true);
  });

  it("restores old canvas styles and alpha after a successful draw", () => {
    const {ctx} = drawing();
    renderInfographicGuideChoreography(ctx, choreography(),{
      linkStroke:"#123456",panelFill:"#FEDCBA",opacity:0.9,
    });
    expect(ctx.globalAlpha).toBe(0.42);
    expect(ctx.strokeStyle).toBe("#OLD-STROKE");
    expect(ctx.fillStyle).toBe("#OLD-FILL");
  });

  it("restores old styles even when a draw operation throws", () => {
    const {ctx} = drawing();
    vi.mocked(ctx.fillRect).mockImplementation(()=>{throw new Error("canvas failure");});
    expect(()=>renderInfographicGuideChoreography(ctx,choreography())).toThrow("canvas failure");
    expect(ctx.globalAlpha).toBe(0.42);
    expect(ctx.strokeStyle).toBe("#OLD-STROKE");
    expect(ctx.fillStyle).toBe("#OLD-FILL");
  });

  it("rejects malformed opacity maps atomically with no canvas drawing", () => {
    const base=choreography();
    for (const entries of [
      [...base.nodeOpacities,{id:"fake",opacity:1}],
      base.nodeOpacities.slice(1),
      [...base.nodeOpacities,base.nodeOpacities[0]],
      base.nodeOpacities.map((v,i)=>i===0?{...v,opacity:NaN}:v),
      base.nodeOpacities.map((v,i)=>i===0?{...v,opacity:1.2}:v),
    ]) {
      const {ctx, events}=drawing();
      expect(()=>renderInfographicGuideChoreography(ctx,
        {...base,nodeOpacities:entries})).toThrow(RangeError);
      expect(events).toEqual([]);
      expect(ctx.globalAlpha).toBe(0.42);
    }
  });

  it("rejects malformed link opacity and invalid styling before any drawing", () => {
    const base=choreography();
    for(const altered of [
      {...base,linkOpacities:[]},
      {...base,linkOpacities:[{id:"not-a-link",opacity:1}]},
      {...base,linkOpacities:[{id:"motion-explanation",opacity:-0.1}]},
    ]) {
      const {ctx,events}=drawing();
      expect(()=>renderInfographicGuideChoreography(ctx,altered)).toThrow(RangeError);
      expect(events).toEqual([]);
    }
    const {ctx,events}=drawing();
    expect(()=>renderInfographicGuideChoreography(ctx,base,{opacity:Infinity}))
      .toThrow(RangeError);
    expect(events).toEqual([]);
  });

  it("repeats the same draw sequence without altering source presentation or making calls", () => {
    const frame=choreography();
    const before=JSON.stringify(frame);
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const a=drawing(), b=drawing();
      renderInfographicGuideChoreography(a.ctx,frame);
      renderInfographicGuideChoreography(b.ctx,frame);
      expect(a.events).toEqual(b.events);
      expect(JSON.stringify(frame)).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    } finally {spy.mockRestore();}
  });
});
