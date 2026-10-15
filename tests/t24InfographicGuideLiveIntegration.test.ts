import { describe, expect, it, vi } from "vitest";
import {
  advanceInfographicLivePlaybackClocks,
  projectInfographicLiveGuide,
  type InfographicDotPlaybackClock,
} from "@/lib/infographicGuideLiveIntegration";
import {
  createInfographicGuidePlayback,
  reduceInfographicGuidePlayback,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";
import {
  sampleInfographicGuidedStep,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

const W = 800, H = 600;
const layer = () => createEditableInfographicDemoLayer();
const scene = (dotTimeMs = 0) => createInfographicLiveFrame(dotTimeMs, W, H).scene;
function guide(): InfographicGuideV1 {
  const authored = createInfographicDemoGuide(layer(), scene());
  if (!authored) throw new Error("Expected existing offline guide");
  return authored;
}
function initial(): InfographicGuidePlaybackState {
  return createInfographicGuidePlayback(guide());
}
function animated(): InfographicGuidePlaybackState {
  return reduceInfographicGuidePlayback(guide(), initial(), { type: "start" });
}
function atGuideTime(timeMs: number) {
  return reduceInfographicGuidePlayback(guide(), animated(), { type: "seek", timeMs });
}
const dot = (timeMs = 500.25, playing = false): InfographicDotPlaybackClock =>
  ({timeMs, playing});
const accompanied = (state: InfographicGuidePlaybackState) =>
  ({guide: guide(), state});

describe("T24-R3-B2-B RED — pure independent DOT and guide clock coordination", () => {
  it("advances guide without changing paused DOT pose or play state", () => {
    const result = advanceInfographicLivePlaybackClocks(
      dot(), accompanied(animated()), 150.6, 8000
    );
    expect(result.dot).toEqual(dot());
    expect(result.guide).toEqual({
      mode: "animated", playing: true, timeMs: 151, stepIndex: 0,
    });
  });

  it("advances DOT without moving a manually navigated guide clock", () => {
    const manual = reduceInfographicGuidePlayback(guide(), initial(), {
      type: "navigate", direction: "next",
    });
    const result = advanceInfographicLivePlaybackClocks(
      dot(300.25, true), accompanied(manual), 120.5, 8000
    );
    expect(result.dot).toEqual(dot(420.75, true));
    expect(result.guide).toEqual(manual);
  });

  it("runs both clocks independently on the same positive delta", () => {
    const result = advanceInfographicLivePlaybackClocks(
      dot(500.25,true), accompanied(animated()), 151.6, 8000
    );
    expect(result.dot).toEqual(dot(651.85,true));
    expect(result.guide).toMatchObject({timeMs:152,playing:true,stepIndex:0});
  });

  it("keeps a paused guide at its selected step while DOT continues", () => {
    const result = advanceInfographicLivePlaybackClocks(
      dot(100,true), accompanied(atGuideTime(1550)), 1500, 8000
    );
    expect(result.dot).toEqual(dot(1600,true));
    expect(result.guide).toEqual(atGuideTime(1550));
  });

  it("does not create a new guide when session is null", () => {
    const result = advanceInfographicLivePlaybackClocks(
      dot(100,true),null,250,8000
    );
    expect(result).toEqual({dot:dot(350,true),guide:null});
  });

  it("stops DOT independently at the inclusive DOT end without stopping guide", () => {
    const result = advanceInfographicLivePlaybackClocks(
      dot(7900,true),accompanied(animated()),300,8000
    );
    expect(result.dot).toEqual(dot(8000,false));
    expect(result.guide).toMatchObject({timeMs:300,playing:true});
  });

  it("stops the guide at 4000ms without stopping active DOT particles", () => {
    const lastGuide = reduceInfographicGuidePlayback(guide(),atGuideTime(3900),{
      type:"resume",
    });
    const result = advanceInfographicLivePlaybackClocks(
      dot(100,true),accompanied(lastGuide),300,8000
    );
    expect(result.dot).toEqual(dot(400,true));
    expect(result.guide).toEqual({
      mode:"animated",playing:false,timeMs:4000,stepIndex:2,
    });
  });

  it("clamps negative animation deltas without moving either clock backwards", () => {
    const result=advanceInfographicLivePlaybackClocks(
      dot(100,true),accompanied(animated()),-10,8000
    );
    expect(result.dot).toEqual(dot(100,true));
    expect(result.guide).toEqual(animated());
  });

  it("preserves nonplaying DOT fractional time exactly", () => {
    const result=advanceInfographicLivePlaybackClocks(dot(712.123,false),null,333,8000);
    expect(result.dot.timeMs).toBe(712.123);
  });

  it("rejects negative, infinite or beyond-duration DOT time and malformed play flags", () => {
    for (const bad of [
      dot(-1,true),dot(8001,true),dot(NaN,false),dot(Infinity,true),
      {timeMs:100,playing:"yes"} as unknown as InfographicDotPlaybackClock,
    ]) {
      expect(() => advanceInfographicLivePlaybackClocks(
        bad,accompanied(animated()),16,8000
      )).toThrow(RangeError);
    }
  });

  it("rejects nonfinite deltas or invalid DOT duration", () => {
    for(const value of [NaN,Infinity,-Infinity]){
      expect(()=>advanceInfographicLivePlaybackClocks(
        dot(),accompanied(animated()),value,8000
      )).toThrow(RangeError);
      expect(()=>advanceInfographicLivePlaybackClocks(
        dot(),null,16,value
      )).toThrow(RangeError);
    }
    expect(()=>advanceInfographicLivePlaybackClocks(
      dot(),null,16,0
    )).toThrow(RangeError);
  });

  it("rejects malformed guide-state combinations before advancing DOT", () => {
    const broken={...animated(),stepIndex:999};
    expect(()=>advanceInfographicLivePlaybackClocks(
      dot(100,true),accompanied(broken),16,8000
    )).toThrow(RangeError);
  });

  it("is fully deterministic, detached and never mutates either supplied clock", () => {
    const priorDot=dot(350,true), priorGuide=accompanied(animated());
    const before=JSON.stringify({priorDot,priorGuide});
    const a=advanceInfographicLivePlaybackClocks(priorDot,priorGuide,16.6,8000);
    const b=advanceInfographicLivePlaybackClocks(priorDot,priorGuide,16.6,8000);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.dot).not.toBe(priorDot);
    expect(a.guide).not.toBe(priorGuide.state);
    expect(JSON.stringify({priorDot,priorGuide})).toBe(before);
  });
});

describe("T24-R3-B2-B RED — presentation over the supplied live DOT pose", () => {
  it("retains R2 complete semantic step in manual guide mode", () => {
    const step=reduceInfographicGuidePlayback(guide(),initial(),{
      type:"navigate",direction:"next",
    });
    const result=projectInfographicLiveGuide(
      guide(),step,layer(),scene(2000),W,H,false
    );
    const baseline=sampleInfographicGuidedStep(
      guide(),layer(),scene(2000),W,H,1
    );
    expect(result.choreography).toBeNull();
    expect(result.guidedFrame).toEqual(baseline);
    expect(result.guidedFrame.presentation.links[0].end.x)
      .toBeCloseTo(0.56*W,6);
  });

  it("does not accidentally fade a manual step even when reduced motion is off", () => {
    const result=projectInfographicLiveGuide(
      guide(),initial(),layer(),scene(0),W,H,false
    );
    expect(result.choreography).toBeNull();
    expect(result.guidedFrame.focusNodeIds).toEqual(["lesson-heading"]);
  });

  it("uses R3-A per-object reveal values during opt-in animation", () => {
    const result=projectInfographicLiveGuide(
      guide(),atGuideTime(1350),layer(),scene(2000),W,H,false
    );
    expect(result.choreography).not.toBeNull();
    expect(result.guidedFrame.stepIndex).toBe(1);
    expect(result.choreography?.guideFrame).toEqual(result.guidedFrame);
    expect(result.choreography?.nodeOpacities.find(v=>v.id==="motion-note")?.opacity)
      .toBeCloseTo(0.75,10);
    expect(result.choreography?.nodeOpacities.find(v=>v.id==="lesson-heading")?.opacity)
      .toBe(1);
    expect(result.choreography?.linkOpacities[0].opacity).toBeCloseTo(0.75,10);
  });

  it("renders every visible node and link immediately for reduced motion", () => {
    const result=projectInfographicLiveGuide(
      guide(),atGuideTime(1200),layer(),scene(2000),W,H,true
    );
    expect(result.choreography?.nodeOpacities.every(v=>v.opacity===1)).toBe(true);
    expect(result.choreography?.linkOpacities.every(v=>v.opacity===1)).toBe(true);
  });

  it("never changes semantic contents when reduced motion changes", () => {
    const args=[guide(),atGuideTime(1350),layer(),scene(2000)] as const;
    const regular=projectInfographicLiveGuide(...args,W,H,false);
    const reduced=projectInfographicLiveGuide(...args,W,H,true);
    expect(regular.guidedFrame).toEqual(reduced.guidedFrame);
  });

  it("projects the current DOT sample without changing independent guide opacity", () => {
    const atStart=projectInfographicLiveGuide(
      guide(),atGuideTime(1350),layer(),scene(0),W,H,false
    );
    const atMotion=projectInfographicLiveGuide(
      guide(),atGuideTime(1350),layer(),scene(2000),W,H,false
    );
    expect(atStart.guidedFrame.presentation.links[0].end)
      .not.toEqual(atMotion.guidedFrame.presentation.links[0].end);
    expect(atStart.choreography?.nodeOpacities)
      .toEqual(atMotion.choreography?.nodeOpacities);
    expect(atMotion.guidedFrame.presentation.links[0].end.x)
      .toBeCloseTo(0.56*W,6);
  });

  it("rejects invalid viewport, playback or reduced-motion flag", () => {
    expect(()=>projectInfographicLiveGuide(
      guide(),initial(),layer(),scene(),0,H,false
    )).toThrow(RangeError);
    expect(()=>projectInfographicLiveGuide(
      guide(),{...initial(),playing:true},layer(),scene(),W,H,false
    )).toThrow(RangeError);
    expect(()=>projectInfographicLiveGuide(
      guide(),initial(),layer(),scene(),W,H,"false" as unknown as boolean
    )).toThrow(RangeError);
  });

  it("retains scene, layer and guide without mutation or model calls", () => {
    const g=guide(), l=layer(), dotFrame=createInfographicLiveFrame(2000,W,H);
    const state=atGuideTime(1350), before=JSON.stringify({g,l,dotFrame,state});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      projectInfographicLiveGuide(g,state,l,dotFrame.scene,W,H,false);
      projectInfographicLiveGuide(g,state,l,dotFrame.scene,W,H,true);
      expect(JSON.stringify({g,l,dotFrame,state})).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
