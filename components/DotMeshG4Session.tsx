"use client";
import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {
  buildDotMeshG4Demo,dotMeshG4Caption,DOT_MESH_G4_DURATION_MS,
  DOT_MESH_G4_SAMPLES,type DotMeshG4Demo,type DotMeshG4SampleId,
  type DotMeshG4InputTeeth,
} from "@/lib/dotMeshG4Examples";
import {dotMeshRecipePoseProvider} from "@/lib/dotMeshG4Recipes";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";
import {renderDotSignatureBackground,resolveDotSignatureMood} from "@/lib/dotSignatureBackground";
export interface DotMeshG4SessionProps{
  readonly initialDemo:DotMeshG4Demo;readonly onClose:()=>void;
}
/** One mesh-only renderer for THREE distinct parametric constructions. */
export default function DotMeshG4Session({initialDemo,onClose}:DotMeshG4SessionProps):JSX.Element{
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pausedRef=useRef(false);
  const [demo,setDemo]=useState<DotMeshG4Demo>(initialDemo);
  const [inputTeeth,setInputTeeth]=useState<DotMeshG4InputTeeth>(16);
  const [notice,setNotice]=useState("Geometry and dimensional constraints verified.");
  const [paused,setPaused]=useState(false);
  const [replayKey,setReplayKey]=useState(0);
  const [reduced,setReduced]=useState(false);
  const [still,setStill]=useState(0);
  const mood=useMemo(()=>resolveDotSignatureMood("robotics electronics circuits"),[]);
  const selected=demo.recipe.id as DotMeshG4SampleId;
  const titles:Record<DotMeshG4SampleId,string>={
    gearbox:"How do connected gears transmit rotation?",
    pulley:"How is a pulley and cable assembled?",
    "pipe-network":"How is a branching pipe network constructed?",
  };
  const select=(id:DotMeshG4SampleId)=>{
    try{
      const next=buildDotMeshG4Demo(id,inputTeeth);
      setDemo(next);
      setNotice("Built from dimensions; "+next.constraintCount+" constraints verified.");
      pausedRef.current=false;setPaused(false);setStill(0);
      setReplayKey(k=>k+1);
    }catch{
      setNotice("Mesh validation rejected that recipe; the previous scene was preserved.");
    }
  };
  const setGearTeeth=(teeth:DotMeshG4InputTeeth)=>{
    try{
      const next=buildDotMeshG4Demo("gearbox",teeth);
      setInputTeeth(teeth);
      setDemo(next);
      setNotice(teeth+" input teeth · pitch spacing and tooth-count speed ratios recalculated.");
      pausedRef.current=false;setPaused(false);setStill(0);
      setReplayKey(k=>k+1);
    }catch{
      setNotice("Gear dimensions did not pass mesh constraints; previous geometry retained.");
    }
  };
  useEffect(()=>{
    const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(mq.matches);
    update();
    mq.addEventListener?.("change",update);
    return ()=>mq.removeEventListener?.("change",update);
  },[]);
  useEffect(()=>{
    const canvas=canvasRef.current,footer=footerRef.current;
    if(!canvas||!footer)return;
    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1,clock=0,last=0,raf=0;
    const pose=dotMeshRecipePoseProvider(demo.recipe,DOT_MESH_G4_DURATION_MS);
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const paint=(ms:number)=>{
      if(width<160||height<320)return;
      const footerTop=footer.getBoundingClientRect().top-canvas.getBoundingClientRect().top;
      const layout=layoutDotMeshSafeStage(width,height,demo.envelope,footerTop);
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,demo.scene,{mode:"mesh",elapsedMs:ms,pose});
      ctx.restore();
    };
    resize();
    const observer=new ResizeObserver(()=>{
      resize();paint(reduced?still*1800:clock);
    });
    observer.observe(canvas);observer.observe(footer);
    paint(reduced?still*1800:0);
    if(!reduced){
      const tick=(now:number)=>{
        if(!last)last=now;
        const dt=Math.max(0,Math.min(50,now-last));
        last=now;
        if(!pausedRef.current&&!document.hidden){
          clock=(clock+dt)%DOT_MESH_G4_DURATION_MS;
          paint(clock);
        }
        raf=window.requestAnimationFrame(tick);
      };
      raf=window.requestAnimationFrame(tick);
    }
    const visible=()=>{last=0;};
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange",visible);
    };
  },[demo,mood,reduced,still,replayKey]);
  return (
    <main aria-label="DOT G4 parametric mesh construction preview"
      data-dot-mesh-g4="recipes"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef} role="img"
        aria-label="Parametric indexed triangle mesh assemblies built with dimensional constraints"
        className="absolute inset-0 h-full w-full"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#02050c]/80 to-transparent"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold backdrop-blur-md hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">DOT MESH ENGINE G4</p>
          <p className="text-[10px] text-cyan-100/65">Parametric geometry · Constraints · Offline</p>
        </div>
      </header>
      <section ref={footerRef}
        aria-label="G4 geometry inspection and playback"
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[760px] sm:bottom-[4%]">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          {titles[selected]}
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/85 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <p className="text-sm text-slate-100 sm:text-base">{dotMeshG4Caption(selected)}</p>
          <div role="group" aria-label="Choose parametric mesh construction"
            className="mt-3 flex flex-wrap justify-center gap-1.5">
            {DOT_MESH_G4_SAMPLES.map(sample=>(
              <button key={sample.id} type="button"
                aria-pressed={sample.id===selected}
                onClick={()=>select(sample.id)}
                className={"rounded-full border px-3 py-1.5 text-xs font-semibold transition "+
                  (sample.id===selected
                    ?"border-cyan-200/50 bg-cyan-300/20 text-cyan-50"
                    :"border-white/20 text-cyan-100/70 hover:bg-white/10")}>
                {sample.label}
              </button>
            ))}
          </div>
          {selected==="gearbox"&&(
            <div role="group" aria-label="Input gear tooth count"
              className="mt-2 flex items-center justify-center gap-2">
              <span className="text-[11px] text-cyan-100/75">Input teeth</span>
              {([16,18,20] as const).map(teeth=>(
                <button key={teeth} type="button"
                  aria-pressed={inputTeeth===teeth}
                  onClick={()=>setGearTeeth(teeth)}
                  className={"rounded-full border px-2.5 py-1 text-xs "+
                    (inputTeeth===teeth
                      ?"border-amber-300/60 bg-amber-300/20 text-amber-100"
                      :"border-white/20 text-cyan-100/70 hover:bg-white/10")}>
                  {teeth}
                </button>
              ))}
            </div>
          )}
          <p role="status" aria-live="polite" className="mt-2 text-[10px] text-amber-100/85">
            {notice}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            {demo.recipe.rotations.length===0?(
              <span className="text-xs text-cyan-100/60">
                Static mesh construction · no motion simulation
              </span>
            ):reduced?(
              <>
                <button type="button" disabled={still===0}
                  onClick={()=>setStill(v=>Math.max(0,v-1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Previous
                </button>
                <span className="text-xs text-cyan-100">Still {still+1}/6</span>
                <button type="button" disabled={still===5}
                  onClick={()=>setStill(v=>Math.min(5,v+1))}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                  Next
                </button>
              </>
            ):(
              <>
                <button type="button"
                  aria-label={paused?"Play mesh rotation":"Pause mesh rotation"}
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold hover:bg-white/10">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button" aria-label="Replay parametric mesh"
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
            {demo.scene.triangleCount} triangles · {demo.scene.parts.length} mesh parts · {demo.constraintCount} constraints · Mesh only · No API
          </p>
        </div>
      </section>
    </main>
  );
}
