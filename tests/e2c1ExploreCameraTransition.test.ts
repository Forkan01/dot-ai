import { describe, expect, it, vi } from "vitest";
import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";
import {
  EXPLORE_CAMERA_TRANSITION_MS,
  createExploreCameraTransition,
  sampleExploreCameraTransition,
  type ExploreCameraTransition,
} from "@/lib/exploreCameraTransition";

const from=():StudentCanvasViewport=>({zoom:1,offsetX:0,offsetY:0});
const to=():StudentCanvasViewport=>({zoom:2,offsetX:-400,offsetY:-276});
const plan=(durationMs?:number)=>
  createExploreCameraTransition(from(),to(),1000,durationMs);
const frame=(ms:number, durationMs?:number)=>
  sampleExploreCameraTransition(plan(durationMs),ms);
const allKeys=(x:object)=>Object.keys(x).sort();

describe("E2-C1 RED — deterministic, bounded, scene-free camera motion",()=>{
  it("uses a deliberate 480ms default, not physics-engine timing",()=>{
    expect(EXPLORE_CAMERA_TRANSITION_MS).toBe(480);
    expect(plan().durationMs).toBe(EXPLORE_CAMERA_TRANSITION_MS);
  });
  it("constructs a start/end camera pair from valid frozen parameters",()=>{
    const a=Object.freeze(from()),b=Object.freeze(to());
    expect(createExploreCameraTransition(a,b,0,500)).toEqual({
      from:a,to:b,startedAtMs:0,durationMs:500
    });
  });
  it("returns detached copies for both cameras",()=>{
    const a=from(),b=to(),p=createExploreCameraTransition(a,b,1000,480);
    expect(p.from).not.toBe(a);
    expect(p.to).not.toBe(b);
    expect(p.from).not.toBe(p.to);
  });
  it("does not mutate inputs when creating a plan",()=>{
    const a=from(),b=to(),before=JSON.stringify({a,b});
    createExploreCameraTransition(a,b,1000);
    expect(JSON.stringify({a,b})).toBe(before);
  });
  it("allows the existing minimum and maximum camera zoom",()=>{
    const a={zoom:0.5,offsetX:5,offsetY:10};
    const b={zoom:3,offsetX:-45,offsetY:55};
    const p=createExploreCameraTransition(a,b,1000,480);
    expect(p.from.zoom).toBe(0.5);
    expect(p.to.zoom).toBe(3);
  });
  it("allows large but finite camera offsets without artificial position clamping",()=>{
    const p=createExploreCameraTransition(
      {zoom:1,offsetX:-100000,offsetY:200000},
      {zoom:2,offsetX:300000,offsetY:-400000},1000,480
    );
    expect(p.to.offsetY).toBe(-400000);
  });
  it("rejects malformed source camera objects",()=>{
    for(const camera of [null,undefined,[],{},false,"camera"]){
      expect(()=>createExploreCameraTransition(camera as never,to(),1000))
        .toThrow(RangeError);
    }
  });
  it("rejects malformed destination camera objects",()=>{
    for(const camera of [null,undefined,[],{},11]){
      expect(()=>createExploreCameraTransition(from(),camera as never,1000))
        .toThrow(RangeError);
    }
  });
  it("rejects source and destination zoom outside the real DOT viewport limits",()=>{
    for(const zoom of [0,-2,0.499,3.001,4,NaN,Infinity,-Infinity]){
      expect(()=>createExploreCameraTransition({...from(),zoom},to(),1000))
        .toThrow(RangeError);
      expect(()=>createExploreCameraTransition(from(),{...to(),zoom},1000))
        .toThrow(RangeError);
    }
  });
  it("rejects invalid or missing zoom field values",()=>{
    for(const camera of [{offsetX:0,offsetY:0},{zoom:"1",offsetX:0,offsetY:0}]){
      expect(()=>createExploreCameraTransition(camera as never,to(),1000))
        .toThrow(RangeError);
    }
  });
  it("rejects all nonfinite offsets at both ends",()=>{
    for(const v of [NaN,Infinity,-Infinity]){
      for(const key of ["offsetX","offsetY"] as const){
        expect(()=>createExploreCameraTransition({...from(),[key]:v},to(),1000))
          .toThrow(RangeError);
        expect(()=>createExploreCameraTransition(from(),{...to(),[key]:v},1000))
          .toThrow(RangeError);
      }
    }
  });
  it("rejects nonnumeric and omitted offset fields",()=>{
    for(const x of [
      {zoom:1,offsetY:0},
      {zoom:1,offsetX:"0",offsetY:0},
      {zoom:1,offsetX:0},
    ])expect(()=>createExploreCameraTransition(x as never,to(),1000))
      .toThrow(RangeError);
  });
  it("accepts zero as a valid performance clock starting timestamp",()=>{
    expect(createExploreCameraTransition(from(),to(),0).startedAtMs).toBe(0);
  });
  it("rejects nonfinite, negative and nonnumeric starting timestamps",()=>{
    for(const start of [NaN,Infinity,-Infinity,-1,-0.01,"1000",null]){
      expect(()=>createExploreCameraTransition(from(),to(),start as never))
        .toThrow(RangeError);
    }
  });
  it("rejects duration shorter than 120ms or longer than 1200ms",()=>{
    for(const duration of [0,1,119,1201,10000,-50]){
      expect(()=>createExploreCameraTransition(from(),to(),1000,duration))
        .toThrow(RangeError);
    }
  });
  it("accepts exactly 120ms and exactly 1200ms durations",()=>{
    for(const duration of [120,1200]){
      expect(createExploreCameraTransition(from(),to(),1000,duration).durationMs)
        .toBe(duration);
    }
  });
  it("rejects NaN/Infinity and text durations",()=>{
    for(const duration of [NaN,Infinity,-Infinity,"480",null]){
      expect(()=>createExploreCameraTransition(from(),to(),1000,duration as never))
        .toThrow(RangeError);
    }
  });
  it("starts at the exact original camera, not a teleported destination",()=>{
    expect(frame(1000)).toEqual({camera:from(),progress:0,complete:false});
  });
  it("timestamps earlier than start do not start playback or extrapolate",()=>{
    expect(frame(800)).toEqual({camera:from(),progress:0,complete:false});
  });
  it("linearly reports elapsed fraction in [0,1]",()=>{
    for(const [time,want] of [[1000,0],[1120,0.25],[1240,0.5],[1360,0.75],[1480,1]]){
      expect(frame(time).progress).toBeCloseTo(want,10);
    }
  });
  it("eases first quarter to exactly 1/16 of the camera difference",()=>{
    const out=frame(1120);
    expect(out.camera.zoom).toBeCloseTo(1.0625,10);
    expect(out.camera.offsetX).toBeCloseTo(-25,10);
    expect(out.camera.offsetY).toBeCloseTo(-17.25,10);
    expect(out.complete).toBe(false);
  });
  it("eases midpoint to exactly half of each camera component",()=>{
    const out=frame(1240);
    expect(out.camera).toEqual({zoom:1.5,offsetX:-200,offsetY:-138});
    expect(out.complete).toBe(false);
  });
  it("eases last quarter symmetrically without overshooting",()=>{
    const out=frame(1360);
    expect(out.camera.zoom).toBeCloseTo(1.9375,10);
    expect(out.camera.offsetX).toBeCloseTo(-375,10);
    expect(out.camera.offsetY).toBeCloseTo(-258.75,10);
  });
  it("ends at the exact destination camera and complete status",()=>{
    expect(frame(1480)).toEqual({camera:to(),progress:1,complete:true});
  });
  it("late timestamps snap to exact end and cannot extrapolate past it",()=>{
    expect(frame(100000)).toEqual({camera:to(),progress:1,complete:true});
  });
  it("keeps zoom within supported bounds at every sampled step",()=>{
    const p=createExploreCameraTransition(
      {zoom:0.5,offsetX:0,offsetY:0},
      {zoom:3,offsetX:600,offsetY:-120},1000,480
    );
    for(let t=900;t<1600;t+=13){
      const v=sampleExploreCameraTransition(p,t).camera.zoom;
      expect(v).toBeGreaterThanOrEqual(0.5);
      expect(v).toBeLessThanOrEqual(3);
    }
  });
  it("is deterministic under repeated and out-of-order sampling",()=>{
    const p=plan();
    const first=sampleExploreCameraTransition(p,1240);
    sampleExploreCameraTransition(p,1480);
    expect(sampleExploreCameraTransition(p,1240)).toEqual(first);
    expect(sampleExploreCameraTransition(p,1120).progress).toBe(0.25);
  });
  it("creates separate result and camera objects on every sample",()=>{
    const p=plan(),a=sampleExploreCameraTransition(p,1230);
    const b=sampleExploreCameraTransition(p,1230);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.camera).not.toBe(b.camera);
  });
  it("does not mutate the transition or its endpoints during sampling",()=>{
    const p=plan(),serialized=JSON.stringify(p);
    sampleExploreCameraTransition(p,1000);
    sampleExploreCameraTransition(p,1240);
    sampleExploreCameraTransition(p,1480);
    expect(JSON.stringify(p)).toBe(serialized);
  });
  it("works with a zero-distance viewpoint target without modifying the camera",()=>{
    const p=createExploreCameraTransition(from(),from(),1000,480);
    expect(sampleExploreCameraTransition(p,1100).camera).toEqual(from());
    expect(sampleExploreCameraTransition(p,1480)).toEqual({
      camera:from(),progress:1,complete:true
    });
  });
  it("throws on invalid sample timestamps without emitting a camera",()=>{
    const p=plan();
    for(const now of [NaN,Infinity,-Infinity,-3,null,"1200"]){
      expect(()=>sampleExploreCameraTransition(p,now as never)).toThrow(RangeError);
    }
  });
  it("rejects forged/invalid transition objects during sampling",()=>{
    const p=plan();
    const invalid:unknown[]=[
      null,{},[],{...p,durationMs:0},{...p,startedAtMs:-1},
      {...p,from:{...from(),zoom:100}},
      {...p,to:{...to(),offsetX:Infinity}},
    ];
    for(const raw of invalid){
      expect(()=>sampleExploreCameraTransition(raw as ExploreCameraTransition,1200))
        .toThrow(RangeError);
    }
  });
  it("outputs only detached camera, bounded progress and completion",()=>{
    const a=frame(1250);
    expect(allKeys(a)).toEqual(["camera","complete","progress"]);
    expect(allKeys(a.camera)).toEqual(["offsetX","offsetY","zoom"]);
    expect("scene" in a).toBe(false);
    expect("objectId" in a).toBe(false);
    expect("undoReceipt" in a).toBe(false);
  });
  it("never fetches data or invokes a provider to plan a transition",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      plan();
      frame(1250);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
