"use client";

import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {
  buildDotMeshG51Demo,sampleDotMeshG51Frame,
  DOT_MESH_G51_DURATION_MS,
  type DotMeshG51Compiled,
} from "@/lib/dotMeshG51Animation";
import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const TOPICS=[
  {id:"gearbox",label:"Gear transmission"},
  {id:"pulley",label:"Lift with a pulley"},
  {id:"pipe-network",label:"Flow through branches"},
] as const;
const STILLS=[250,3100,6400,8700] as const;
const TOPIC_TITLES:Record<DotMeshG5Topic,string>={
  gearbox:"How do gears transfer rotational motion?",
  pulley:"How does pulling a cable lift a weight?",
  "pipe-network":"How does a branched pipe direct flow?",
};

/** One OFFLINE animation-plan preview, not Gemini-generated behavior. */
export default function DotMeshG51Session({
  onClose,
}:{
  readonly onClose:()=>void;
}):JSX.Element{
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pausedRef=useRef(false);
  const [demo,setDemo]=useState<DotMeshG51Compiled>(
    ()=>buildDotMeshG51Demo("gearbox"),
  );
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [still,setStill]=useState(0);
  const [startMs,setStartMs]=useState(0);
  const [restart,setRestart]=useState(0);
  const [beatIndex,setBeatIndex]=useState(0);
  const [notice,setNotice]=useState(
    "Offline DOT animation plan · No Gemini request has been made.",
  );
  const mood=useMemo(()=>resolveDotSignatureMood("robotics electronics"),[]);
  const select=(topic:DotMeshG5Topic)=>{
    try{
      const next=buildDotMeshG51Demo(topic);
      setDemo(next);
      setBeatIndex(0);setStill(0);setStartMs(0);
      pausedRef.current=false;setPaused(false);
      setRestart(v=>v+1);
      setNotice("Verified "+next.checkedFrames+
        " sampled animation frames. No Gemini call.");
    }catch{
      setNotice("Animation geometry was rejected; the previous scene remains.");
    }
  };
  useEffect(()=>{
    const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
    const change=()=>setReduced(mq.matches);
    change();
    mq.addEventListener?.("change",change);
    return ()=>mq.removeEventListener?.("change",change);
  },[]);
  useEffect(()=>{
    const canvas=canvasRef.current,footer=footerRef.current;
    if(!canvas||!footer)return;
    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1,clock=startMs,last=0,raf=0;
    let lastBeat=-1;
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const paint=(elapsed:number)=>{
      if(width<160||height<320)return;
      const footerTop=footer.getBoundingClientRect().top-
        canvas.getBoundingClientRect().top;
      const layout=layoutDotMeshSafeStage(
        width,height,demo.envelope,footerTop,
      );
      const sampled=sampleDotMeshG51Frame(demo,elapsed);
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,sampled.scene,{
        mode:"mesh",elapsedMs:elapsed,pose:sampled.pose,
      });
      ctx.restore();
      const idx=demo.plan.beats.findIndex(b=>b.id===sampled.beat.id);
      if(idx!==lastBeat){
        lastBeat=idx;
        setBeatIndex(idx);
      }
    };
    resize();
    const observer=new ResizeObserver(()=>{
      resize();paint(reduced?STILLS[still]:clock);
    });
    observer.observe(canvas);
    observer.observe(footer);
    paint(reduced?STILLS[still]:clock);
    if(!reduced){
      const tick=(now:number)=>{
        if(!last)last=now;
        const dt=Math.max(0,Math.min(now-last,50));
        last=now;
        if(!pausedRef.current&&!document.hidden){
          clock=(clock+dt)%DOT_MESH_G51_DURATION_MS;
          paint(clock);
        }
        raf=window.requestAnimationFrame(tick);
      };
      raf=window.requestAnimationFrame(tick);
    }
    const visible=()=>{last=0;};
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange",visible);
    };
  },[demo,mood,reduced,still,startMs,restart]);
  const chooseBeat=(index:number)=>{
    const t=demo.plan.beats[index].startMs+80;
    setBeatIndex(index);setStill(index);setStartMs(t);
    pausedRef.current=true;setPaused(true);
    setRestart(x=>x+1);
  };
  const current=demo.plan.beats[beatIndex];
  return (
    <main data-dot-mesh-g51="offline-animation-plan"
      aria-label="DOT G5.1 offline mesh animation planner"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef} role="img"
        aria-label="Genuine mesh animation of synchronized gears, a connected moving pulley, or directional pipe flow"
        className="absolute inset-0 h-full w-full"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#02050c]/80 to-transparent"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">
            DOT MESH ENGINE G5.1
          </p>
          <p className="text-[10px] text-cyan-100/65">
            Timed explanations · Dynamic meshes · Offline
          </p>
        </div>
      </header>
      <section ref={footerRef}
        aria-label="DOT G5.1 mesh animation controls"
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[790px] sm:bottom-[3%]">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          {TOPIC_TITLES[demo.plan.topic]}
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/90 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <div role="group" aria-label="Select offline animation demonstration"
            className="flex flex-wrap justify-center gap-1.5">
            {TOPICS.map(item=>(
              <button type="button" key={item.id}
                aria-pressed={item.id===demo.plan.topic}
                onClick={()=>select(item.id)}
                className={"rounded-full border px-3 py-1.5 text-xs font-semibold "+
                  (item.id===demo.plan.topic
                    ?"border-cyan-200/50 bg-cyan-300/20 text-cyan-50"
                    :"border-white/20 text-cyan-100/70 hover:bg-white/10")}>
                {item.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Explanation stages"
            className="mt-2 flex flex-wrap justify-center gap-1.5">
            {demo.plan.beats.map((beat,i)=>(
              <button type="button" key={beat.id}
                onClick={()=>chooseBeat(i)}
                aria-pressed={i===beatIndex}
                className={"rounded-full border px-2.5 py-1 text-[11px] "+
                  (i===beatIndex
                    ?"border-amber-200/50 bg-amber-200/15 text-amber-100"
                    :"border-white/20 text-cyan-100/75 hover:bg-white/10")}>
                {i+1}. {beat.id}
              </button>
            ))}
          </div>
          <p aria-live="polite" role="status"
            className="mx-auto mt-2 min-h-10 max-w-[680px] text-sm text-slate-100">
            {current.caption}
          </p>
          <p className="text-[11px] text-cyan-100/70">{notice}</p>
          <div className="mt-2 flex items-center justify-center gap-2">
            {reduced?(
              <>
                <button type="button" disabled={still===0}
                  onClick={()=>setStill(v=>Math.max(0,v-1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Previous
                </button>
                <span className="text-xs text-cyan-200">Still {still+1}/4</span>
                <button type="button" disabled={still===3}
                  onClick={()=>setStill(v=>Math.min(3,v+1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Next
                </button>
              </>
            ):(
              <>
                <button type="button"
                  aria-label={paused?"Play mesh explanation":"Pause mesh explanation"}
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button" aria-label="Replay mesh explanation"
                  onClick={()=>{
                    pausedRef.current=false;
                    setPaused(false);
                    setStartMs(0);
                    setRestart(x=>x+1);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  ↻ Replay
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-[10px] text-cyan-100/50">
            {demo.geometry.scene.triangleCount} base triangles ·
            {" "}{demo.checkedFrames} validated samples ·
            Mesh Only · No Gemini calls
          </p>
        </div>
      </section>
    </main>
  );
}
