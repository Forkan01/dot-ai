"use client";

import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import {
  type DotHybridMeshScene,
} from "@/lib/dotHybridMeshScene";
import {
  renderDotHybridMeshScene, type DotHybridRenderMode,
} from "@/lib/dotHybridMeshRenderer";
import {
  DOT_MESH_BRAKE_DURATION_MS,
  dotMeshBrakePose, sampleDotMeshBrakeFrame,
} from "@/lib/dotMeshBrakeDemo";
import { layoutDotAnimatedStage } from "@/lib/dotAnimatedAnswerVisuals";
import {
  renderDotSignatureBackground, resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

export interface DotHybridMeshSessionProps {
  readonly scene: DotHybridMeshScene;
  readonly onClose: () => void;
}
const MODES: readonly DotHybridRenderMode[] = [
  "hybrid", "mesh", "particles",
];
const STILLS=[950,2750,3750,5700,7900,10400] as const;

/**
 * G1 demonstration: one fullscreen mesh+particle renderer, not a replacement
 * for the existing DOT Alive aquarium or C8D animation path.
 *
 * A future WebGPU renderer can consume the same compiled triangles and
 * surface points. No model API or bitmap asset is involved.
 */
export default function DotHybridMeshSession({
  scene, onClose,
}: DotHybridMeshSessionProps): JSX.Element {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const pausedRef=useRef(false);
  const [paused,setPaused]=useState(false);
  const [mode,setMode]=useState<DotHybridRenderMode>("hybrid");
  const modeRef=useRef<DotHybridRenderMode>("hybrid");
  const repaintRef=useRef<()=>void>(()=>undefined);
  const [replayKey,setReplayKey]=useState(0);
  const [reduced,setReduced]=useState(false);
  const [still,setStill]=useState(0);
  const [caption,setCaption]=useState(sampleDotMeshBrakeFrame(0).caption);
  const mood=useMemo(()=>resolveDotSignatureMood("electronics wheel brake"),[]);

  useEffect(()=>{
    modeRef.current=mode;
    // Comparing the two geometry layers must also redraw while paused.
    repaintRef.current();
  },[mode]);
  useEffect(()=>{
    const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(mq.matches);
    update();
    mq.addEventListener?.("change",update);
    return ()=>mq.removeEventListener?.("change",update);
  },[]);

  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas)return;
    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1;
    let raf=0,last=0,clock=0;
    let lastCaption="";
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<1||rect.height<1)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.max(1,Math.round(width*dpr));
      canvas.height=Math.max(1,Math.round(height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const paint=(t:number)=>{
      const frame=sampleDotMeshBrakeFrame(t);
      const layout=layoutDotAnimatedStage(width,height,scene.bounds);
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,scene,{
        mode:modeRef.current,elapsedMs:frame.elapsedMs,
        pose:dotMeshBrakePose,
      });
      ctx.restore();
      if(frame.caption!==lastCaption){
        lastCaption=frame.caption;setCaption(frame.caption);
      }
    };
    resize();
    repaintRef.current=()=>paint(reduced?STILLS[still]:clock);
    const observer=new ResizeObserver(()=>{
      resize();
      paint(reduced?STILLS[still]:clock);
    });
    observer.observe(canvas);
    if(reduced){
      paint(STILLS[still]);
    } else {
      const tick=(now:number)=>{
        if(!last)last=now;
        const dt=Math.max(0,Math.min(50,now-last));
        last=now;
        if(!document.hidden && !pausedRef.current){
          clock=(clock+dt)%DOT_MESH_BRAKE_DURATION_MS;
          paint(clock);
        }
        raf=window.requestAnimationFrame(tick);
      };
      raf=window.requestAnimationFrame(tick);
    }
    const visibility=()=>{last=0};
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      repaintRef.current=()=>undefined;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange",visibility);
    };
  },[mood,scene,reduced,still,replayKey]);

  return (
    <main aria-label="DOT hybrid mesh and particle engine demonstration"
      data-dot-hybrid-mesh="g1"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef}
        role="img"
        aria-label="Actual filled mesh wheel, cable, caliper and pads animated together with attached DOT particles"
        className="absolute inset-0 h-full w-full"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#02050c]/85 to-transparent"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#02050c]/90 to-transparent"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold backdrop-blur-md hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">DOT ENGINE G1</p>
          <p className="text-[10px] text-cyan-100/65">Real Mesh + DOT Particles · Offline</p>
        </div>
      </header>
      <section aria-label="DOT hybrid engine demonstration controls"
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[760px] sm:bottom-[4%]">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          How do bicycle rim brakes work?
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/85 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <p role="status" aria-live="polite"
            className="min-h-9 text-sm text-slate-100 sm:min-h-6 sm:text-base">
            {caption}
          </p>
          <div role="group" aria-label="DOT renderer layers"
            className="mt-2 inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/15 bg-black/25 p-1">
            {MODES.map(item=>(
              <button key={item} type="button"
                aria-pressed={mode===item}
                onClick={()=>setMode(item)}
                className={"rounded-full px-3 py-1 text-xs font-semibold transition " +
                  (mode===item?"bg-cyan-400/25 text-cyan-50":"text-cyan-100/65 hover:bg-white/10")}>
                {item==="hybrid"?"Mesh + DOT":item==="mesh"?"Mesh only":"DOT only"}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            {reduced ? (
              <>
                <button type="button" disabled={still===0}
                  onClick={()=>setStill(v=>Math.max(0,v-1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Previous
                </button>
                <span className="text-xs text-cyan-200">
                  Still {still+1}/{STILLS.length}
                </span>
                <button type="button" disabled={still===STILLS.length-1}
                  onClick={()=>setStill(v=>Math.min(STILLS.length-1,v+1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Next
                </button>
              </>
            ) : (
              <>
                <button type="button"
                  aria-label={paused?"Play DOT mesh animation":"Pause DOT mesh animation"}
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button" aria-label="Replay DOT mesh animation"
                  onClick={()=>{
                    pausedRef.current=false;setPaused(false);
                    setReplayKey(v=>v+1);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  ↻ Replay
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-[10px] text-cyan-100/50">
            Same geometry · three renderer views · no Gemini calls
          </p>
        </div>
      </section>
    </main>
  );
}
