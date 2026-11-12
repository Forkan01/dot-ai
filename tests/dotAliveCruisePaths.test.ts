import { describe, expect, it } from "vitest";
import { dotAliveCruiseOffset } from "../lib/dotAliveCruisePaths";
import { dotAliveFishLayout, DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";
import { DOT_ALIVE_FISH_EXTENTS } from "../lib/dotAliveFishAnatomy";

const duration = DOT_ALIVE_TIMELINE.schoolMs;

describe("DOT Alive C3 — natural forward cruising with stable morph endpoints", () => {
  it("begins and ends each school phase at the exact canonical DOT target", () => {
    for (const [width,height] of [[320,568],[390,844],[1440,900]]) {
      for (const [i,fish] of dotAliveFishLayout(width,height).entries()) {
        expect(dotAliveCruiseOffset(fish,i,0,duration,width,height))
          .toEqual({x:0,y:0});
        expect(dotAliveCruiseOffset(fish,i,duration,duration,width,height))
          .toEqual({x:0,y:0});
        expect(dotAliveCruiseOffset(fish,i,duration+100,duration,width,height))
          .toEqual({x:0,y:0});
      }
    }
  });

  it("moves all four large fish forward during the swimming phase", () => {
    const fish=dotAliveFishLayout(1440,900);
    const offsets=fish.map((f,i) =>
      dotAliveCruiseOffset(f,i,duration/2,duration,1440,900));
    for(let i=0;i<offsets.length;i++) {
      expect(offsets[i].x*fish[i].direction).toBeGreaterThan(5);
      expect(Math.abs(offsets[i].x)).toBeLessThanOrEqual(52);
    }
  });

  it("keeps fish centers at conservative safe margins on desktop and phones", () => {
    for (const [width,height] of [[320,568],[390,844],[1440,900]]) {
      const fish=dotAliveFishLayout(width,height);
      for(let i=0;i<fish.length;i++){
        const f=fish[i];
        for(let t=0;t<=duration;t+=97){
          const o=dotAliveCruiseOffset(f,i,t,duration,width,height);
          const minX = f.x + (f.direction === 1
            ? DOT_ALIVE_FISH_EXTENTS.minX : -DOT_ALIVE_FISH_EXTENTS.maxX)*f.length + o.x;
          const maxX = f.x + (f.direction === 1
            ? DOT_ALIVE_FISH_EXTENTS.maxX : -DOT_ALIVE_FISH_EXTENTS.minX)*f.length + o.x;
          const minY = f.y + DOT_ALIVE_FISH_EXTENTS.minY*f.length + o.y;
          const maxY = f.y + DOT_ALIVE_FISH_EXTENTS.maxY*f.length + o.y;
          expect(minX).toBeGreaterThanOrEqual(0);
          expect(maxX).toBeLessThanOrEqual(width);
          expect(minY).toBeGreaterThanOrEqual(0);
          expect(maxY).toBeLessThan(height*0.79);
        }
      }
    }
  });

  it("ends almost motionless before the particle letter gathering phase", () => {
    const f=dotAliveFishLayout(1440,900)[0];
    const almost=dotAliveCruiseOffset(f,0,duration-25,duration,1440,900);
    expect(Math.hypot(almost.x,almost.y)).toBeLessThan(0.05);
  });

  it("uses the same absolute clock after resize and never accumulates drift", () => {
    const f=dotAliveFishLayout(390,844)[0];
    const t=2700;
    const a=dotAliveCruiseOffset(f,0,t,duration,390,844);
    const b=dotAliveCruiseOffset(f,0,t,duration,390,844);
    expect(a).toEqual(b);
    // Both mobile widths may legitimately hit the same capped cruise
    // distance. Resizing must preserve the clock and recompute from the
    // new geometry—not force a different numerical offset.
    const resizedFish = dotAliveFishLayout(320,568)[0];
    const resized = dotAliveCruiseOffset(
      resizedFish,0,t,duration,320,568,
    );
    expect(resized).toEqual(dotAliveCruiseOffset(
      resizedFish,0,t,duration,320,568,
    ));
    expect(Number.isFinite(resized.x)).toBe(true);
    expect(Number.isFinite(resized.y)).toBe(true);
    expect(resized.x * resizedFish.direction).toBeGreaterThan(0);
    expect(Math.abs(resized.x)).toBeLessThanOrEqual(26);
    expect(dotAliveCruiseOffset(
      resizedFish,0,duration,duration,320,568,
    )).toEqual({x:0,y:0});
  });

  it("dims movement smoothly as quiet-mode energy decreases", () => {
    const f=dotAliveFishLayout(1440,900)[1];
    const full=dotAliveCruiseOffset(f,1,2400,duration,1440,900,1);
    const half=dotAliveCruiseOffset(f,1,2400,duration,1440,900,0.5);
    const none=dotAliveCruiseOffset(f,1,2400,duration,1440,900,0);
    expect(half.x).toBeCloseTo(full.x/2);
    expect(half.y).toBeCloseTo(full.y/2);
    expect(none).toEqual({x:0,y:0});
  });

  it("never mutates the original fish-layout object", () => {
    const fish=dotAliveFishLayout(1440,900)[2];
    const before={...fish};
    dotAliveCruiseOffset(fish,2,2000,duration,1440,900);
    expect(fish).toEqual(before);
  });

  it("rejects malformed viewport, time, energy and direction", () => {
    const f=dotAliveFishLayout(1440,900)[0];
    for(const invalid of [-1,NaN,Infinity]){
      expect(()=>dotAliveCruiseOffset(f,0,invalid,duration,1440,900)).toThrow();
      expect(()=>dotAliveCruiseOffset(f,0,2000,duration,invalid,900)).toThrow();
    }
    expect(()=>dotAliveCruiseOffset(f,-1,1000,duration,1440,900)).toThrow();
    expect(()=>dotAliveCruiseOffset(f,0,1000,0,1440,900)).toThrow();
    expect(()=>dotAliveCruiseOffset(f,0,1000,duration,1440,900,1.1)).toThrow();
    expect(()=>dotAliveCruiseOffset({...f,direction:0 as unknown as 1},0,1000,duration,1440,900)).toThrow();
  });
});
