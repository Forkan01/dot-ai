import { describe, expect, it } from "vitest";
import {
  DOT_ALIVE_JELLY_EXTENTS,
  createDotAliveJellyfish,
  dotAliveJellyLocalPoint,
  dotAliveJellyPose,
  type DotAliveJellyPart,
} from "../lib/dotAliveJellyfish";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

const duration = DOT_ALIVE_TIMELINE.schoolMs;
const viewports: readonly (readonly [number, number])[] = [
  [320,568], [390,844], [430,932], [1440,900], [1649,746], [1920,1080],
];

describe("DOT Alive C5B — authored bioluminescent jellyfish geometry", () => {
  it("uses one mobile jellyfish and two desktop jellyfish with bounded particles", () => {
    expect(createDotAliveJellyfish(320,568).map(x=>x.points.length)).toEqual([156]);
    expect(createDotAliveJellyfish(390,844).map(x=>x.points.length)).toEqual([156]);
    expect(createDotAliveJellyfish(1440,900).map(x=>x.points.length))
      .toEqual([346,212]);
    expect(createDotAliveJellyfish(1920,1080).map(x=>x.points.length))
      .toEqual([346,212]);
  });

  it("has all six semantic parts, including a recognizable bell and tentacles", () => {
    const parts = new Set<DotAliveJellyPart>();
    for(let i=0;i<346;i++) parts.add(dotAliveJellyLocalPoint(i,346).part);
    expect([...parts].sort()).toEqual([
      "bell","glint","oral-arm","outline","rim","tentacle",
    ]);
  });

  it("keeps each local silhouette inside declared extents", () => {
    for(const count of [156,212,346]) {
      for(let i=0;i<count;i++) {
        const point=dotAliveJellyLocalPoint(i,count);
        expect(point.x).toBeGreaterThanOrEqual(DOT_ALIVE_JELLY_EXTENTS.minX);
        expect(point.x).toBeLessThanOrEqual(DOT_ALIVE_JELLY_EXTENTS.maxX);
        expect(point.y).toBeGreaterThanOrEqual(DOT_ALIVE_JELLY_EXTENTS.minY);
        expect(point.y).toBeLessThanOrEqual(DOT_ALIVE_JELLY_EXTENTS.maxY);
      }
    }
  });

  it("has a domed upper outline and long separately sampled tentacle strands", () => {
    const list=Array.from({length:346},(_,i)=>dotAliveJellyLocalPoint(i,346));
    const outline=list.filter(p=>p.part==="outline");
    const arms=list.filter(p=>p.part==="oral-arm");
    const tentacles=list.filter(p=>p.part==="tentacle");
    expect(outline.some(p=>p.y< -0.27)).toBe(true);
    expect(tentacles.some(p=>p.y>0.60)).toBe(true);
    expect(new Set(tentacles.map(p=>p.strand)).size).toBe(7);
    expect(new Set(arms.map(p=>p.strand)).size).toBe(4);
  });

  it("keeps jellyfish safely at the aquarium edges away from title and input", () => {
    for(const [w,h] of viewports) {
      const plans=createDotAliveJellyfish(w,h);
      for(const plan of plans) {
        for(const p of plan.points) {
          expect(p.x).toBeGreaterThan(0);
          expect(p.x).toBeLessThan(w);
          expect(p.y).toBeGreaterThan(h*0.20);
          expect(p.y).toBeLessThan(h*0.70);
          expect(p.x < w*0.31 || p.x > w*0.69).toBe(true);
        }
      }
    }
  });

  it("rebuilds identical jellyfish deterministically for the same viewport", () => {
    const first=createDotAliveJellyfish(1440,900);
    const second=createDotAliveJellyfish(1440,900);
    expect(first).toEqual(second);
    expect(first[0].points[0]).not.toBe(second[0].points[0]);
  });

  it("fades in after entering SCHOOL and fades away before fish gathering", () => {
    const plan=createDotAliveJellyfish(1440,900)[0];
    const p=plan.points[0];
    expect(dotAliveJellyPose(p,plan,0,duration).opacity).toBe(0);
    expect(dotAliveJellyPose(p,plan,duration,duration).opacity).toBe(0);
    expect(dotAliveJellyPose(p,plan,duration/2,duration).opacity)
      .toBeCloseTo(1);
    expect(dotAliveJellyPose(p,plan,duration-50,duration).opacity)
      .toBeLessThan(0.01);
  });

  it("preserves exact local positions at both motion boundaries", () => {
    for(const plan of createDotAliveJellyfish(390,844)){
      for(const p of [plan.points[0],plan.points.at(-1)!]) {
        expect(dotAliveJellyPose(p,plan,0,duration)).toEqual({
          x:p.x,y:p.y,opacity:0,
        });
        expect(dotAliveJellyPose(p,plan,duration,duration)).toEqual({
          x:p.x,y:p.y,opacity:0,
        });
      }
    }
  });

  it("breathes the bell and waves tendrils differently across the swim", () => {
    const plan=createDotAliveJellyfish(1440,900)[0];
    const bell=plan.points.find(p=>p.part==="bell")!;
    const tentacle=plan.points.find(p=>p.part==="tentacle" && p.y>plan.centerY+plan.size*0.4)!;
    const times=[800,1550,2300,3100,4000];
    const spread=times.map(t=>{
      const b=dotAliveJellyPose(bell,plan,t,duration);
      const tail=dotAliveJellyPose(tentacle,plan,t,duration);
      return Math.abs((tail.x-tentacle.x)-(b.x-bell.x));
    });
    expect(Math.max(...spread)).toBeGreaterThan(0.2);
  });

  it("remains within the screen under bounded pulse/tentacle motion", () => {
    for(const [w,h] of viewports) {
      for(const plan of createDotAliveJellyfish(w,h)) {
        for(const t of [0,500,1500,2850,4200,5650]) {
          for(const p of plan.points) {
            const pose=dotAliveJellyPose(p,plan,t,duration);
            expect(pose.x).toBeGreaterThan(0);
            expect(pose.x).toBeLessThan(w);
            expect(pose.y).toBeGreaterThan(h*0.18);
            expect(pose.y).toBeLessThan(h*0.72);
            expect(pose.opacity).toBeGreaterThanOrEqual(0);
            expect(pose.opacity).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it("freezes displacement when the query is focused, without hiding the jelly", () => {
    const plan=createDotAliveJellyfish(390,844)[0];
    const point=plan.points[60];
    const full=dotAliveJellyPose(point,plan,2100,duration,1);
    const frozen=dotAliveJellyPose(point,plan,2100,duration,0);
    expect(frozen.x).toBe(point.x);
    expect(frozen.y).toBe(point.y);
    expect(frozen.opacity).toBe(full.opacity);
  });

  it("reuses the existing absolute clock after a desktop-to-mobile resize", () => {
    const a=createDotAliveJellyfish(1440,900)[0];
    const b=createDotAliveJellyfish(390,844)[0];
    const time=2200;
    const first=dotAliveJellyPose(a.points[0],a,time,duration);
    const resized=dotAliveJellyPose(b.points[0],b,time,duration);
    expect(resized.opacity).toBe(first.opacity);
    expect(resized.x).not.toBe(first.x);
    expect(dotAliveJellyPose(b.points[0],b,time,duration))
      .toEqual(resized);
  });

  it("rejects malformed viewports, samples and time or energy", () => {
    for(const n of [-1,0,NaN,Infinity,6001]){
      expect(()=>createDotAliveJellyfish(n,900)).toThrow();
      expect(()=>createDotAliveJellyfish(1440,n)).toThrow();
    }
    for(const [i,n] of [[-1,50],[50,50],[0,0],[1.2,40]]){
      expect(()=>dotAliveJellyLocalPoint(i,n)).toThrow();
    }
    const plan=createDotAliveJellyfish(1440,900)[0];
    for(const bad of [-1,NaN,Infinity]){
      expect(()=>dotAliveJellyPose(plan.points[0],plan,bad,duration))
        .toThrow();
    }
    expect(()=>dotAliveJellyPose(plan.points[0],plan,100,0)).toThrow();
    expect(()=>dotAliveJellyPose(plan.points[0],plan,100,duration,1.5))
      .toThrow();
  });
});
