import { describe, expect, it } from "vitest";
import { dotAliveSwimEnvelope, dotAliveSwimOffset } from "../lib/dotAliveFishMotion";
import { dotAliveFishLayout, createDotAliveSchoolTargets } from "../lib/dotAliveScene";

describe("DOT Alive C2 — natural fish body and tail motion", () => {
  const fish = dotAliveFishLayout(1440, 900);
  const school = createDotAliveSchoolTargets(1200,1440,900);

  it("drifts and articulates deterministically without mutating DOT targets", () => {
    const before = structuredClone(school);
    const p = school[20];
    const a = dotAliveSwimOffset(p, fish[p.fish], 1500);
    const b = dotAliveSwimOffset(p, fish[p.fish], 1500);
    expect(a).toEqual(b);
    expect(school).toEqual(before);
  });

  it("produces visibly more tail flex than rigid head movement", () => {
    const f = fish[0];
    const head = { x:f.x+0.31*f.length, y:f.y, fish:0, part:"eye" as const };
    const rear = { x:f.x-0.55*f.length, y:f.y, fish:0, part:"tail" as const };
    const h = dotAliveSwimOffset(head, f, 1150);
    const t = dotAliveSwimOffset(rear, f, 1150);
    expect(Math.abs(t.y-h.y)).toBeGreaterThan(1);
  });

  it("retains movement on fish swimming in either direction", () => {
    for (let i = 0; i < fish.length; i++) {
      const p = school.find(p => p.fish === i && p.part === "tail");
      expect(p).toBeDefined();
      const motion = dotAliveSwimOffset(p!,fish[i],1800);
      expect(Number.isFinite(motion.x)).toBe(true);
      expect(Number.isFinite(motion.y)).toBe(true);
      expect(Math.abs(motion.x)+Math.abs(motion.y)).toBeGreaterThan(0);
    }
  });

  it("caps displacement to subtle amounts on wide desktop and small phone", () => {
    for (const [width,height] of [[320,568],[390,844],[1440,900]]) {
      const f = dotAliveFishLayout(width,height);
      const points = createDotAliveSchoolTargets(1000,width,height);
      for (const p of points) {
        const result=dotAliveSwimOffset(p,f[p.fish],1950);
        expect(Math.abs(result.x)).toBeLessThan(16);
        expect(Math.abs(result.y)).toBeLessThan(29);
      }
    }
  });

  it("returns zero motion with quiet or reduced-motion energy zero", () => {
    const p=school[0];
    expect(dotAliveSwimOffset(p,fish[0],1450,0)).toEqual({x:0,y:0});
  });

  it("fades movement to zero before morphing into DOT AI", () => {
    expect(dotAliveSwimEnvelope(0,5700)).toBe(0);
    expect(dotAliveSwimEnvelope(5700,5700)).toBe(0);
    expect(dotAliveSwimEnvelope(2800,5700)).toBeCloseTo(1);
    const edge=dotAliveSwimEnvelope(5500,5700);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(0.5);
  });

  it("never produces out-of-range motion envelope values", () => {
    for(let t=-200;t<=6100;t+=43) {
      const s=dotAliveSwimEnvelope(t,5700);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });

  it("animates dorsal and ventral fins out of phase while keeping a shared body", () => {
    const fish = dotAliveFishLayout(1440,900)[0];
    const dorsal = { x:fish.x, y:fish.y-fish.length*0.22,
      fish:0, part:"fin" as const };
    const ventral = { x:fish.x, y:fish.y+fish.length*0.20,
      fish:0, part:"fin" as const };
    // Fin tips can briefly pass through the same offset even when their
    // phases differ. Compare their fin-only displacement over time rather
    // than asserting separation at one arbitrary instant.
    const samples = [350, 850, 1350, 2050, 2700, 3350, 4100];
    const differences = samples.map(time => {
      const upper = dotAliveSwimOffset(dorsal,fish,time).y -
        dotAliveSwimOffset({...dorsal,part:"body"},fish,time).y;
      const lower = dotAliveSwimOffset(ventral,fish,time).y -
        dotAliveSwimOffset({...ventral,part:"body"},fish,time).y;
      return Math.abs(upper-lower);
    });
    expect(Math.max(...differences)).toBeGreaterThan(1);
    expect(differences.filter(delta => delta > 0.2).length)
      .toBeGreaterThanOrEqual(4);
  });

  it("keeps the added traveling body wave within the bounded motion budget", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      const fish=dotAliveFishLayout(width,height);
      const points=createDotAliveSchoolTargets(1100,width,height);
      for(const t of [300,1100,2200,3300,4700]){
        for(const point of points) {
          const motion=dotAliveSwimOffset(point,fish[point.fish],t);
          expect(Math.abs(motion.x)).toBeLessThan(16);
          expect(Math.abs(motion.y)).toBeLessThan(29);
        }
      }
    }
  });

  it("rejects invalid time, duration and motion energy", () => {
    const p=school[0];
    for(const bad of [-1,NaN,Infinity,1.1]) {
      expect(()=>dotAliveSwimOffset(p,fish[0],1200,bad)).toThrow();
    }
    expect(()=>dotAliveSwimOffset(p,fish[0],-1)).toThrow();
    expect(()=>dotAliveSwimEnvelope(NaN,5700)).toThrow();
    expect(()=>dotAliveSwimEnvelope(500,0)).toThrow();
  });
});
