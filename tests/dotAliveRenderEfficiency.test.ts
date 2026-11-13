import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createDotAliveSignatureWhale, dotAliveWhaleMotionFrame,
  dotAliveWhalePose, dotAliveWhalePoseFromFrame,
  type DotAliveWhalePlan, type DotAliveWhalePoint,
} from "../lib/dotAliveSignatureWhale";
import {
  createDotAliveJellyfish, dotAliveJellyMotionFrame,
  dotAliveJellyPose, dotAliveJellyPoseFromFrame,
  type DotAliveJellyPlan, type DotAliveJellyPoint,
} from "../lib/dotAliveJellyfish";
import { DOT_ALIVE_TIMELINE } from "../lib/dotAliveScene";

const schoolMs = DOT_ALIVE_TIMELINE.schoolMs;
const code = (path: string) => readFileSync(resolve(process.cwd(),path),"utf8");
const clamp = (n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const smooth = (n:number) => {
  const t=clamp(n,0,1);
  return t*t*(3-2*t);
};

/** Reference formula captured from C5A, before C5C shared-frame extraction. */
function originalWhale(
  p: DotAliveWhalePoint, plan: DotAliveWhalePlan, t:number, energy:number,
) {
  if(t>=schoolMs)return{x:p.x,y:p.y,opacity:0};
  const fraction=t/schoolMs;
  const opacity=smooth(t/900)*smooth((schoolMs-t)/1000);
  const envelope=Math.sin(Math.PI*fraction)**2*energy;
  const rear=clamp((plan.centerX-p.x)/plan.length+0.1,0,1);
  const fluke=p.part==="fluke"?1.4:1;
  const tailWave=Math.pow(rear,1.4)*fluke*
    Math.sin(t/730+rear*2.5)*Math.min(11,plan.length*.024)*envelope;
  const flipper=p.part==="pectoral"
    ? Math.sin(t/580)*Math.min(2.8,plan.length*.009)*envelope:0;
  const cruiseX=Math.sin(Math.PI*fraction)**2*
    Math.min(22,plan.length*.048)*energy;
  const cruiseY=Math.sin(2*Math.PI*fraction)*
    Math.min(3.8,plan.length*.008)*envelope;
  return{x:p.x+cruiseX,y:p.y+tailWave+flipper+cruiseY,opacity};
}

/** Reference formula captured from C5B, before C5C shared-frame extraction. */
function originalJelly(
  p: DotAliveJellyPoint, plan: DotAliveJellyPlan, t:number, energy:number,
) {
  if(t===0||t>=schoolMs)return{x:p.x,y:p.y,opacity:0};
  const progress=t/schoolMs;
  const opacity=smooth(t/850)*smooth((schoolMs-t)/1100);
  if(energy===0)return{x:p.x,y:p.y,opacity};
  const envelope=Math.sin(Math.PI*progress)**2*energy;
  const clock=t/1000;
  const pulse=Math.sin(clock*2.05+plan.id*1.37);
  const localX=p.x-plan.centerX;
  const localY=p.y-plan.centerY;
  const isBell=p.part==="bell"||p.part==="outline"||
    p.part==="rim"||p.part==="glint";
  const depth=clamp(localY/(plan.size*.94),0,1);
  const expansion=isBell?1-.058*pulse*envelope:1;
  const sway=isBell?0:Math.sin(clock*1.18+depth*5.9+
    p.strand*.76+plan.id)*Math.min(7.5,plan.size*.063)*depth*envelope;
  const rise=-(Math.sin(Math.PI*progress)**2)*
    Math.min(7.5,plan.size*.061)*energy;
  return{
    x:plan.centerX+localX*expansion+sway+
      Math.sin(Math.PI*progress)**2*(plan.id===0?5:-4)*energy,
    y:p.y+rise+(isBell?localY*.028*pulse*envelope:0),
    opacity,
  };
}
const near=(actual:number,expected:number)=>{
  expect(actual).toBeCloseTo(expected,11);
};

describe("DOT Alive C5C — motion and geometry equivalence with C5A/C5B",()=>{
  it("preserves the approved whale position and opacity to numerical precision",()=>{
    for(const [w,h] of [[320,568],[390,844],[1440,900],[1920,1080]]){
      const plan=createDotAliveSignatureWhale(w,h);
      for(const t of [0,125,600,1450,2800,4700,schoolMs-5,schoolMs]){
        for(const energy of [0,0.4,1]){
          const frame=dotAliveWhaleMotionFrame(plan,t,schoolMs,energy);
          for(const index of [0,27,83,Math.floor(plan.points.length/2),plan.points.length-1]){
            const p=plan.points[index];
            const original=originalWhale(p,plan,t,energy);
            const cached=dotAliveWhalePoseFromFrame(p,plan,frame);
            const wrapper=dotAliveWhalePose(p,plan,t,schoolMs,energy);
            for(const sample of [cached,wrapper]){
              near(sample.x,original.x);
              near(sample.y,original.y);
              near(sample.opacity,original.opacity);
            }
          }
        }
      }
    }
  });

  it("preserves the approved jellyfish bell/tentacle poses on mobile and desktop",()=>{
    for(const [w,h] of [[320,568],[390,844],[1440,900],[1920,1080]]){
      for(const plan of createDotAliveJellyfish(w,h)){
        for(const t of [0,50,525,1650,2800,3900,schoolMs-5,schoolMs]){
          for(const energy of [0,0.5,1]){
            const frame=dotAliveJellyMotionFrame(plan,t,schoolMs,energy);
            for(const index of [0,13,48,Math.floor(plan.points.length/2),plan.points.length-1]){
              const p=plan.points[index];
              const reference=originalJelly(p,plan,t,energy);
              const cached=dotAliveJellyPoseFromFrame(p,plan,frame);
              const wrapper=dotAliveJellyPose(p,plan,t,schoolMs,energy);
              for(const pose of [cached,wrapper]){
                near(pose.x,reference.x);
                near(pose.y,reference.y);
                near(pose.opacity,reference.opacity);
              }
            }
          }
        }
      }
    }
  });

  it("retains the same absolute clock when rebuilding animal plans for resize",()=>{
    const t=2700;
    const a=createDotAliveSignatureWhale(1440,900);
    const b=createDotAliveSignatureWhale(390,844);
    near(dotAliveWhaleMotionFrame(a,t,schoolMs).opacity,
      dotAliveWhaleMotionFrame(b,t,schoolMs).opacity);
    const jA=createDotAliveJellyfish(1440,900)[0];
    const jB=createDotAliveJellyfish(390,844)[0];
    near(dotAliveJellyMotionFrame(jA,t,schoolMs).opacity,
      dotAliveJellyMotionFrame(jB,t,schoolMs).opacity);
  });

  it("keeps the whale and jellyfish entirely faded during text phases",()=>{
    const whale=createDotAliveSignatureWhale(1440,900);
    const jelly=createDotAliveJellyfish(1440,900)[0];
    for(const t of [schoolMs,schoolMs+1000,schoolMs+4500]){
      const w=dotAliveWhaleMotionFrame(whale,t,schoolMs);
      const j=dotAliveJellyMotionFrame(jelly,t,schoolMs);
      expect(w.active).toBe(false);
      expect(w.opacity).toBe(0);
      expect(j.active).toBe(false);
      expect(j.opacity).toBe(0);
    }
  });

  it("retains quiet-mode exact positions without deleting the animals",()=>{
    const w=createDotAliveSignatureWhale(1440,900);
    const j=createDotAliveJellyfish(1440,900)[0];
    const wf=dotAliveWhaleMotionFrame(w,2500,schoolMs,0);
    const jf=dotAliveJellyMotionFrame(j,2500,schoolMs,0);
    const wp=dotAliveWhalePoseFromFrame(w.points[5],w,wf);
    const jp=dotAliveJellyPoseFromFrame(j.points[5],j,jf);
    expect(wp.x).toBe(w.points[5].x);
    expect(wp.y).toBe(w.points[5].y);
    expect(jp.x).toBe(j.points[5].x);
    expect(jp.y).toBe(j.points[5].y);
    expect(wp.opacity).toBeGreaterThan(0.9);
    expect(jp.opacity).toBeGreaterThan(0.9);
  });

  it("calculates animal frame factors once outside each particle loop",()=>{
    const whale=code("lib/dotAliveSignatureWhaleCanvas.ts");
    const jelly=code("lib/dotAliveJellyfishCanvas.ts");
    expect(whale).toContain("const motionFrame = dotAliveWhaleMotionFrame(");
    expect(jelly).toContain("const motionFrame = dotAliveJellyMotionFrame(");
    expect(whale).toContain("dotAliveWhalePoseFromFrame(point, plan, motionFrame)");
    expect(jelly).toContain("dotAliveJellyPoseFromFrame(point, plan, motionFrame)");
    expect(whale).not.toContain("dotAliveWhalePose(\n");
    expect(jelly).not.toContain("dotAliveJellyPose(\n");
  });

  it("caches semantic fish lighting only at layout/reflow, not in draw loops",()=>{
    const canvas=code("components/DotAliveCanvas.tsx");
    const drawStart=canvas.indexOf("function drawParticleSchool(");
    const drawEnd=canvas.indexOf("export default function DotAliveCanvas",drawStart);
    const rebuildStart=canvas.indexOf("const rebuild = (force = false)");
    const frameStart=canvas.indexOf("const frame = (timestamp: number)");
    const cache=canvas.indexOf("fishLighting = school.map(");
    expect(drawStart).toBeGreaterThan(0);
    expect(drawEnd).toBeGreaterThan(drawStart);
    expect(cache).toBeGreaterThan(rebuildStart);
    expect(cache).toBeLessThan(frameStart);
    expect(canvas.slice(drawStart,drawEnd)).not.toContain("dotAliveFishLightStyle(");
    expect(canvas.slice(drawStart,drawEnd)).toContain("const style = fishLighting[i]");
  });

  it("reuses brand colors without allocating fresh literals inside each DOT loop",()=>{
    const canvas=code("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("const TITLE_DOT_COLORS = ");
    expect(canvas).toContain("const TAGLINE_DOT_COLORS = ");
    expect(canvas).toContain("TAGLINE_DOT_COLORS[i % 4]");
    expect(canvas).toContain("TITLE_DOT_COLORS[i % 4]");
    expect(canvas).toContain("blendDotAliveHex(style.fill, brandColor, brandWeight)");
  });

  it("preserves visual complexity and single-RAF architecture during optimization",()=>{
    const canvas=code("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).toContain("renderDotAliveSignatureWhale(");
    expect(canvas).toContain("renderDotAliveJellyfish(");
    expect(canvas).toContain("onReady?.(logo !== null)");
    for(const path of [
      "lib/dotAliveSignatureWhaleCanvas.ts",
      "lib/dotAliveJellyfishCanvas.ts",
    ]){
      const painter=code(path);
      expect(painter).not.toContain("requestAnimationFrame(");
      expect(painter).not.toContain("fetch(");
    }
  });

  it("rejects invalid shared-frame clock and motion energy",()=>{
    const w=createDotAliveSignatureWhale(1440,900);
    const j=createDotAliveJellyfish(390,844)[0];
    for(const bad of [-1,NaN,Infinity]){
      expect(()=>dotAliveWhaleMotionFrame(w,bad,schoolMs)).toThrow();
      expect(()=>dotAliveJellyMotionFrame(j,bad,schoolMs)).toThrow();
    }
    expect(()=>dotAliveWhaleMotionFrame(w,500,schoolMs,1.2)).toThrow();
    expect(()=>dotAliveJellyMotionFrame(j,500,schoolMs,1.2)).toThrow();
    expect(()=>dotAliveWhaleMotionFrame(w,500,0)).toThrow();
    expect(()=>dotAliveJellyMotionFrame(j,500,0)).toThrow();
  });
});
