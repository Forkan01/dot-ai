"use client";

import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import type { DotMeshG2RobotDemo } from "@/lib/dotMeshG2RobotDemo";
import {
  DOT_MESH_G2_DURATION_MS,
  dotMeshG2RobotMotion,dotMeshG2RobotCaption,
} from "@/lib/dotMeshG2RobotDemo";
import { sampleDotAssemblyPoses } from "@/lib/dotMeshAssembly";
import { layoutDotMeshSafeStage } from "@/lib/dotMeshSafeLayout";
import { renderDotHybridMeshScene } from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const STILLS=[500,2200,3950,5650,6950,9250] as const;
export interface DotMeshG2SessionProps {
  readonly demo:DotMeshG2RobotDemo;
  readonly onClose:()=>void;
}
/**
 * G2 visual reference: mesh-only by design. No particle rendering,
 * API generation, hidden animations, image assets or model requests.
 * Footer position is measured to guarantee safe scene framing.
 */
export default function DotMeshG2Session({
  demo,onClose,
}:DotMeshG2SessionProps):JSX.Element {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pausedRef=useRef(false);
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [still,setStill]=useState(0);
  const [replayKey,setReplayKey]=useState(0);
  const [caption,setCaption]=useState(dotMeshG2RobotCaption(0));
  const mood=useMemo(()=>resolveDotSignatureMood("robotics electronics"),[]);
  useEffect(()=>{
    const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(mq.matches);
    update();
    mq.addEventListener?.("change",update);
    return ()=>mq.removeEventListener?.("change",update);
  },[]);
  useEffect(()=>{
    const canvas=canvasRef.current;
    const footer=footerRef.current;
    if(!canvas||!footer)return;
    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1,clock=0,last=0,raf=0;
    let lastCaption="";
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    };
    const paint=(time:number)=>{
      if(width<160||height<320)return;
      const canvasTop=canvas.getBoundingClientRect().top;
      const footerTop=footer.getBoundingClientRect().top-canvasTop;
      const layout=layoutDotMeshSafeStage(
        width,height,demo.envelope,footerTop,
      );
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,demo.assembly.scene,{
        mode:"mesh",
        elapsedMs:time,
        pose:sampleDotAssemblyPoses(
          demo.assembly,dotMeshG2RobotMotion,time,
        ),
      });
      ctx.restore();
      const message=dotMeshG2RobotCaption(time);
      if(message!==lastCaption){
        lastCaption=message;setCaption(message);
      }
    };
    resize();
    const observer=new ResizeObserver(()=>{
      resize();
      paint(reduced?STILLS[still]:clock);
    });
    observer.observe(canvas);
    observer.observe(footer);
    paint(reduced?STILLS[still]:0);
    if(!reduced){
      const tick=(now:number)=>{
        if(!last)last=now;
        const elapsed=Math.max(0,Math.min(50,now-last));
        last=now;
        if(!pausedRef.current&&!document.hidden){
          clock=(clock+elapsed)%DOT_MESH_G2_DURATION_MS;
          paint(clock);
        }
        raf=window.requestAnimationFrame(tick);
      };
      raf=window.requestAnimationFrame(tick);
    }
    const visibility=()=>{last=0;};
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange",visibility);
    };
  },[demo,mood,reduced,still,replayKey]);
  return (
    <main aria-label="DOT G2 hierarchical mesh assembly preview"
      data-dot-mesh-g2="assembly"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef}
        role="img"
        aria-label="Solid mesh robot arm with shoulder, elbow, wrist, gripper, curved hoses and connected moving joints"
        className="absolute inset-0 h-full w-full"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#02050c]/85 to-transparent"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold backdrop-blur-md hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">
            DOT MESH ENGINE G2
          </p>
          <p className="text-[10px] text-cyan-100/65">
            Hierarchical meshes · Curved surfaces · Offline
          </p>
        </div>
      </header>
      <section ref={footerRef}
        aria-label="DOT G2 mesh assembly playback"
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[760px] sm:bottom-[4%]">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          How does an articulated robot arm move?
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/85 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <p role="status" aria-live="polite"
            className="min-h-9 text-sm text-slate-100 sm:min-h-6 sm:text-base">
            {caption}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            {reduced?(
              <>
                <button type="button" disabled={still===0}
                  onClick={()=>setStill(v=>Math.max(0,v-1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Previous
                </button>
                <span className="text-xs text-cyan-100">
                  Still {still+1}/{STILLS.length}
                </span>
                <button type="button"
                  disabled={still===STILLS.length-1}
                  onClick={()=>setStill(v=>Math.min(STILLS.length-1,v+1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Next
                </button>
              </>
            ):(
              <>
                <button type="button"
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button"
                  onClick={()=>{
                    pausedRef.current=false;setPaused(false);
                    setReplayKey(k=>k+1);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  ↻ Replay
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-[10px] text-cyan-100/50">
            Real indexed meshes · Parent–child joints · Mesh only · No API calls
          </p>
        </div>
      </section>
    </main>
  );
}
