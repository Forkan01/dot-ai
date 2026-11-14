"use client";

import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {DOT_MESH_G5_TASKS,type DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import {dotMeshG5Readiness,requestDotMeshG5} from "@/lib/dotMeshG5Client";
import {buildDotMeshG4Demo,type DotMeshG4Demo} from "@/lib/dotMeshG4Examples";
import {
  compileDotMeshRecipe,dotMeshRecipeBounds,
  dotMeshRecipePoseProvider,
} from "@/lib/dotMeshG4Recipes";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const DURATION=10_000;
const TOPICS=[
  {id:"gearbox",label:"Gear train"},
  {id:"pulley",label:"Pulley"},
  {id:"pipe-network",label:"Branching pipes"},
] as const;
export default function DotMeshG5Session({onClose}:{
  readonly onClose:()=>void;
}):JSX.Element{
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pendingRef=useRef(false);
  const [topic,setTopic]=useState<DotMeshG5Topic>("gearbox");
  const [demo,setDemo]=useState<DotMeshG4Demo>(()=>buildDotMeshG4Demo("gearbox"));
  const [generated,setGenerated]=useState(false);
  const [enabled,setEnabled]=useState(false);
  const [configuredModel,setConfiguredModel]=useState<string|null>(null);
  const [acknowledged,setAcknowledged]=useState(false);
  const [pending,setPending]=useState(false);
  const [notice,setNotice]=useState(
    "Offline reference loaded. No Gemini request has been made.",
  );
  const [paused,setPaused]=useState(false);
  const pausedRef=useRef(false);
  const [replayKey,setReplayKey]=useState(0);
  const mood=useMemo(()=>resolveDotSignatureMood("robotics electronics"),[]);
  useEffect(()=>{
    let mounted=true;
    void dotMeshG5Readiness().then(status=>{
      if(mounted){
        setEnabled(status.enabled);
        setConfiguredModel(status.configuredModel);
      }
    });
    return ()=>{mounted=false;};
  },[]);

  const select=(next:DotMeshG5Topic)=>{
    if(pendingRef.current)return;
    // Always return to a known-good OFFLINE scene when choosing a new topic.
    const offline=buildDotMeshG4Demo(next);
    setTopic(next);
    setDemo(offline);
    setGenerated(false);
    setAcknowledged(false);
    setNotice("Offline "+next+" reference loaded. No provider call.");
    pausedRef.current=false;setPaused(false);setReplayKey(x=>x+1);
  };
  const generate=async()=>{
    if(pendingRef.current||!enabled||!acknowledged)return;
    pendingRef.current=true;setPending(true);
    setAcknowledged(false);
    setNotice("Requesting ONE Gemini proposal; validation follows before display.");
    try{
      const recipe=await requestDotMeshG5(topic);
      const compiled=compileDotMeshRecipe(recipe);
      const envelope=dotMeshRecipeBounds(
        compiled.scene,dotMeshRecipePoseProvider(recipe,DURATION),DURATION,
      );
      setDemo({...compiled,recipe,envelope});
      setGenerated(true);
      setNotice("Gemini generated a geometry recipe only. DOT validated the mesh, but Gemini did not create an explanatory animation. See the separate G5.1 offline animation sample.");
      pausedRef.current=false;setPaused(false);setReplayKey(x=>x+1);
    }catch(e){
      setNotice(e instanceof Error?e.message:
        "Mesh proposal failed; previous offline or validated scene preserved.");
    }finally{pendingRef.current=false;setPending(false);}
  };

  useEffect(()=>{
    const canvas=canvasRef.current,footer=footerRef.current;
    if(!canvas||!footer)return;
    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1,clock=0,last=0,raf=0;
    const pose=dotMeshRecipePoseProvider(demo.recipe,DURATION);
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
      const top=footer.getBoundingClientRect().top-
        canvas.getBoundingClientRect().top;
      const layout=layoutDotMeshSafeStage(width,height,demo.envelope,top);
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,demo.scene,{
        mode:"mesh",elapsedMs:ms,pose,
      });
      ctx.restore();
    };
    resize();
    const observer=new ResizeObserver(()=>{resize();paint(clock);});
    observer.observe(canvas);observer.observe(footer);
    paint(0);
    const tick=(now:number)=>{
      if(!last)last=now;
      const elapsed=Math.max(0,Math.min(50,now-last));
      last=now;
      if(!pausedRef.current&&!document.hidden){
        clock=(clock+elapsed)%DURATION;
        paint(clock);
      }
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(raf);observer.disconnect();};
  },[demo,mood,replayKey]);
  const hasMotion=demo.recipe.rotations.length>0;
  return (
    <main data-dot-mesh-g5="controlled-gemini-pilot"
      aria-label="DOT G5 controlled Gemini mesh planning experiment"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvasRef} role="img"
        aria-label="A constructed indexed-mesh mechanism reviewed before any display"
        className="absolute inset-0 h-full w-full"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">
            DOT MESH ENGINE G5
          </p>
          <p className="text-[10px] text-cyan-100/65">
            Controlled Gemini proposal · Mesh Only · Local pilot
          </p>
        </div>
      </header>
      <section ref={footerRef}
        className="absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[780px] sm:bottom-[3%]"
        aria-label="DOT G5 local provider pilot controls">
        <h1 className="mb-2 text-center text-lg font-bold leading-snug sm:text-2xl">
          Can AI plan accurate mesh geometry?
        </h1>
        <div className="rounded-2xl border border-cyan-200/20 bg-[#081c2b]/90 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          <p className="text-sm text-slate-100">
            {DOT_MESH_G5_TASKS[topic]}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2"
            role="group" aria-label="Choose a controlled mesh topic">
            {TOPICS.map(t=>(
              <button key={t.id} type="button" disabled={pending}
                onClick={()=>select(t.id)} aria-pressed={topic===t.id}
                className={"rounded-full border px-3 py-1.5 text-xs "+
                  (topic===t.id
                    ?"border-cyan-200/50 bg-cyan-300/20 text-white"
                    :"border-white/20 text-cyan-100/70 hover:bg-white/10")}>
                {t.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs font-semibold text-cyan-100">
            {generated?"Gemini proposal · validated mesh · not scientifically verified":
              "Offline reference · zero provider calls"}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-200">
              <input type="checkbox" checked={acknowledged}
                onChange={e=>setAcknowledged(e.target.checked)}
                disabled={!enabled||pending}
                className="accent-cyan-300"/>
              I approve one potentially billable Gemini request
            </label>
            <button type="button"
              onClick={()=>{void generate();}}
              disabled={!enabled||!acknowledged||pending}
              className="rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2 text-xs font-bold text-amber-50 disabled:cursor-not-allowed disabled:opacity-40">
              {pending?"Validating…":"Generate with Gemini (1 request)"}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-cyan-100/60">
            Configured model: {configuredModel??"not set"} · provider availability not verified
          </p>
          {!enabled&&<p className="mt-1 text-xs text-amber-100/65">
            Live calls disabled. Enable the private G5 local flag and server key for an optional trial.
          </p>}
          <p role="status" aria-live="polite"
            className="mx-auto mt-2 max-w-[680px] text-xs text-slate-300">
            {notice}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            {hasMotion?
              <>
                <button type="button"
                  onClick={()=>{
                    pausedRef.current=!pausedRef.current;
                    setPaused(pausedRef.current);
                  }}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs">
                  {paused?"▶ Play":"Ⅱ Pause"}
                </button>
                <button type="button" onClick={()=>{
                  pausedRef.current=false;setPaused(false);
                  setReplayKey(k=>k+1);
                }} className="rounded-full border border-white/20 px-3 py-1.5 text-xs">
                  ↻ Replay
                </button>
              </>:
              <span className="text-xs text-cyan-100/50">Static mesh construction</span>
            }
          </div>
          <p className="mt-2 text-[10px] text-cyan-100/50">
            {demo.scene.triangleCount} triangles · {demo.scene.parts.length} parts ·
            {demo.constraintCount} constraints · No automatic retry or save
          </p>
        </div>
      </section>
    </main>
  );
}
