import { describe, expect, it } from "vitest";
import type { Dot } from "../lib/dotEngine";
import {
  rebaseDotAliveDots, dotAliveResizeEaseMs,
} from "../lib/dotAliveResponsiveReflow";
import { dotAliveFrameAt } from "../lib/dotAliveBranding";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

const existing: Dot[] = [
  {id:0,x:50,y:25,targetX:75,targetY:30,radius:1.2,opacity:0.9},
  {id:1,x:100,y:50,targetX:110,targetY:75,radius:1.6,opacity:0.8},
  {id:2,x:150,y:75,targetX:170,targetY:95,radius:2.0,opacity:0.7},
];

describe("DOT Alive responsive reflow — preserve animation without restarting", () => {
  it("scales on-screen and target coordinates into the new viewport", () => {
    const moved = rebaseDotAliveDots(existing, 3, 200, 100, 400, 300);
    expect(moved.map(p => [p.x, p.y])).toEqual([
      [100, 75], [200, 150], [300, 225],
    ]);
    expect(moved[1].targetX).toBe(220);
    expect(moved[1].targetY).toBe(225);
    expect(moved[2].opacity).toBe(0.7);
  });

  it("preserves the original source particles without mutation", () => {
    const before=structuredClone(existing);
    const result=rebaseDotAliveDots(existing, 3, 200, 100, 300, 150);
    expect(existing).toEqual(before);
    expect(result[0]).not.toBe(existing[0]);
    expect(result.map(p=>p.id)).toEqual([0,1,2]);
  });

  it("reduces desktop count on mobile while retaining spatial distribution", () => {
    const moved=rebaseDotAliveDots(existing, 2, 200, 100, 80, 100);
    expect(moved).toHaveLength(2);
    expect(moved[0].x).toBe(20);
    expect(moved[1].x).toBe(60);
    expect(moved.every(p=>p.x>=0&&p.x<=80)).toBe(true);
  });

  it("expands mobile count without generating random new dots", () => {
    const moved=rebaseDotAliveDots(existing, 6, 200, 100, 400, 200);
    expect(moved).toHaveLength(6);
    expect(moved.map(p=>p.x)).toEqual([100,100,200,200,300,300]);
    expect(moved.map(p=>p.id)).toEqual([0,1,2,3,4,5]);
  });

  it("supports a zero-sized target particle list", () => {
    expect(rebaseDotAliveDots(existing, 0, 200, 100, 50, 50)).toEqual([]);
  });

  it("rejects invalid dimensions, unsafe counts, and absent source state", () => {
    for(const size of [0,-1,NaN,Infinity]) {
      expect(()=>rebaseDotAliveDots(existing,3,size,100,200,100)).toThrow();
      expect(()=>rebaseDotAliveDots(existing,3,200,100,size,100)).toThrow();
    }
    for(const count of [-1,1.5,NaN,4001]) {
      expect(()=>rebaseDotAliveDots(existing,count,200,100,100,100)).toThrow();
    }
    expect(()=>rebaseDotAliveDots([],3,200,100,100,100)).toThrow();
  });

  it("resizing during school or brand uses a short reflow, not a full-loop replay", () => {
    expect(dotAliveResizeEaseMs(1000,"school")).toBe(200);
    const brandStart=DOT_ALIVE_TIMELINE.schoolMs + DOT_ALIVE_TIMELINE.morphMs;
    expect(dotAliveResizeEaseMs(brandStart+200,"brand")).toBe(200);
  });

  it("gather resize keeps the remaining phase duration", () => {
    const start=DOT_ALIVE_TIMELINE.schoolMs;
    expect(dotAliveResizeEaseMs(start,"gather")).toBe(DOT_ALIVE_TIMELINE.morphMs);
    const halfway=start+DOT_ALIVE_TIMELINE.morphMs/2;
    expect(dotAliveResizeEaseMs(halfway,"gather"))
      .toBeCloseTo(DOT_ALIVE_TIMELINE.morphMs/2);
  });

  it("reform resize preserves the current progress toward fish", () => {
    const start=DOT_ALIVE_TIMELINE.schoolMs+
      DOT_ALIVE_TIMELINE.morphMs+DOT_ALIVE_TIMELINE.wordmarkMs;
    expect(dotAliveResizeEaseMs(start,"reform"))
      .toBe(DOT_ALIVE_TIMELINE.reformMs);
    expect(dotAliveResizeEaseMs(start+DOT_ALIVE_TIMELINE.reformMs/2,"reform"))
      .toBeCloseTo(DOT_ALIVE_TIMELINE.reformMs/2);
  });

  it("rejects a mismatched phase instead of accidentally resetting the clock", () => {
    expect(dotAliveFrameAt(0).phase).toBe("school");
    expect(()=>dotAliveResizeEaseMs(0,"brand")).toThrow();
    expect(()=>dotAliveResizeEaseMs(-1,"school")).toThrow();
  });
});
