import { describe, expect, it } from "vitest";
import { createDotAliveWakePoints } from "../lib/dotAliveFishWakes";
import { dotAliveFishLayout, DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";
import { dotAliveCruiseOffset } from "../lib/dotAliveCruisePaths";

const duration=DOT_ALIVE_TIMELINE.schoolMs;

describe("DOT Alive C3 — subtle DOT wakes without logo clutter", () => {
  it("draws no trails at the start, at logo gathering or in quiet mode", () => {
    const fish=dotAliveFishLayout(1440,900);
    expect(createDotAliveWakePoints(fish,0,duration,1440,900)).toEqual([]);
    expect(createDotAliveWakePoints(fish,duration,duration,1440,900)).toEqual([]);
    expect(createDotAliveWakePoints(fish,2600,duration,1440,900,0)).toEqual([]);
  });

  it("creates small capped, sparse trails on desktop and mobile", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]){
      const wakes=createDotAliveWakePoints(
        dotAliveFishLayout(width,height),2600,duration,width,height,
      );
      expect(wakes.length).toBeGreaterThan(12);
      expect(wakes.length).toBeLessThanOrEqual(48);
    }
  });

  it("places trails behind their swimming fish instead of ahead of the nose", () => {
    const fishes=dotAliveFishLayout(1440,900);
    const time=2800;
    const wakes=createDotAliveWakePoints(fishes,time,duration,1440,900);
    for(const wake of wakes) {
      const fish=fishes[wake.fish];
      const o=dotAliveCruiseOffset(fish,wake.fish,time,duration,1440,900);
      const tailX=fish.x-fish.direction*fish.length*0.51+o.x;
      expect((tailX-wake.x)*fish.direction).toBeGreaterThan(0);
    }
  });

  it("keeps every wake inside the viewport with bounded opacity and radius", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      for(const wake of createDotAliveWakePoints(
        dotAliveFishLayout(width,height),3000,duration,width,height
      )){
        expect(wake.x).toBeGreaterThanOrEqual(0);
        expect(wake.x).toBeLessThanOrEqual(width);
        expect(wake.y).toBeGreaterThanOrEqual(0);
        expect(wake.y).toBeLessThanOrEqual(height);
        expect(wake.alpha).toBeGreaterThan(0);
        expect(wake.alpha).toBeLessThanOrEqual(0.31);
        expect(wake.radius).toBeLessThanOrEqual(0.9);
      }
    }
  });

  it("fades trails almost entirely before the fish-to-letter transition", () => {
    const f=dotAliveFishLayout(1440,900);
    const early=createDotAliveWakePoints(f,2800,duration,1440,900);
    const late=createDotAliveWakePoints(f,duration-50,duration,1440,900);
    const peak=Math.max(...early.map(w=>w.alpha));
    const nearEnd=Math.max(...late.map(w=>w.alpha),0);
    expect(peak).toBeGreaterThan(0.1);
    expect(nearEnd).toBeLessThan(peak*0.02);
  });

  it("remains deterministic and never mutates fish geometry", () => {
    const f=dotAliveFishLayout(390,844);
    const original=structuredClone(f);
    const a=createDotAliveWakePoints(f,2600,duration,390,844);
    const b=createDotAliveWakePoints(f,2600,duration,390,844);
    expect(a).toEqual(b);
    expect(f).toEqual(original);
  });

  it("rejects invalid scene dimensions and motion strength", () => {
    const fish=dotAliveFishLayout(1440,900);
    for(const bad of [-1,NaN,Infinity]) {
      expect(()=>createDotAliveWakePoints(fish,bad,duration,1440,900)).toThrow();
      expect(()=>createDotAliveWakePoints(fish,1000,duration,bad,900)).toThrow();
    }
    expect(()=>createDotAliveWakePoints(fish,1000,0,1440,900)).toThrow();
    expect(()=>createDotAliveWakePoints(fish,1000,duration,1440,900,1.2)).toThrow();
  });
});
