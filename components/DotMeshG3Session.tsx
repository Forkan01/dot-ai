"use client";

import { useEffect,useMemo,useRef,useState,type JSX } from "react";
import type { DotMeshG3Demo, DotMeshG3TargetId } from "@/lib/dotMeshG3TargetDemo";
import {
  DOT_MESH_G3_TARGETS,
  dotMeshG3Caption,planDotMeshG3DemoTarget,
} from "@/lib/dotMeshG3TargetDemo";
import {
  DOT_MESH_G3_DURATION_MS,
  type DotMeshTargetReady,
} from "@/lib/dotMeshTargetPlanner";
import { sampleDotAssemblyPoses } from "@/lib/dotMeshAssembly";
import { layoutDotMeshSafeStage } from "@/lib/dotMeshSafeLayout";
import { renderDotHybridMeshScene } from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const STILLS=[650,2600,4800,6500,8500,10200] as const;

export interface DotMeshG3SessionProps {
  readonly demo:DotMeshG3Demo;
  readonly onClose:()=>void;
}
/**
 * G3: one mesh-only answer, with safe, target-selectable 2D IK.
 * Every target selection is solved, motion-bounded and collision-checked
 * *before* entering the render loop. Unsafe targets never move the arm.
 */
export default function DotMeshG3Session({
  demo,onClose,
}:DotMeshG3SessionProps):JSX.Element {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pausedRef=useRef(false);
  const [paused,setPaused]=useState(false);
  const [plan,setPlan]=useState<DotMeshTargetReady>(demo.initial);
  const [selection,setSelection]=useState<DotMeshG3TargetId>("workpiece");
  const [notice,setNotice]=useState("Target accepted · IK and mesh collision checks passed.");
  const [caption,setCaption]=useState(dotMeshG3Caption(0));
  const [reduced,setReduced]=useState(false);
  const [still,setStill]=useState(0);
  const [replayKey,setReplayKey]=useState(0);
  const mood=useMemo(()=>resolveDotSignatureMood("robotics electronics"),[]);

  const chooseTarget=(id:DotMeshG3TargetId)=>{
    const result=planDotMeshG3DemoTarget(demo.assembly,id);
    if(result.status!=="ready"){
      const message=result.status==="unreachable"
        ?"This point is outside the arm's reach."
        :result.status==="joint-limited"
        ?"The arm cannot reach this point within its joint limits."
        :result.status==="blocked"&&result.reason==="collision"
        ?"The proposed movement intersects a forbidden mesh object."
        :"This movement would leave the mesh stage.";
      setNotice(message+" The current safe animation was preserved.");
      return;
    }
    pausedRef.current=false;
    setPaused(false);
    setPlan(result);
    setSelection(id);
    setStill(0);
    setNotice("Target accepted · IK error "+result.solution.error.toFixed(4)+
      " · checked "+result.checkedFrames+" motion frames.");
    setReplayKey(k=>k+1);
  };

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
    let width=1,height=1,clock=0,last=0,raf=0,lastCaption="";
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const paint=(time:number)=>{
      if(width<160||height<320)return;
      const footerTop=footer.getBoundingClientRect().top-
        canvas.getBoundingClientRect().top;
      const layout=layoutDotMeshSafeStage(
        width,height,plan.envelope,footerTop,
      );
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,demo.assembly.scene,{
        mode:"mesh",elapsedMs:time,
        pose:sampleDotAssemblyPoses(demo.assembly,plan.motion,time),
      });
      // Educational target reticle, not part of the constructed mesh.
      ctx.save();
      ctx.strokeStyle="#ffd783";
      ctx.globalAlpha=.9;
      ctx.lineWidth=1.3;
      ctx.beginPath();
      ctx.arc(plan.target.x,plan.target.y,7,0,Math.PI*2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(plan.target.x-11,plan.target.y);
      ctx.lineTo(plan.target.x-5,plan.target.y);
      ctx.moveTo(plan.target.x+5,plan.target.y);
      ctx.lineTo(plan.target.x+11,plan.target.y);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      const message=dotMeshG3Caption(time);
      if(lastCaption!==message){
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
        const dt=Math.max(0,Math.min(50,now-last));
        last=now;
        if(!document.hidden&&!pausedRef.current){
          clock=(clock+dt)%DOT_MESH_G3_DURATION_MS;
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
  },[demo,plan,mood,reduced,still,replayKey]);

  return (
    <main aria-label="DOT G3 target-driven mesh mechanics demonstration"
      data-dot-mesh-g3="target-ik"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef} role="img"
        aria-label="Mesh-only robotic arm following an inverse-kinematics target with connected joints and a collision guard"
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
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">DOT MESH ENGINE G3</p>
          <p className="text-[10px] text-cyan-100/65">Target IK · Collision checks · Offline</p>
        </div>
      </header>
      <section ref={footerRef}
        aria-label="G3 target-controlled mesh playback"
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[760px] sm:bottom-[4%]">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          How does a robot arm reach a target?
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/85 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <p role="status" aria-live="polite"
            className="min-h-7 text-sm text-slate-100 sm:text-base">{caption}</p>
          <div role="group" aria-label="Choose a robot arm target"
            className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {DOT_MESH_G3_TARGETS.map(target=>(
              <button key={target.id} type="button"
                aria-pressed={selection===target.id}
                onClick={()=>chooseTarget(target.id)}
                className={"rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition sm:text-xs "+
                  (selection===target.id
                    ?"border-amber-300/50 bg-amber-300/20 text-amber-100"
                    :"border-white/20 text-cyan-100/70 hover:bg-white/10")}>
                {target.label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mx-auto mt-2 max-w-[570px] text-[10px] text-amber-100/85">
            {notice}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            {reduced?(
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
            ):(
              <>
                <button type="button"
                  aria-label={paused?"Play target movement":"Pause target movement"}
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button" aria-label="Replay target movement"
                  onClick={()=>{
                    pausedRef.current=false;
                    setPaused(false);
                    setReplayKey(v=>v+1);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  ↻ Replay
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-[10px] text-cyan-100/50">
            Mesh Only · 2D IK · Sampled collision checks · No API calls
          </p>
        </div>
      </section>
    </main>
  );
}
