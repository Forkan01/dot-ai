"use client";

import {useEffect,useMemo,useRef,useState,type JSX} from "react";
import {
  dotMeshGeneralActiveBeat,DOT_GENERAL_DURATION_MS,
  type DotMeshGeneralCompiled,
} from "@/lib/dotMeshGeneralPlan";
import {buildDotMeshGeneralOffline} from "@/lib/dotMeshGeneralOffline";
import {buildDotMeshSemanticPreview} from "@/lib/dotMeshSemanticPreviews";
import {dotMeshGeneralReadiness,requestDotMeshGeneral} from "@/lib/dotMeshGeneralClient";
import {
  DotMeshCompactHeader,DotMeshCompactFooter,
  DotMeshCompactStages,DotMeshCompactPlayback,
  DotMeshCompactOptions,
} from "@/components/DotMeshCompactPlayer";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {layoutDotMeshGeneralLabels} from "@/lib/dotMeshGeneralLabels";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";
import {
  renderDotSignatureBackground,resolveDotSignatureMood,
} from "@/lib/dotSignatureBackground";

const STILLS=[500,2900,6300,8550] as const;
const freePreview=(question:string)=>
  buildDotMeshGeneralOffline(question)??buildDotMeshSemanticPreview(question);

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
    ()=>freePreview(question),
  );
  const [readiness,setReadiness]=useState({
    enabled:false,model:null as string|null,
  });
  const [optionsOpen,setOptionsOpen]=useState(()=>freePreview(question)===null);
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
    const bottomById=new Map<string,number>();
    if(scene){
      for(const part of scene.mesh.scene.parts){
        let bottom=bottomById.get(part.objectId)??-Infinity;
        for(const v of part.mesh.vertices)bottom=Math.max(bottom,v.y);
        bottomById.set(part.objectId,bottom);
      }
    }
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
      const labels=layoutDotMeshGeneralLabels(
        scene.mesh.scene.objects.map(object=>{
          const p=scene.pose(object.id,time);
          return {
            id:object.id,label:object.label,
            x:object.pivot.x+p.dx,y:object.pivot.y+p.dy,
            bottom:(bottomById.get(object.id)??object.pivot.y)+p.dy,
          };
        }),
        value=>ctx.measureText(value).width,
      );
      for(const label of labels){
        label.lines.forEach((line,i)=>{
          ctx.fillText(line,label.x,label.baselineY+i*12,
            label.maxWidth);
        });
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
      setScene(result);setFromGemini(true);setOptionsOpen(false);
      setStage(0);setStartMs(0);setRestart(x=>x+1);
      pausedRef.current=false;setPaused(false);
      setNotice("Gemini planned the concepts and relationships. DOT Engine constructed and validated the mesh. Visual/scientific review is required.");
    }catch(error){
      setOptionsOpen(true);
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
    <main data-dot-general-mesh="true"
      data-dot-mesh-compact-player="true"
      data-dot-particles="disabled"
      aria-label="DOT AI general mesh learning session"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      <canvas ref={canvas} role="img"
        aria-label={scene
          ?"DOT educational diagram rendered with indexed mesh triangles"
          :"Empty mesh stage awaiting a validated scene"}
        className="absolute inset-0 h-full w-full"/>
      <DotMeshCompactHeader onClose={onClose}
        label="DOT · Mesh Answer"
        status={fromGemini?"AI-generated · Unverified":undefined}
        action={
          <button type="button"
            aria-expanded={optionsOpen}
            aria-controls="dot-g57-general-options"
            onClick={()=>setOptionsOpen(v=>!v)}
            className="rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-3 py-2 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-md transition hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-200">
            Generate
          </button>
        }/>
      <DotMeshCompactFooter title={question}
        footerRef={footer} label="Mesh learning narration">
        {scene?(
          <>
            <p role="status" aria-live="polite"
              className="min-h-10 text-sm leading-5 text-slate-100 sm:min-h-6 sm:text-base">
              {scene.plan.beats[stage].caption}
            </p>
            <DotMeshCompactPlayback paused={paused} reduced={reduced}
              still={stage} stillCount={scene.plan.beats.length}
              onPrevious={()=>chooseStage(Math.max(0,stage-1))}
              onNext={()=>chooseStage(Math.min(scene.plan.beats.length-1,stage+1))}
              onToggle={()=>{
                pausedRef.current=!pausedRef.current;
                setPaused(pausedRef.current);
              }}
              onReplay={()=>{
                setStage(0);setStartMs(0);setRestart(x=>x+1);
                pausedRef.current=false;setPaused(false);
              }}
              stages={<DotMeshCompactStages beats={scene.plan.beats}
                activeIndex={stage} onChoose={chooseStage}/>}/>
          </>
        ):(
          <>
            <p className="min-h-10 text-sm leading-5 text-slate-100 sm:min-h-6 sm:text-base">
              This subject needs a new mesh plan. DOT will not substitute
              an unrelated scene or use the particle renderer.
            </p>
            <button type="button" onClick={()=>setOptionsOpen(true)}
              className="mt-2 rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-white/10">
              Open mesh generation options
            </button>
          </>
        )}
      </DotMeshCompactFooter>
      <div id="dot-g57-general-options">
        <DotMeshCompactOptions open={optionsOpen}
          onClose={()=>setOptionsOpen(false)}
          title="Generate a mesh explanation">
          <p className="text-xs leading-5 text-cyan-100/75">
            {fromGemini
              ?"Current scene was generated by Gemini · unverified"
              :scene
                ?"Authored mesh preview · zero provider calls"
                :"No validated mesh scene yet · no Gemini request made"}
          </p>
          <p className="mt-1 text-[11px] text-cyan-100/55">
            Configured model: {readiness.model??"not set"} ·
            Provider availability not verified
          </p>
          <label className="mx-auto mt-3 flex max-w-[390px] items-start justify-center gap-2 text-left text-xs leading-5 text-slate-100">
            <input type="checkbox" checked={consented}
              onChange={e=>setConsented(e.target.checked)}
              disabled={!readiness.enabled||requesting}
              className="mt-1 accent-cyan-300"/>
            I approve one potentially billable Gemini semantic planning request
          </label>
          <button type="button" onClick={()=>{void generate();}}
            disabled={!readiness.enabled||!consented||requesting}
            className="mt-3 rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2 text-xs font-semibold text-amber-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-amber-200">
            {requesting?"Validating mesh plan…":
              "Generate visual explanation (1 Gemini request)"}
          </button>
          {!readiness.enabled&&(
            <p className="mt-2 text-[11px] text-amber-100/75">
              General-topic Gemini planning is disabled until its separate
              local flag and private server key are configured.
            </p>
          )}
          <p role="status" aria-live="polite"
            className="mt-3 text-xs leading-5 text-cyan-100/80">{notice}</p>
          {scene&&(
            <p className="mt-2 text-[10px] text-cyan-100/50">
              {scene.mesh.scene.triangleCount} mesh triangles ·
              {" "}{scene.sampledFrames} sampled animation frames ·
              Zero DOT particles
            </p>
          )}
        </DotMeshCompactOptions>
      </div>
    </main>
  );
}
