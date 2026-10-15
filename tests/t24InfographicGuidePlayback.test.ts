import { describe, expect, it, vi } from "vitest";
import {
  createInfographicGuidePlayback,
  infographicGuidePlaybackDuration,
  reduceInfographicGuidePlayback,
  type InfographicGuidePlaybackAction,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";

function guide(): InfographicGuideV1 {
  const value = createInfographicDemoGuide(
    createEditableInfographicDemoLayer(),
    createInfographicLiveFrame(0, 800, 600).scene
  );
  if (!value) throw new Error("Demo guide unavailable");
  return value;
}
function initial() { return createInfographicGuidePlayback(guide()); }
function run(state: InfographicGuidePlaybackState, action: InfographicGuidePlaybackAction) {
  return reduceInfographicGuidePlayback(guide(), state, action);
}
function started() { return run(initial(), {type:"start"}); }
function at(timeMs: number) { return run(started(), {type:"seek",timeMs}); }

describe("T24-R3-B2-A RED — separate deterministic guided playback", () => {
  it("computes the exact authored 4000ms guide duration", () => {
    expect(infographicGuidePlaybackDuration(guide())).toBe(4000);
  });
  it("rejects malformed guide durations or zero authored steps", () => {
    const g=guide();
    for(const wrong of [
      {...g,steps:[]},
      {...g,steps:g.steps.map((step,i)=>i===0?{...step,durationMs:0}:step)},
    ]){
      expect(()=>infographicGuidePlaybackDuration(wrong)).toThrow(RangeError);
    }
  });
  it("initially preserves R2 manual mode, paused at first step", () => {
    expect(initial()).toEqual({mode:"manual",playing:false,timeMs:0,stepIndex:0});
  });
  it("constructs independently detached but equal initial states", () => {
    const a=initial(), b=initial();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
  it("enters animated playback only after an explicit start action", () => {
    expect(started()).toEqual({mode:"animated",playing:true,timeMs:0,stepIndex:0});
  });
  it("starts again from zero when Start is activated from a later step", () => {
    expect(run(at(1600),{type:"start"})).toEqual(started());
  });
  it("advances only the independent guide clock while playing", () => {
    expect(run(started(),{type:"tick",deltaMs:150}))
      .toEqual({mode:"animated",playing:true,timeMs:150,stepIndex:0});
  });
  it("rounds fractional frame deltas to integer guide milliseconds", () => {
    expect(run(started(),{type:"tick",deltaMs:150.6}).timeMs).toBe(151);
    expect(run(started(),{type:"tick",deltaMs:0.3}).timeMs).toBe(0);
  });
  it("clamps backward-frame jitter to zero without rewinding", () => {
    expect(run(at(1800),{type:"resume"}).playing).toBe(true);
    const active=run(at(1800),{type:"resume"});
    expect(run(active,{type:"tick",deltaMs:-8})).toEqual(active);
  });
  it("crosses guide step boundaries at 1200 and 3000ms", () => {
    expect(run(started(),{type:"tick",deltaMs:1199}).stepIndex).toBe(0);
    expect(run(started(),{type:"tick",deltaMs:1200}).stepIndex).toBe(1);
    expect(run(started(),{type:"tick",deltaMs:3000}).stepIndex).toBe(2);
  });
  it("stops exactly at the inclusive end and never wraps", () => {
    const last=run(started(),{type:"tick",deltaMs:999999});
    expect(last).toEqual({mode:"animated",playing:false,timeMs:4000,stepIndex:2});
    expect(run(last,{type:"tick",deltaMs:1000})).toEqual(last);
  });
  it("does not change manual or paused state when a tick arrives", () => {
    const manual=initial(), paused=at(1450);
    expect(run(manual,{type:"tick",deltaMs:500})).toEqual(manual);
    expect(run(paused,{type:"tick",deltaMs:500})).toEqual(paused);
  });
  it("pauses animated playback without resetting guide clock or step", () => {
    const active=run(at(1550),{type:"resume"});
    expect(run(active,{type:"pause"}))
      .toEqual({mode:"animated",playing:false,timeMs:1550,stepIndex:1});
  });
  it("resumes only animated playback; manual mode cannot auto-activate", () => {
    expect(run(at(1550),{type:"resume"}))
      .toEqual({mode:"animated",playing:true,timeMs:1550,stepIndex:1});
    expect(run(initial(),{type:"resume"})).toEqual(initial());
  });
  it("explicitly resumes from the start when already at the final frame", () => {
    expect(run(at(4000),{type:"resume"})).toEqual(started());
  });
  it("restarts guide playback paused at 0 without automatically playing", () => {
    expect(run(at(2100),{type:"restart"}))
      .toEqual({mode:"animated",playing:false,timeMs:0,stepIndex:0});
  });
  it("seeks within guide duration, rounding milliseconds and pausing", () => {
    expect(run(started(),{type:"seek",timeMs:1699.7}))
      .toEqual({mode:"animated",playing:false,timeMs:1700,stepIndex:1});
  });
  it("clamps seeks to both inclusive ends", () => {
    expect(at(-100)).toEqual({mode:"animated",playing:false,timeMs:0,stepIndex:0});
    expect(at(999999)).toEqual({mode:"animated",playing:false,timeMs:4000,stepIndex:2});
  });
  it("does not silently opt into animation when seeking from manual mode", () => {
    expect(()=>run(initial(),{type:"seek",timeMs:1200})).toThrow(RangeError);
  });
  it("manual First, Next and Last stay keyboard-friendly and nonwrapping", () => {
    const one=run(initial(),{type:"navigate",direction:"next"});
    expect(one).toEqual({mode:"manual",playing:false,timeMs:1200,stepIndex:1});
    expect(run(one,{type:"navigate",direction:"last"}))
      .toEqual({mode:"manual",playing:false,timeMs:3000,stepIndex:2});
    expect(run(one,{type:"navigate",direction:"first"})).toEqual(initial());
    expect(run(initial(),{type:"navigate",direction:"previous"})).toEqual(initial());
  });
  it("manual navigation during animation ends playback and reveals target step instantly", () => {
    const playing=run(at(1800),{type:"resume"});
    expect(run(playing,{type:"navigate",direction:"previous"})).toEqual(initial());
    expect(run(playing,{type:"navigate",direction:"next"}))
      .toEqual({mode:"manual",playing:false,timeMs:3000,stepIndex:2});
  });
  it("exiting animation retains current step as fully visible manual mode", () => {
    expect(run(at(4000),{type:"exit-animation"}))
      .toEqual({mode:"manual",playing:false,timeMs:3000,stepIndex:2});
    expect(run(initial(),{type:"exit-animation"})).toEqual(initial());
  });
  it("rejects invalid delta, seek time, or navigation action", () => {
    for(const v of [NaN,Infinity,-Infinity]){
      expect(()=>run(started(),{type:"tick",deltaMs:v})).toThrow(RangeError);
      expect(()=>run(started(),{type:"seek",timeMs:v})).toThrow(RangeError);
    }
    expect(()=>run(initial(),{type:"navigate",direction:"not-a-direction" as never}))
      .toThrow(RangeError);
  });
  it("rejects malformed state without mutating the earlier state", () => {
    const a=initial(), snapshot=JSON.stringify(a);
    for(const bad of [
      {...a,timeMs:NaN},
      {...a,stepIndex:9},
      {...a,playing:true},
      {...a,mode:"bad"},
      {...a,timeMs:1},
    ]){
      expect(()=>reduceInfographicGuidePlayback(guide(),
        bad as unknown as InfographicGuidePlaybackState,{type:"start"})).toThrow(RangeError);
    }
    expect(JSON.stringify(a)).toBe(snapshot);
  });
  it("rejects unknown action types instead of silently ignoring them", () => {
    expect(()=>run(initial(),{type:"delete-project"} as unknown as InfographicGuidePlaybackAction))
      .toThrow(RangeError);
  });
  it("never mutates authored guide, DOT frame, history or invokes a provider", () => {
    const g=guide(), scene=createInfographicLiveFrame(2000,800,600);
    const state=createInfographicGuidePlayback(g);
    const before=JSON.stringify({g,scene,state});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const played=reduceInfographicGuidePlayback(g,state,{type:"start"});
      const advanced=reduceInfographicGuidePlayback(g,played,{type:"tick",deltaMs:2200});
      expect(advanced.stepIndex).toBe(1);
      expect(JSON.stringify({g,scene,state})).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
