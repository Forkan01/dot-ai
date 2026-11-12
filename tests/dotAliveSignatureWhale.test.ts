import { describe, expect, it } from "vitest";
import {
  DOT_ALIVE_WHALE_BOUNDS,
  createDotAliveSignatureWhale,
  dotAliveWhaleLocalPoint,
  dotAliveWhalePose,
  type DotAliveWhalePart,
} from "../lib/dotAliveSignatureWhale";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

const duration = DOT_ALIVE_TIMELINE.schoolMs;

describe("DOT Alive C5 — large, locally generated signature whale geometry", () => {
  it("allocates a deliberately bounded independent DOT budget per viewport", () => {
    expect(createDotAliveSignatureWhale(320,568).points).toHaveLength(262);
    expect(createDotAliveSignatureWhale(390,844).points).toHaveLength(310);
    expect(createDotAliveSignatureWhale(1440,900).points).toHaveLength(691);
    expect(createDotAliveSignatureWhale(1920,1080).points).toHaveLength(760);
  });

  it("contains all eight recognizable whale anatomical components", () => {
    const parts = new Set<DotAliveWhalePart>();
    for (let i = 0; i < 700; i++) {
      parts.add(dotAliveWhaleLocalPoint(i, 700).part);
    }
    expect([...parts].sort()).toEqual([
      "belly", "blowhole", "body", "dorsal", "eye", "fluke",
      "outline", "pectoral",
    ]);
  });

  it("keeps the whole local creature inside declared anatomical extents", () => {
    for (const count of [230,262,310,691,760]) {
      for (let i=0; i<count; i++) {
        const p=dotAliveWhaleLocalPoint(i,count);
        expect(p.x).toBeGreaterThanOrEqual(DOT_ALIVE_WHALE_BOUNDS.minX);
        expect(p.x).toBeLessThanOrEqual(DOT_ALIVE_WHALE_BOUNDS.maxX);
        expect(p.y).toBeGreaterThanOrEqual(DOT_ALIVE_WHALE_BOUNDS.minY);
        expect(p.y).toBeLessThanOrEqual(DOT_ALIVE_WHALE_BOUNDS.maxY);
      }
    }
  });

  it("has forward eye and blowhole, split rear flukes, and an upper dorsal fin", () => {
    const points=Array.from({length:760},(_,i)=>
      dotAliveWhaleLocalPoint(i,760));
    const byPart=(part: DotAliveWhalePart)=>
      points.filter(p=>p.part===part);
    const meanX=(part: DotAliveWhalePart)=>{
      const list=byPart(part);
      return list.reduce((sum,p)=>sum+p.x,0)/list.length;
    };
    expect(meanX("eye")).toBeGreaterThan(meanX("body"));
    expect(meanX("blowhole")).toBeGreaterThan(meanX("dorsal"));
    const flukes=byPart("fluke");
    expect(flukes.some(p=>p.y < -0.05)).toBe(true);
    expect(flukes.some(p=>p.y > 0.05)).toBe(true);
    expect(byPart("dorsal").some(p=>p.y < -0.20)).toBe(true);
    expect(byPart("pectoral").some(p=>p.y > 0.20)).toBe(true);
  });

  it("leaves the centered particle brand and lower query panel clear", () => {
    for(const [width,height] of [
      [320,568],[390,844],[430,932],[1440,900],[1649,746],[1920,1080],
    ]) {
      const plan=createDotAliveSignatureWhale(width,height);
      for(const point of plan.points) {
        expect(point.x).toBeGreaterThan(0);
        expect(point.x).toBeLessThan(width);
        expect(point.y).toBeGreaterThan(0);
        expect(point.y).toBeLessThan(height*0.40);
      }
    }
  });

  it("uses deterministic DOT coordinates on repeated responsive reconstruction", () => {
    const first=createDotAliveSignatureWhale(1440,900);
    const second=createDotAliveSignatureWhale(1440,900);
    expect(first).toEqual(second);
    expect(first.points[0]).not.toBe(second.points[0]);
  });

  it("fades out completely before the fish-to-text gather phase", () => {
    const plan=createDotAliveSignatureWhale(1440,900);
    const p=plan.points[0];
    expect(dotAliveWhalePose(p,plan,0,duration).opacity).toBe(0);
    expect(dotAliveWhalePose(p,plan,duration,duration).opacity).toBe(0);
    expect(dotAliveWhalePose(p,plan,duration+100,duration).opacity).toBe(0);
    expect(dotAliveWhalePose(p,plan,duration/2,duration).opacity)
      .toBeCloseTo(1);
    expect(dotAliveWhalePose(p,plan,duration-50,duration).opacity)
      .toBeLessThan(0.01);
  });

  it("keeps exact canonical positions at the start and end of swimming", () => {
    const plan=createDotAliveSignatureWhale(390,844);
    const point=plan.points.find(p=>p.part==="fluke")!;
    const atStart=dotAliveWhalePose(point,plan,0,duration);
    const atEnd=dotAliveWhalePose(point,plan,duration,duration);
    expect(atStart.x).toBe(point.x);
    expect(atStart.y).toBe(point.y);
    expect(atEnd.x).toBe(point.x);
    expect(atEnd.y).toBe(point.y);
  });

  it("moves tail flukes gently and independently from the forward head", () => {
    const plan=createDotAliveSignatureWhale(1440,900);
    const fluke=plan.points.find(p=>p.part==="fluke")!;
    const eye=plan.points.find(p=>p.part==="eye")!;
    const offsets=[850,1500,2300,3150,3900].map(t=>{
      const tail=dotAliveWhalePose(fluke,plan,t,duration);
      const head=dotAliveWhalePose(eye,plan,t,duration);
      return Math.abs((tail.y-fluke.y)-(head.y-eye.y));
    });
    expect(Math.max(...offsets)).toBeGreaterThan(0.4);
  });

  it("keeps animated body, fin and flukes within the visible scene", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      const plan=createDotAliveSignatureWhale(width,height);
      for(const t of [0,450,1200,2700,4100,5650]) {
        for(const point of plan.points) {
          const p=dotAliveWhalePose(point,plan,t,duration);
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThanOrEqual(width);
          expect(p.y).toBeGreaterThan(0);
          expect(p.y).toBeLessThan(height*0.43);
          expect(p.opacity).toBeGreaterThanOrEqual(0);
          expect(p.opacity).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("makes quiet mode stationary without hiding the whale in mid-swim", () => {
    const plan=createDotAliveSignatureWhale(1440,900);
    const point=plan.points[0];
    const full=dotAliveWhalePose(point,plan,1900,duration,1);
    const paused=dotAliveWhalePose(point,plan,1900,duration,0);
    expect(paused.x).toBe(point.x);
    expect(paused.y).toBe(point.y);
    expect(paused.opacity).toBe(full.opacity);
  });

  it("uses the absolute scene clock, so resizing never restarts the whale", () => {
    const a=createDotAliveSignatureWhale(390,844);
    const b=createDotAliveSignatureWhale(320,568);
    const t=2650;
    expect(dotAliveWhalePose(a.points[3],a,t,duration))
      .toEqual(dotAliveWhalePose(a.points[3],a,t,duration));
    const resized=dotAliveWhalePose(b.points[3],b,t,duration);
    const before=dotAliveWhalePose(a.points[3],a,t,duration);
    expect(resized.opacity).toBe(before.opacity);
    expect(Number.isFinite(resized.x)).toBe(true);
    expect(Number.isFinite(resized.y)).toBe(true);
  });

  it("rejects unsafe viewport sizes, sample indices and nonfinite motion", () => {
    for(const bad of [-1,0,NaN,Infinity,6001]) {
      expect(()=>createDotAliveSignatureWhale(bad,900)).toThrow();
      expect(()=>createDotAliveSignatureWhale(1440,bad)).toThrow();
    }
    for(const [index,count] of [[-1,100],[100,100],[0,0],[1.2,80]]) {
      expect(()=>dotAliveWhaleLocalPoint(index,count)).toThrow();
    }
    const plan=createDotAliveSignatureWhale(1440,900);
    for(const bad of [-1,NaN,Infinity]) {
      expect(()=>dotAliveWhalePose(plan.points[0],plan,bad,duration)).toThrow();
    }
    expect(()=>dotAliveWhalePose(plan.points[0],plan,300,0)).toThrow();
    expect(()=>dotAliveWhalePose(plan.points[0],plan,300,duration,1.2)).toThrow();
  });
});
