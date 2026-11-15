"use client";

import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {
  buildDotMeshG51Demo,sampleDotMeshG51Frame,
  compileDotMeshG51Animation,DOT_MESH_G51_DURATION_MS,
  type DotMeshG51Compiled,
} from "@/lib/dotMeshG51Animation";
import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import {dotMeshG4Recipe} from "@/lib/dotMeshG4Examples";
import {dotMeshG52Readiness,requestDotMeshG52Animation} from "@/lib/dotMeshG52Client";
import {dotMeshG53Readiness,requestDotMeshG53Experience} from "@/lib/dotMeshG53Client";
import {dotMeshG53OfflineVariation} from "@/lib/dotMeshG53UnifiedPlan";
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
  onClose,variant="offline",initialTopic="gearbox",
}:{
  readonly onClose:()=>void;
  readonly variant?:"offline"|"gemini-pilot"|"unified-pilot"|"main";
  readonly initialTopic?:DotMeshG5Topic;
}):JSX.Element{
  const unified=variant==="unified-pilot"||variant==="main";
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const footerRef=useRef<HTMLElement|null>(null);
  const pausedRef=useRef(false);
  const requestRef=useRef(false);
  const [enabled,setEnabled]=useState(false);
  const [configuredModel,setConfiguredModel]=useState<string|null>(null);
  const [acknowledged,setAcknowledged]=useState(false);
  const [requesting,setRequesting]=useState(false);
  const [modelPlanned,setModelPlanned]=useState(false);
  const [variation,setVariation]=useState<string|null>(null);
  const [demo,setDemo]=useState<DotMeshG51Compiled>(
    ()=>buildDotMeshG51Demo(initialTopic),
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
    if(requestRef.current)return;
    try{
      const next=buildDotMeshG51Demo(topic);
      setDemo(next);
      setAcknowledged(false);setModelPlanned(false);setVariation(null);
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
    if(variant==="offline"||
       (variant==="main"&&process.env.NODE_ENV!=="development"))return;
    let mounted=true;
    const probe=variant==="gemini-pilot"
      ?dotMeshG52Readiness():dotMeshG53Readiness();
    void probe.then(result=>{
      if(mounted){
        setEnabled(result.enabled);
        setConfiguredModel(result.configuredModel);
      }
    });
    return ()=>{mounted=false;};
  },[variant]);
  const requestPlan=async()=>{
    if(variant==="offline"||requestRef.current||
       !enabled||!acknowledged)return;
    requestRef.current=true;
    setRequesting(true);setAcknowledged(false);
    setNotice(unified
      ?"Requesting ONE combined geometry-plus-animation proposal. No fallback."
      :"Requesting ONE animation plan. DOT will validate it before playback.");
    try{
      let accepted:DotMeshG51Compiled;
      let successMessage:string;
      if(unified){
        const result=await requestDotMeshG53Experience(demo.plan.topic);
        accepted=result.compiled;
        const summary=[
          "Geometry "+(result.geometryChanged?"changed":"same"),
          "Appearance "+(result.appearanceChanged?"changed":"same"),
          "Motion "+(result.motionChanged?"changed":"same"),
          "Explanation "+(result.explanationChanged?"changed":"same"),
        ].join(" · ");
        setVariation(summary);
        successMessage="Gemini proposed both geometry and animation. DOT validated them together and executed the result. "+
          summary+". Visual and scientific review required.";
      }else{
        const plan=await requestDotMeshG52Animation(demo.plan.topic);
        accepted=compileDotMeshG51Animation(
          dotMeshG4Recipe(demo.plan.topic),plan,
        );
        setVariation(null);
        successMessage="Gemini proposed timed explanation stages for the existing reference geometry. DOT executes the motion; visual review required.";
      }
      setDemo(accepted);
      setModelPlanned(true);
      setBeatIndex(0);setStill(0);setStartMs(0);
      pausedRef.current=false;setPaused(false);
      setRestart(v=>v+1);
      setNotice(successMessage);
    }catch(error){
      setNotice(error instanceof Error?error.message:
        "Proposal rejected; previous verified animation preserved.");
    }finally{requestRef.current=false;setRequesting(false);}
  };
  const previewVariation=()=>{
    if(variant!=="unified-pilot"||requestRef.current)return;
    try{
      const variantScene=dotMeshG53OfflineVariation(demo.plan.topic);
      setDemo(variantScene.compiled);
      setModelPlanned(false);setAcknowledged(false);
      setVariation([
        "Geometry "+(variantScene.geometryChanged?"changed":"same"),
        "Appearance "+(variantScene.appearanceChanged?"changed":"same"),
        "Motion "+(variantScene.motionChanged?"changed":"same"),
        "Explanation "+(variantScene.explanationChanged?"changed":"same"),
      ].join(" · "));
      setBeatIndex(0);setStill(0);setStartMs(0);
      pausedRef.current=false;setPaused(false);
      setRestart(v=>v+1);
      setNotice("FREE offline variation from DOT's fixture, NOT Gemini-generated. Geometry and animation validated together.");
    }catch{
      setNotice("Offline variation rejected; previous validated experience preserved.");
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
    <main data-dot-mesh-g51={variant==="offline"?"offline-animation-plan":"controlled-gemini-animation-plan"}
      aria-label="DOT mesh animation planner with optional controlled Gemini experiment"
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
          {variant==="main"?"← Home":"← Aquarium"}
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.13em] text-cyan-100">
            {variant==="offline"?"DOT MESH ENGINE G5.1":
              variant==="gemini-pilot"?"DOT MESH ENGINE G5.2":
              variant==="main"?"DOT AI · MESH ENGINE":
              "DOT MESH ENGINE G5.3"}
          </p>
          <p className="text-[10px] text-cyan-100/65">
            {variant==="offline"
              ?"Timed explanations · Dynamic meshes · Offline"
              :variant==="gemini-pilot"
                ?"Gemini-planned stages · DOT-executed motion · Local pilot"
                :variant==="main"
                  ?"Mesh-only Explore · No legacy particle answers"
                  :"One Gemini proposal · Geometry + animation · Local pilot"}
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
          {variant!=="offline"&&(variant!=="main"||enabled)&&(
            <div className="mt-2 space-y-2">
              <p className="text-[11px] text-amber-100/75">
                {modelPlanned
                  ?unified
                    ?"Unified Gemini visual accepted for review"
                    :"Gemini animation plan accepted for review"
                  :variation&&unified
                    ?"Offline local variation · NOT Gemini"
                    :"Offline reference: no Gemini call yet"}
                {" · "}Configured model: {configuredModel??"not set"}
                {" · "}Availability not verified
              </p>
              {variant==="unified-pilot"&&(
                <button type="button" disabled={requesting}
                  onClick={previewVariation}
                  className="rounded-full border border-cyan-200/40 bg-cyan-300/15 px-3 py-1.5 text-xs font-semibold text-cyan-50 disabled:opacity-40">
                  Preview a local variation · Free / No API
                </button>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input type="checkbox" checked={acknowledged}
                    onChange={e=>setAcknowledged(e.target.checked)}
                    disabled={!enabled||requesting}
                    className="accent-cyan-300"/>
                  {unified
                    ?"I approve one potentially billable Gemini combined geometry + animation request"
                    :"I approve one potentially billable Gemini animation-plan request"}
                </label>
                <button type="button" onClick={()=>{void requestPlan();}}
                  disabled={!enabled||!acknowledged||requesting}
                  className="rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2 text-xs font-bold text-amber-50 disabled:cursor-not-allowed disabled:opacity-40">
                  {requesting?"Validating plan…":unified
                    ?"Generate unified visual with Gemini (1 request)"
                    :"Generate Gemini animation plan (1 request)"}
                </button>
              </div>
              {!enabled&&<p className="text-[11px] text-amber-100/65">
                Live generation disabled until the separate local {unified?"G5.3":"G5.2"} flag and server key are configured.
              </p>}
            </div>
          )}
          {unified&&variation&&(
            <p className="mt-1 text-[11px] font-semibold text-amber-100">
              {variation} · Reference comparison only; not proof of accuracy
            </p>
          )}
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
            {variant==="offline"||(variant==="main"&&!enabled)
              ?"Mesh Only · No Gemini calls"
              :"Mesh Only · No automatic Gemini calls or retries"}
          </p>
        </div>
      </section>
    </main>
  );
}
