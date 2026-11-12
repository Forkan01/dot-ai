import { describe, expect, it, vi } from "vitest";
import { createDotAliveReefSegments, makeDotAliveOceanBackdrop } from "../lib/dotAliveOceanArt";

describe("DOT Alive C2 — bounded deterministic underwater scenery", () => {
  it("builds a deterministic local DOT-lit coral reef on desktop", () => {
    const first = createDotAliveReefSegments(1440, 900);
    expect(first).toEqual(createDotAliveReefSegments(1440,900));
    expect(first.length).toBeGreaterThanOrEqual(90);
    expect(first.length).toBeLessThanOrEqual(180);
  });

  it("uses a smaller, bounded coral scene on mobile", () => {
    const mobile=createDotAliveReefSegments(390,844);
    const wide=createDotAliveReefSegments(1440,900);
    expect(mobile.length).toBeLessThan(wide.length);
    expect(mobile.length).toBeGreaterThan(50);
  });

  it("keeps coral on the sides and low in the viewport, not over branding", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      const stems=createDotAliveReefSegments(width,height);
      for(const p of stems){
        for(const x of [p.ax,p.bx]){
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(width);
          expect(x < width*0.36 || x > width*0.64).toBe(true);
        }
        for(const y of [p.ay,p.by]){
          expect(y).toBeGreaterThan(height*0.78);
          expect(y).toBeLessThanOrEqual(height);
        }
        expect(p.width).toBeGreaterThan(0);
      }
    }
  });

  it("contains cyan, coral and violet reef highlights on desktop", () => {
    const stems=createDotAliveReefSegments(1440,900);
    expect(new Set(stems.map(x=>x.color)))
      .toEqual(new Set(["cyan","coral","violet"]));
  });

  it("rejects invalid dimensions instead of generating nonfinite geometry", () => {
    for(const n of [0,-1,NaN,Infinity]){
      expect(()=>createDotAliveReefSegments(n,900)).toThrow();
      expect(()=>createDotAliveReefSegments(900,n)).toThrow();
    }
  });

  it("uses a safe null fallback if Canvas2D is unavailable", () => {
    const priorDocument = Reflect.get(globalThis,"document");
    try{
      Reflect.set(globalThis,"document",{
        createElement:vi.fn(()=>({width:0,height:0,getContext:()=>null})),
      });
      expect(makeDotAliveOceanBackdrop(400,700)).toBeNull();
      expect(makeDotAliveOceanBackdrop(-1,700)).toBeNull();
    }finally{
      if(priorDocument===undefined)Reflect.deleteProperty(globalThis,"document");
      else Reflect.set(globalThis,"document",priorDocument);
    }
  });
});
