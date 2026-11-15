"use client";

import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {
  dotMeshGeneralActiveBeat,DOT_GENERAL_DURATION_MS,
  type DotMeshGeneralCompiled,
} from "@/lib/dotMeshGeneralPlan";
import {buildDotMeshGeneralOffline} from "@/lib/dotMeshGeneralOffline";
import {dotMeshGeneralReadiness,requestDotMeshGeneral} from "@/lib/dotMeshGeneralClient";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const STILLS=[500,2900,6300,8550] as const;

/** Mesh-only educational canvas, with no legacy particle fallback. */
export default function DotMeshGeneralSession({
  question,onClose,
}:{
  readonly question:string;
  readonly onClose:()=>void;
}):JSX.Element{
  const canvas=useRef<HTMLCanvasElement|null>(null);
  const footer=useRef<HTMLElement|null>(null);
  const inFlight=useRef(false);
  const pausedRef=useRef(false);
  const [scene,setScene]=useState<DotMeshGeneralCompiled|null>(
    ()=>buildDotMeshGeneralOffline(question),
  );
  const [readiness,setReadiness]=useState({
    enabled:false,model:null as string|null,
  });
  const [consented,setConsented]=useState(false);
  const [requesting,setRequesting]=useState(false);
  const [fromGemini,setFromGemini]=useState(false);
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [stage,setStage]=useState(0);
  const [startMs,setStartMs]=useState(0);
  const [restart,setRestart]=useState(0);
  const [notice,setNotice]=useState(
    "DOT Mesh Engine · No Gemini request has been made.",
  );
  const mood=useMemo(()=>resolveDotSignatureMood(question),[question]);
  useEffect(()=>{
    let mounted=true;
    void dotMeshGeneralReadiness().then(result=>{
      if(mounted)setReadiness(result);
    });
    return ()=>{mounted=false;};
  },[]);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(media.matches);
    update();
    media.addEventListener?.("change",update);
    return ()=>media.removeEventListener?.("change",update);
  },[]);
  useEffect(()=>{
    const surface=canvas.current,controls=footer.current;
    if(!surface||!controls)return;
    const ctx=surface.getContext("2d",{alpha:false});
    if(!ctx)return;
    let width=1,height=1,last=0,clock=startMs,raf=0,lastStage=-1;
    const resize=()=>{
      const rect=surface.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      surface.width=Math.round(width*dpr);
      surface.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const draw=(time:number)=>{
      if(width<160||height<320)return;
      if(!scene){
        ctx.fillStyle="#02050c";
        ctx.fillRect(0,0,width,height);
        return;
      }
      let layout:ReturnType<typeof layoutDotMeshSafeStage>;
      try{
        const top=controls.getBoundingClientRect().top-
          surface.getBoundingClientRect().top;
        layout=layoutDotMeshSafeStage(width,height,scene.envelope,top);
      }catch{
        ctx.fillStyle="#02050c";
        ctx.fillRect(0,0,width,height);
        return;
      }
      renderDotSignatureBackground(ctx,width,height,layout,mood);
      ctx.save();
      ctx.translate(layout.x,layout.y);
      ctx.scale(layout.scale,layout.scale);
      renderDotHybridMeshScene(ctx,scene.mesh.scene,{
        mode:"mesh",elapsedMs:time,pose:scene.pose,
      });
      ctx.font="600 10px sans-serif";
      ctx.textAlign="center";
      ctx.fillStyle="#d2f0ff";
      for(const object of scene.mesh.scene.objects){
        const p=scene.pose(object.id,time);
        ctx.fillText(object.label,object.pivot.x+p.dx,
          object.pivot.y+p.dy+42,92);
      }
      ctx.restore();
      const i=scene.plan.beats.findIndex(b=>b.id===
        dotMeshGeneralActiveBeat(scene.plan,time).id);
      if(i!==lastStage){lastStage=i;setStage(i);}
    };
    const observer=new ResizeObserver(()=>{resize();draw(clock);});
    observer.observe(surface);observer.observe(controls);
    resize();draw(clock);
    if(!reduced){
      const frame=(now:number)=>{
        if(last===0)last=now;
        const dt=Math.max(0,Math.min(now-last,50));
        last=now;
        if(!pausedRef.current&&!document.hidden){
          clock=(clock+dt)%DOT_GENERAL_DURATION_MS;
          draw(clock);
        }
        raf=requestAnimationFrame(frame);
      };
      raf=requestAnimationFrame(frame);
    }
    const visible=()=>{last=0;};
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      observer.disconnect();cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange",visible);
    };
  },[scene,mood,reduced,startMs,restart]);
  const generate=async()=>{
    if(inFlight.current||!readiness.enabled||!consented)return;
    inFlight.current=true;setRequesting(true);setConsented(false);
    setNotice("Making ONE potentially billable mesh-planning request…");
    try{
      const result=await requestDotMeshGeneral(question);
      setScene(result);setFromGemini(true);
      setStage(0);setStartMs(0);setRestart(x=>x+1);
      pausedRef.current=false;setPaused(false);
      setNotice("Gemini proposed the geometry and animation. DOT validated and rendered the meshes. Visual/scientific review is required.");
    }catch(error){
      setNotice(error instanceof Error?error.message:
        "Mesh proposal rejected; previous validated scene preserved.");
    }finally{inFlight.current=false;setRequesting(false);}
  };
  const chooseStage=(idx:number)=>{
    if(!scene)return;
    setStage(idx);
    setStartMs(reduced?STILLS[idx]:scene.plan.beats[idx].startMs+120);
    pausedRef.current=true;setPaused(true);
    setRestart(x=>x+1);
  };
  return (
    <main data-dot-general-mesh="true" data-dot-particles="disabled"
      aria-label="DOT AI general mesh learning session"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvas} role="img"
        aria-label={scene
          ?"DOT educational diagram rendered with indexed mesh triangles"
          :"Empty mesh stage awaiting a validated scene"}
        className="absolute inset-0 h-full w-full"/>
      <header className="absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Home
        </button>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[.12em] text-cyan-100">
            DOT AI · MESH ENGINE
          </p>
          <p className="text-[11px] text-cyan-100/70">
            Structured geometry · Semantic motion · No particle renderer
          </p>
        </div>
      </header>
      <section ref={footer}
        aria-label="Mesh learning controls"
        className="absolute inset-x-3 bottom-[max(.7rem,env(safe-area-inset-bottom))] z-10 mx-auto max-h-[55dvh] max-w-[800px] overflow-y-auto sm:bottom-[3%]">
        <h1 className="mb-2 text-center text-base font-bold sm:text-xl">{question}</h1>
        <div className="rounded-2xl border border-cyan-200/25 bg-[#081b2d]/95 p-3 text-center shadow-xl backdrop-blur-lg sm:p-4">
          {scene?(
            <>
              <div role="group" aria-label="Explanation stages"
                className="flex flex-wrap justify-center gap-1.5">
                {scene.plan.beats.map((beat,i)=>(
                  <button type="button" key={beat.id}
                    aria-pressed={stage===i}
                    onClick={()=>chooseStage(i)}
                    className={"rounded-full border px-3 py-1 text-xs "+
                      (stage===i
                        ?"border-amber-100/55 bg-amber-100/15 text-amber-50"
                        :"border-cyan-100/20 text-cyan-50/70")}>
                    {i+1}. {beat.id}
                  </button>
                ))}
              </div>
              <p role="status" aria-live="polite"
                className="mx-auto mt-2 min-h-9 max-w-[660px] text-sm text-slate-100">
                {scene.plan.beats[stage].caption}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                {reduced?(
                  <>
                    <button type="button" disabled={stage===0}
                      onClick={()=>chooseStage(Math.max(0,stage-1))}
                      className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-35">
                      Previous
                    </button>
                    <span className="text-xs text-cyan-200">Still {stage+1}/4</span>
                    <button type="button" disabled={stage===3}
                      onClick={()=>chooseStage(Math.min(3,stage+1))}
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
                      className="rounded-full border border-white/20 px-4 py-1.5 text-xs">
                      {paused?"▶ Play":"Ⅱ Pause"}
                    </button>
                    <button type="button"
                      onClick={()=>{
                        setStartMs(0);setRestart(x=>x+1);
                        pausedRef.current=false;setPaused(false);
                      }}
                      className="rounded-full border border-white/20 px-4 py-1.5 text-xs">
                      ↻ Replay
                    </button>
                  </>
                )}
              </div>
              <p className="mt-2 text-[11px] text-cyan-100/55">
                {scene.mesh.scene.triangleCount} indexed mesh triangles ·
                {" "}{scene.sampledFrames} validated animation samples ·
                Zero DOT particles
              </p>
            </>
          ):(
            <p className="text-sm text-cyan-100/80">
              This question needs a mesh proposal. DOT will not substitute a
              legacy particle animation or an unrelated diagram.
            </p>
          )}
          <p className="mt-2 text-[11px] text-cyan-100/65">
            {fromGemini
              ?"Gemini-generated plan · visual/scientific review required"
              :scene
                ?"Authored offline mesh lesson · zero API requests"
                :"No validated scene accepted yet"}
            {" · "}Configured model: {readiness.model??"not set"}
            {" · "}Provider availability not verified
          </p>
          <div className="mt-2 space-y-2">
            <label className="flex items-center justify-center gap-2 text-xs text-slate-100">
              <input type="checkbox" checked={consented}
                onChange={e=>setConsented(e.target.checked)}
                disabled={!readiness.enabled||requesting}
                className="accent-cyan-300"/>
              I approve one potentially billable Gemini mesh + animation request
            </label>
            <button type="button" onClick={()=>{void generate();}}
              disabled={!readiness.enabled||!consented||requesting}
              className="rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2 text-xs font-semibold text-amber-50 disabled:cursor-not-allowed disabled:opacity-40">
              {requesting?"Validating mesh plan…":
                "Generate mesh explanation with Gemini (1 request)"}
            </button>
            {!readiness.enabled&&(
              <p className="text-[11px] text-amber-100/75">
                General-topic Gemini planning is disabled until its local
                server flag and private key are configured.
              </p>
            )}
          </div>
          <p role="status" aria-live="polite"
            className="mt-2 text-[11px] leading-5 text-cyan-100/75">
            {notice}
          </p>
        </div>
      </section>
    </main>
  );
}
