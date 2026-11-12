import { describe, expect, it } from "vitest";
import { createDots, setTargets } from "../lib/dotEngine";
import { beginDotTransition, updateDotTransition } from "../lib/dotTransition";
import {
  applyDotAliveVisibleHandoff, blendDotAliveHex,
  dotAliveMorphAppearance,
} from "../lib/dotAliveMorphContinuity";
import { dotAliveFishLayout, createDotAliveSchoolTargets } from "../lib/dotAliveScene";
import { dotAliveSwimOffset } from "../lib/dotAliveFishMotion";
import { dotAliveCruiseOffset } from "../lib/dotAliveCruisePaths";
import { dotAliveFishLightStyle } from "../lib/dotAliveFishLighting";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

describe("DOT Alive C4B — no legacy fish flash at fish-to-brand handoff", () => {
  it("keeps full C4 fish style at the first gather frame and full brand at its end", () => {
    expect(dotAliveMorphAppearance("school", 0.9))
      .toEqual({fishWeight:1,auraWeight:1});
    expect(dotAliveMorphAppearance("gather", 0))
      .toEqual({fishWeight:1,auraWeight:1});
    expect(dotAliveMorphAppearance("gather", 1))
      .toEqual({fishWeight:0,auraWeight:0});
    expect(dotAliveMorphAppearance("brand", 0.4))
      .toEqual({fishWeight:0,auraWeight:0});
  });

  it("returns to the same cinematic fish appearance in the opposite direction", () => {
    expect(dotAliveMorphAppearance("reform",0))
      .toEqual({fishWeight:0,auraWeight:0});
    expect(dotAliveMorphAppearance("reform",1))
      .toEqual({fishWeight:1,auraWeight:1});
    expect(dotAliveMorphAppearance("school",0))
      .toEqual({fishWeight:1,auraWeight:1});
  });

  it("blends fish geometry continuously and delays the fish aura until home", () => {
    let lastFishWeight=1;
    let lastAuraWeight=1;
    for(let n=0;n<=100;n++){
      const p=n/100;
      const a=dotAliveMorphAppearance("gather",p);
      const back=dotAliveMorphAppearance("reform",p);
      expect(a.fishWeight).toBeGreaterThanOrEqual(0);
      expect(a.fishWeight).toBeLessThanOrEqual(lastFishWeight);
      expect(a.auraWeight).toBeLessThanOrEqual(lastAuraWeight);
      expect(back.fishWeight).toBeGreaterThanOrEqual(0);
      expect(back.fishWeight).toBeLessThanOrEqual(1);
      if (p<=0.68) expect(back.auraWeight).toBe(0);
      lastFishWeight=a.fishWeight;
      lastAuraWeight=a.auraWeight;
    }
    expect(dotAliveMorphAppearance("gather",0.5).fishWeight)
      .toBeCloseTo(0.5);
    expect(dotAliveMorphAppearance("reform",0.5).fishWeight)
      .toBeCloseTo(0.5);
  });

  it("preserves exact palette endpoints and mixes colored DOTs gradually", () => {
    const fish="#67ecff", brand="#e4f7ff";
    expect(blendDotAliveHex(fish,brand,0)).toBe(fish);
    expect(blendDotAliveHex(fish,brand,1)).toBe(brand);
    const half=blendDotAliveHex(fish,brand,0.5);
    expect(half).toMatch(/^#[0-9a-f]{6}$/);
    expect(half).not.toBe(fish);
    expect(half).not.toBe(brand);
    expect(blendDotAliveHex(fish,brand,0.5)).toBe(half);
  });

  it("retains the exact last painted fish coordinates as transition sources", () => {
    const dots=createDots(4,300,300);
    const painted=new Float64Array([
      41.125, 61.875, 94.5, 121.25,
      172.375, 83.625, 222.75, 116.5,
    ]);
    for(let i=0;i<dots.length;i++){
      dots[i].x=10+i*10;dots[i].y=30;
    }
    applyDotAliveVisibleHandoff(dots,painted);
    const logo=dots.map((_,i)=>({x:130+i*16,y:210}));
    setTargets(dots,logo);
    const transition=beginDotTransition(dots,1850,5700,"ease-in-out");
    for(let i=0;i<dots.length;i++){
      expect(transition.starts[i].x).toBe(painted[i*2]);
      expect(transition.starts[i].y).toBe(painted[i*2+1]);
    }
    updateDotTransition(transition,5700);
    for(let i=0;i<dots.length;i++){
      expect(dots[i].x).toBe(painted[i*2]);
      expect(dots[i].y).toBe(painted[i*2+1]);
    }
    updateDotTransition(transition,7550);
    for(let i=0;i<dots.length;i++){
      expect(dots[i].x).toBe(logo[i].x);
      expect(dots[i].y).toBe(logo[i].y);
    }
  });

  it("the actual articulated tail pose can be transferred without flattening fish", () => {
    const [width,height]=[1440,900];
    const fishes=dotAliveFishLayout(width,height);
    const school=createDotAliveSchoolTargets(1200,width,height);
    const dots=createDots(school.length,width,height);
    const pose=new Float64Array(school.length*2);
    const t=2400;
    const cruise=fishes.map((f,i)=>dotAliveCruiseOffset(
      f,i,t,DOT_ALIVE_TIMELINE.schoolMs,width,height,
    ));
    for(let i=0;i<school.length;i++){
      const p=school[i];
      const bend=dotAliveSwimOffset(p,fishes[p.fish],t);
      pose[2*i]=p.x+bend.x+cruise[p.fish].x;
      pose[2*i+1]=p.y+bend.y+cruise[p.fish].y;
      dots[i].x=p.x;dots[i].y=p.y;
    }
    expect(Math.hypot(pose[0]-school[0].x,pose[1]-school[0].y))
      .toBeGreaterThan(1);
    applyDotAliveVisibleHandoff(dots,pose);
    for(let i=0;i<school.length;i++){
      expect(dots[i].x).toBe(pose[i*2]);
      expect(dots[i].y).toBe(pose[i*2+1]);
    }
    const fishStyle=dotAliveFishLightStyle(school[0],fishes[0],0);
    expect(blendDotAliveHex(fishStyle.fill,"#66e9ff",0))
      .toBe(fishStyle.fill);
  });

  it("preserves original DOT identity, radius and opacity through handoff", () => {
    const dots=createDots(3,100,100);
    const refs=[...dots];
    const metadata=dots.map(p=>({
      id:p.id,radius:p.radius,opacity:p.opacity,
    }));
    applyDotAliveVisibleHandoff(dots,
      new Float64Array([12,20,32,40,52,60]));
    for(let i=0;i<dots.length;i++){
      expect(dots[i]).toBe(refs[i]);
      expect({
        id:dots[i].id,radius:dots[i].radius,opacity:dots[i].opacity,
      }).toEqual(metadata[i]);
    }
  });

  it("rejects malformed/missing captured positions without partial mutation", () => {
    const dots=createDots(2,100,100);
    const start=dots.map(p=>({x:p.x,y:p.y}));
    expect(()=>applyDotAliveVisibleHandoff(dots,new Float64Array(2)))
      .toThrow();
    expect(()=>applyDotAliveVisibleHandoff(dots,
      new Float64Array([1,2,Infinity,4]))).toThrow();
    expect(dots.map(p=>({x:p.x,y:p.y}))).toEqual(start);
  });

  it("rejects invalid visual progression or malformed DOT colors", () => {
    for(const bad of [-1,1.5,NaN,Infinity]){
      expect(()=>dotAliveMorphAppearance("gather",bad)).toThrow();
      expect(()=>blendDotAliveHex("#ff0000","#ffffff",bad)).toThrow();
    }
    expect(()=>blendDotAliveHex("red","#abcdef",0.5)).toThrow();
    expect(()=>blendDotAliveHex("#abc","#abcdef",0.5)).toThrow();
    expect(()=>dotAliveMorphAppearance("unknown" as never,0.5)).toThrow();
  });
});
