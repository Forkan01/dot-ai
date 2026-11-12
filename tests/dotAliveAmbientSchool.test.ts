import { describe, expect, it } from "vitest";
import {
  createDotAliveAmbientSchool, dotAliveAmbientMotion,
} from "../lib/dotAliveAmbientSchool";

describe("DOT Alive C3 — light-weight semantic DOT background shoals", () => {
  it("generates a fixed small particle budget on phone and desktop", () => {
    expect(createDotAliveAmbientSchool(390,844)).toHaveLength(210);
    expect(createDotAliveAmbientSchool(1440,900)).toHaveLength(396);
  });

  it("remains deterministic across repeated viewport geometry calculations", () => {
    const a=createDotAliveAmbientSchool(390,844);
    const b=createDotAliveAmbientSchool(390,844);
    expect(a).toEqual(b);
  });

  it("renders tiny readable fish with body, forked tail, fin and eye", () => {
    const points=createDotAliveAmbientSchool(1440,900);
    const parts=new Set(points.map(p=>p.part));
    for(const part of ["body","tail","fin","eye"]) {
      expect(parts.has(part as typeof points[number]["part"])).toBe(true);
    }
    expect(new Set(points.map(p=>p.group))).toEqual(new Set([0,1]));
    expect(new Set(points.map(p=>p.group+":"+p.fish)).size).toBe(11);
  });

  it("keeps distant fish groups out of the central particle title", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      for(const p of createDotAliveAmbientSchool(width,height)){
        expect(p.y/height < 0.29 || p.y/height > 0.60).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThan(height*0.76);
      }
    }
  });

  it("keeps every fish on-screen while softly drifting", () => {
    for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
      for(const p of createDotAliveAmbientSchool(width,height)){
        for(const t of [0,1000,3500,9000,20000]){
          const o=dotAliveAmbientMotion(p,t);
          expect(p.x+o.x).toBeGreaterThanOrEqual(0);
          expect(p.x+o.x).toBeLessThanOrEqual(width);
          expect(p.y+o.y).toBeGreaterThanOrEqual(0);
          expect(p.y+o.y).toBeLessThan(height*0.78);
        }
      }
    }
  });

  it("moves each group coherently and reproducibly with the shared clock", () => {
    const p=createDotAliveAmbientSchool(1440,900)[0];
    const once=dotAliveAmbientMotion(p,2800);
    expect(once).toEqual(dotAliveAmbientMotion(p,2800));
    expect(once).not.toEqual(dotAliveAmbientMotion(p,3400));
    expect(Math.abs(once.x)).toBeLessThanOrEqual(11);
    expect(Math.abs(once.y)).toBeLessThanOrEqual(4.5);
  });

  it("holds a perfectly still composition with reduced motion enabled", () => {
    const points=createDotAliveAmbientSchool(390,844);
    for(const p of [points[0], points[100], points[209]]){
      expect(dotAliveAmbientMotion(p,9000,true)).toEqual({x:0,y:0});
    }
  });

  it("does not mutate the immutable DOT point geometry", () => {
    const point=createDotAliveAmbientSchool(390,844)[0];
    const before={...point};
    dotAliveAmbientMotion(point,1800);
    expect(point).toEqual(before);
  });

  it("rejects unsafe viewport and timeline values", () => {
    for(const bad of [0,-1,NaN,Infinity,6001]){
      expect(()=>createDotAliveAmbientSchool(bad,800)).toThrow();
    }
    const point=createDotAliveAmbientSchool(390,844)[0];
    expect(()=>dotAliveAmbientMotion(point,-1)).toThrow();
    expect(()=>dotAliveAmbientMotion(point,NaN)).toThrow();
    expect(()=>dotAliveAmbientMotion({...point,group:-1},2000)).toThrow();
  });
});
