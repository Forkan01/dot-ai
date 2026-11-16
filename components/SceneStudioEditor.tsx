"use client";

import Link from "next/link";
import {
  useEffect, useRef, useState, type ChangeEvent, type JSX,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  createStudioObject, createStudioScene, locateStudioTime, parseStudioProject,
  studioDemoProject, studioDuration, studioId, studioPose, studioSceneStart,
  STUDIO_EXPORT_PRESETS, STUDIO_STAGE_WIDTH, STUDIO_STAGE_HEIGHT,
  type StudioObject, type StudioProject, type StudioShape, type StudioScene,
  type StudioKeyframe,
} from "@/lib/sceneStudioModel";
import { renderStudioFrame, studioHitTest } from "@/lib/sceneStudioRender";

const STORAGE_KEY = "dot-scene-studio-v1";
const AVAILABLE_SHAPES: readonly StudioShape[] = [
  "fish","seaweed","circle","ellipse","rect","roundRect","triangle","star","line","text",
];
const field = "w-full rounded-lg border border-white/10 bg-[#09192d] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400";
const button = "rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300";
const primary = "rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-[#07192a] transition hover:bg-cyan-200 disabled:opacity-45";
const clamp = (n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const formatTime=(t:number)=>`${Math.floor(t/60).toString().padStart(2,"0")}:${(t%60).toFixed(1).padStart(4,"0")}`;
function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function safeName(value:string){return value.replace(/[^\w.-]+/g,"-").slice(0,70)||"dot-scene";}
function NumberControl({label,value,onChange,min=-1000,max=2000,step=1}:{
  label:string;value:number;onChange:(v:number)=>void;min?:number;max?:number;step?:number;
}){
  return <label className="flex min-w-0 flex-col gap-1 text-xs text-slate-400">
    {label}
    <input className={field} type="number" min={min} max={max} step={step}
      value={Number.isFinite(value)?value:0}
      onChange={e=>{const v=e.currentTarget.valueAsNumber;if(Number.isFinite(v))onChange(clamp(v,min,max));}}/>
  </label>;
}
interface DragState { id:string; sceneId:string; startX:number; startY:number; x:number; y:number }
export default function SceneStudioEditor():JSX.Element{
  const [project,setProject]=useState<StudioProject>(()=>studioDemoProject());
  const [time,setTime]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [hydrated,setHydrated]=useState(false);
  const [status,setStatus]=useState("Ready · offline scene editing");
  const [exportScope,setExportScope]=useState<"project"|"scene">("project");
  const [exporting,setExporting]=useState(false);
  const fileRef=useRef<HTMLInputElement|null>(null);
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const dragRef=useRef<DragState|null>(null);
  const total=studioDuration(project);
  const outputPreset=STUDIO_EXPORT_PRESETS.find(
    preset=>preset.width===project.width&&preset.height===project.height,
  );
  const position=locateStudioTime(project,time);
  const scene=position.scene;
  const selected=scene.objects.find(o=>o.id===selectedId)??null;
  const pose=selected?studioPose(selected,position.localTime):null;
  const relativeSceneStart=studioSceneStart(project,position.index);

  useEffect(()=>{
    try{
      const saved=window.localStorage.getItem(STORAGE_KEY);
      if(saved)setProject(parseStudioProject(JSON.parse(saved)));
    }catch{
      setStatus("Saved project could not be restored. Loaded the ocean demo.");
    }
    setHydrated(true);
  },[]);
  useEffect(()=>{
    if(!hydrated)return;
    const timer=window.setTimeout(()=>{
      try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(project));}
      catch{setStatus("Browser storage unavailable · export your project JSON to save it.");}
    },350);
    return ()=>window.clearTimeout(timer);
  },[project,hydrated]);
  useEffect(()=>{
    const canvas=canvasRef.current,ctx=canvas?.getContext("2d");
    if(ctx)renderStudioFrame(ctx,project,time,selectedId??undefined);
  },[project,time,selectedId]);
  useEffect(()=>{
    if(!playing)return;
    let frame=0,prev=0;
    const tick=(now:number)=>{
      if(!prev)prev=now;
      const delta=Math.min(.1,Math.max(0,(now-prev)/1000));prev=now;
      setTime(t=>{
        const next=Math.min(studioDuration(project),t+delta);
        if(next>=studioDuration(project))setPlaying(false);
        return next;
      });
      frame=window.requestAnimationFrame(tick);
    };
    frame=window.requestAnimationFrame(tick);
    return ()=>window.cancelAnimationFrame(frame);
  },[playing,project]);

  const editScene=(update:(s:StudioScene)=>StudioScene)=>{
    setProject(p=>({...p,scenes:p.scenes.map(s=>s.id===scene.id?update(s):s)}));
  };
  const editObject=(id:string,update:(o:StudioObject)=>StudioObject)=>{
    editScene(s=>({...s,objects:s.objects.map(o=>o.id===id?update(o):o)}));
  };
  const moveScene=(index:number,by:number)=>{
    const to=index+by;if(to<0||to>=project.scenes.length)return;
    setPlaying(false);
    const scenes=[...project.scenes];[scenes[index],scenes[to]]=[scenes[to],scenes[index]];
    setProject({...project,scenes});
    setTime(scenes.slice(0,to).reduce((sum,s)=>sum+s.duration,0));
    setSelectedId(null);
  };
  const openScene=(index:number)=>{setPlaying(false);setTime(studioSceneStart(project,index));setSelectedId(null);};
  const addScene=()=>{
    const next=createStudioScene(project.scenes.length);
    setPlaying(false);setProject(p=>({...p,scenes:[...p.scenes,next]}));
    setTime(total);setSelectedId(null);setStatus("Scene added.");
  };
  const duplicateScene=(index:number)=>{
    if(project.scenes.length>=40)return;
    const original=project.scenes[index];
    const copy:StudioScene={...original,id:studioId(),title:original.title+" copy",
      objects:original.objects.map(o=>({...o,id:studioId(),keyframes:o.keyframes.map(k=>({...k}))}))};
    const scenes=[...project.scenes];scenes.splice(index+1,0,copy);
    setProject({...project,scenes});setPlaying(false);
    setTime(scenes.slice(0,index+1).reduce((a,s)=>a+s.duration,0));setSelectedId(null);
  };
  const deleteScene=(index:number)=>{
    if(project.scenes.length===1){setStatus("Every project needs at least one scene.");return;}
    const scenes=project.scenes.filter((_,i)=>i!==index);
    setProject({...project,scenes});setPlaying(false);setTime(0);setSelectedId(null);
  };
  const addObject=(shape:StudioShape)=>{
    if(scene.objects.length>=200){setStatus("Maximum 200 objects per scene.");return;}
    const o=createStudioObject(shape,scene.objects.length);
    if(shape==="fish"){o.width=200;o.height=120;o.fill="#ffc173";}
    if(shape==="seaweed"){o.x=170;o.y=425;o.height=180;o.width=65;o.fill="#6ce8bc";}
    editScene(s=>({...s,objects:[...s.objects,o]}));setSelectedId(o.id);
    setStatus(`Added ${shape}. Drag it on the canvas or edit its properties.`);
  };
  const updateSelected=(patch:Partial<StudioObject>)=>{
    if(!selected)return;
    editObject(selected.id,o=>({...o,...patch}));
  };
  const pointerPoint=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    const rect=e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-rect.left)/rect.width*STUDIO_STAGE_WIDTH,
      y:(e.clientY-rect.top)/rect.height*STUDIO_STAGE_HEIGHT};
  };
  const pointerDown=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    if(e.button!==0)return;
    const p=pointerPoint(e);
    const id=studioHitTest(scene,position.localTime,p.x,p.y);
    setSelectedId(id);
    const o=scene.objects.find(o=>o.id===id);
    if(o){
      const current=studioPose(o,position.localTime);
      dragRef.current={id:o.id,sceneId:scene.id,startX:p.x,startY:p.y,x:current.x,y:current.y};
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const pointerMove=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    const drag=dragRef.current;if(!drag||drag.sceneId!==scene.id)return;
    const p=pointerPoint(e);
    const dx=p.x-drag.startX,dy=p.y-drag.startY;
    editObject(drag.id,o=>({
      ...o,x:o.x+dx,y:o.y+dy,
      keyframes:o.keyframes.map(k=>({
        ...k,x:k.x===undefined?undefined:k.x+dx,
        y:k.y===undefined?undefined:k.y+dy,
      })),
    }));
    drag.startX=p.x;drag.startY=p.y;drag.x=p.x;drag.y=p.y;
  };
  const pointerUp=()=>{dragRef.current=null;};
  const addKeyframe=()=>{
    if(!selected)return;
    const current=studioPose(selected,position.localTime);
    const frame:StudioKeyframe={
      time:Number(position.localTime.toFixed(2)),x:current.x,y:current.y,
      rotation:current.rotation,opacity:current.opacity,scale:current.scale,easing:"easeInOut",
    };
    updateSelected({keyframes:[...selected.keyframes.filter(k=>Math.abs(k.time-frame.time)>.02),frame]
      .sort((a,b)=>a.time-b.time)});
    setStatus("Keyframe saved at current playhead.");
  };
  const removeKeyframe=(index:number)=>{
    if(!selected)return;
    updateSelected({keyframes:selected.keyframes.filter((_,i)=>i!==index)});
  };
  const exportJson=()=>{
    download(new Blob([JSON.stringify(project,null,2)],{type:"application/json"}),
      safeName(project.title)+".dotscene.json");
    setStatus("Editable project exported · no API used.");
  };
  const exportPng=()=>{
    const c=document.createElement("canvas");c.width=project.width;c.height=project.height;
    const ctx=c.getContext("2d");if(!ctx)return;
    renderStudioFrame(ctx,project,time);
    c.toBlob(blob=>{if(blob)download(blob,safeName(project.title)+
      "-"+project.width+"x"+project.height+"-frame-"+Math.round(time*project.fps)+".png");},"image/png");
  };
  const importJson=async(e:ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];e.target.value="";if(!file)return;
    if(file.size>2_000_000){setStatus("Project file exceeds 2 MB limit.");return;}
    try{
      const parsed=parseStudioProject(JSON.parse(await file.text()));
      setPlaying(false);setProject(parsed);setTime(0);setSelectedId(null);
      setStatus("Imported editable Scene Studio project.");
    }catch(err){setStatus(err instanceof Error?err.message:"Invalid JSON project");}
  };
  const exportVideo=async()=>{
    if(exporting)return;
    if(typeof MediaRecorder==="undefined" || !HTMLCanvasElement.prototype.captureStream){
      setStatus("This browser cannot record canvas video. Export JSON or PNG instead.");return;
    }
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]
      .find(m=>MediaRecorder.isTypeSupported(m));
    if(!mime){setStatus("No supported browser video format. Try Chrome or Edge.");return;}
    const start=exportScope==="scene"?relativeSceneStart:0;
    const duration=exportScope==="scene"?scene.duration:total;
    if(duration>180){setStatus("Browser video export is capped at 3 minutes per export. Choose one scene.");return;}
    setExporting(true);setPlaying(false);setStatus("Recording browser video in real time. Keep this tab visible.");
    let recorder:MediaRecorder|null=null;
    let stream:MediaStream|null=null;
    try{
      const c=document.createElement("canvas");c.width=project.width;c.height=project.height;
      const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas rendering unavailable");
      stream=c.captureStream(project.fps);
      const chunks:Blob[]=[];
      // Encoding target, not a guaranteed final bitrate. Browser encoders vary.
      const bitrate=project.width>=2560
        ?(project.fps>=60?20_000_000:12_000_000)
        :(project.width>=1920?(project.fps>=60?12_000_000:8_000_000):5_000_000);
      recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:bitrate});
      recorder.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data);};
      const completed=new Promise<void>((resolve,reject)=>{
        if(!recorder)return reject(Error("Recorder unavailable"));
        recorder.onerror=()=>reject(Error("Video recording failed"));
        recorder.onstop=()=>resolve();
      });
      renderStudioFrame(ctx,project,start);
      recorder.start();
      const frames=Math.ceil(duration*project.fps);
      const clock=performance.now();
      for(let f=0;f<=frames;f++){
        renderStudioFrame(ctx,project,start+Math.min(duration,f/project.fps));
        // Keep video timestamps in sync with real media recorder clock.
        const target=clock+f*1000/project.fps;
        await new Promise<void>(resolve=>window.setTimeout(resolve,Math.max(0,target-performance.now())));
        if(f%project.fps===0)setStatus(`Recording ${Math.round(f/project.fps)}s / ${Math.ceil(duration)}s · keep tab visible`);
      }
      recorder.stop();await completed;
      const ext=mime.includes("mp4")?"mp4":"webm";
      if(chunks.length===0)throw Error("Recorder returned no video data");
      download(new Blob(chunks,{type:mime}),safeName(project.title)+
        (exportScope==="scene"?"-scene":"")+"-"+project.width+"x"+project.height+
        "-"+project.fps+"fps."+ext);
      setStatus(`Video downloaded as ${ext.toUpperCase()} (${project.width}×${project.height}; target ${project.fps} fps). Actual encoding frame rate depends on browser performance. No audio.`);
    }catch(err){
      if(recorder&&recorder.state!=="inactive")recorder.stop();
      setStatus(err instanceof Error?err.message:"Video export failed");
    }finally{
      stream?.getTracks().forEach(t=>t.stop());setExporting(false);
    }
  };
  return (
    <main aria-label="Scene Studio" data-scene-studio="v1"
      className="min-h-[100dvh] bg-[#06101e] text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#081629] px-4 py-3 lg:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className={button} aria-label="Back to DOT AI">← DOT AI</Link>
          <div><h1 className="text-lg font-bold tracking-tight">Scene Studio <span className="ml-1 text-xs font-normal text-cyan-200">V1</span></h1>
            <p className="text-[11px] text-slate-400">Original flat motion graphics · fully offline</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className={button} onClick={()=>{
            setProject({...studioDemoProject(),title:"Untitled film",scenes:[createStudioScene(0)]});
            setSelectedId(null);setPlaying(false);setTime(0);setStatus("New blank project.");
          }}>New</button>
          <button className={button} onClick={()=>{
            setProject(studioDemoProject());setSelectedId(null);setPlaying(false);setTime(0);setStatus("Ocean template loaded.");
          }}>Ocean template</button>
          <button className={button} onClick={()=>fileRef.current?.click()}>Import</button>
          <input ref={fileRef} className="hidden" type="file"
            accept=".json,.dotscene,application/json" aria-label="Import Scene Studio JSON"
            onChange={importJson}/>
          <button className={button} onClick={exportJson}>Export project</button>
          <button className={button} onClick={exportPng}>PNG frame</button>
          <select aria-label="Video export scope" className={field+" !w-auto"}
            value={exportScope} onChange={e=>setExportScope(e.target.value as "project"|"scene")}>
            <option value="project">Whole video</option><option value="scene">Current scene</option>
          </select>
          <button className={primary} disabled={exporting} onClick={()=>void exportVideo()}>
            {exporting?"Recording…":"Export video"}
          </button>
        </div>
      </header>
      <div className="grid min-h-[calc(100dvh-73px)] grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_275px]">
        <aside aria-label="Scene list" className="border-b border-white/10 bg-[#09182b] p-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[.14em] text-cyan-200">Scenes</h2>
            <button className={primary} disabled={project.scenes.length>=40} onClick={addScene}>+ Scene</button>
          </div>
          <div className="space-y-2">
            {project.scenes.map((s,i)=>(
              <div key={s.id} className={"rounded-xl border p-2 "+(position.index===i?
                "border-cyan-300/70 bg-cyan-400/10":"border-white/10 bg-white/[.025]")}>
                <button className="block w-full text-left" onClick={()=>openScene(i)}
                  aria-current={position.index===i?"true":undefined}>
                  <div className="mb-2 h-10 rounded-lg" style={{background:`linear-gradient(140deg,${s.background},${s.background2})`}}/>
                  <span className="text-xs font-semibold">{s.title}</span>
                  <span className="ml-2 text-[10px] text-slate-400">{s.duration.toFixed(1)}s</span>
                </button>
                <div className="mt-2 flex gap-1">
                  <button className={button+" !px-2 !py-1"} aria-label={"Move "+s.title+" up"}
                    disabled={i===0} onClick={()=>moveScene(i,-1)}>↑</button>
                  <button className={button+" !px-2 !py-1"} aria-label={"Move "+s.title+" down"}
                    disabled={i===project.scenes.length-1} onClick={()=>moveScene(i,1)}>↓</button>
                  <button className={button+" !px-2 !py-1"} onClick={()=>duplicateScene(i)}>Copy</button>
                  <button className={button+" !px-2 !py-1"} onClick={()=>deleteScene(i)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-400">Plan each scene here in chat, then build it with shapes, text and keyframes. No API required.</p>
        </aside>
        <section className="flex min-w-0 flex-col gap-4 p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-w-0 items-center gap-2 text-xs text-slate-300">Film
              <input className={field+" max-w-[260px]"} aria-label="Project name"
                maxLength={100} value={project.title}
                onChange={e=>setProject(p=>({...p,title:e.target.value}))}/>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                Export resolution
                <select className={field+" !w-auto"} aria-label="Export resolution"
                  value={outputPreset?.id??"custom"}
                  disabled={exporting}
                  onChange={event=>{
                    const preset=STUDIO_EXPORT_PRESETS.find(p=>p.id===event.target.value);
                    if(preset)setProject(p=>({...p,width:preset.width,height:preset.height}));
                  }}>
                  {!outputPreset&&<option value="custom">Custom · imported</option>}
                  {STUDIO_EXPORT_PRESETS.map(preset=>
                    <option key={preset.id} value={preset.id}>{preset.label}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                Frame rate
                <select className={field+" !w-auto"} aria-label="Export frame rate"
                  value={project.fps} disabled={exporting}
                  onChange={event=>setProject(p=>({...p,fps:Number(event.target.value)}))}>
                  {![30,60].includes(project.fps)&&
                    <option value={project.fps}>{project.fps} fps · imported</option>}
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </label>
              <span className="text-xs text-slate-400" aria-label="Current export settings">
                {project.width} × {project.height} · {project.fps} fps · {total.toFixed(1)} sec
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-cyan-300/15 bg-[#041021] p-2 shadow-[0_16px_60px_rgba(0,0,0,.3)] sm:p-3">
            <canvas ref={canvasRef} width={STUDIO_STAGE_WIDTH} height={STUDIO_STAGE_HEIGHT}
              aria-label="Scene preview. Select and drag objects to reposition them"
              onPointerDown={pointerDown} onPointerMove={pointerMove}
              onPointerUp={pointerUp} onPointerCancel={pointerUp}
              className="aspect-video w-full touch-none cursor-crosshair rounded-lg"/>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button className={primary} onClick={()=>{
                if(time>=total)setTime(0);
                setPlaying(p=>!p);
              }} aria-label={playing?"Pause video":"Play video"}>{playing?"❚❚ Pause":"▶ Play"}</button>
              <button className={button} onClick={()=>{setPlaying(false);setTime(0);}}>↺ Start</button>
              <span className="font-mono text-xs tabular-nums text-cyan-100">{formatTime(time)} / {formatTime(total)}</span>
            </div>
            <span className="text-xs text-slate-400">{scene.title} · {formatTime(position.localTime)} locally</span>
          </div>
          <div aria-label="Project timeline" className="rounded-xl border border-white/10 bg-[#09192c] p-4">
            <div className="mb-3 flex h-8 w-full overflow-hidden rounded-lg">
              {project.scenes.map((s,i)=>(
                <button key={s.id} style={{width:(s.duration/total*100)+"%"}}
                  className={"min-w-0 truncate border-r border-[#06101e] px-2 text-left text-[10px] font-semibold "+
                    (position.index===i?"bg-cyan-500/45 text-white":"bg-[#203a56] text-slate-200")}
                  onClick={()=>openScene(i)} title={s.title}>{s.title}</button>
              ))}
            </div>
            <input type="range" aria-label="Scrub video timeline" className="w-full accent-cyan-300"
              min={0} max={total} step={1/project.fps} value={time}
              onChange={e=>{setPlaying(false);setTime(Number(e.target.value));}}/>
            <div className="flex justify-between text-[10px] text-slate-500"><span>00:00</span><span>{formatTime(total)}</span></div>
            <p className="mt-2 text-[11px] text-slate-400">Select an object, move the playhead, and add a keyframe. Drag objects on the canvas to move their entire motion path.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#09192c] p-3">
            <h3 className="mb-2 text-xs font-semibold text-cyan-200">Add to this scene</h3>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SHAPES.map(shape=><button key={shape} className={button}
                onClick={()=>addObject(shape)}>{shape}</button>)}
            </div>
          </div>
          <p className="text-[11px] leading-5 text-slate-400">
            The preview stays lightweight at 960 × 540; PNG and video exports render
            at the selected resolution. Higher resolutions and 60 fps need more
            processing power; browser recording may drop frames.
          </p>
          <p role="status" aria-live="polite" className="min-h-5 text-xs text-cyan-100">{status}</p>
        </section>
        <aside aria-label="Scene properties" className="border-t border-white/10 bg-[#09182b] p-4 lg:border-l lg:border-t-0">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-cyan-200">Inspector</h2>
          <label className="mb-3 block text-xs text-slate-400">Scene title
            <input className={field+" mt-1"} value={scene.title} maxLength={160}
              onChange={e=>editScene(s=>({...s,title:e.target.value}))}/>
          </label>
          <NumberControl label="Scene duration (seconds)" value={scene.duration} min={.25} max={180} step={.25}
            onChange={v=>{editScene(s=>({...s,duration:v}));setTime(t=>Math.min(t,total-scene.duration+v));}}/>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["background","background2"] as const).map((key,i)=>
              <label key={key} className="text-[11px] text-slate-400">
                {i?"Bottom color":"Top color"}
                <input type="color" className="mt-1 h-9 w-full cursor-pointer rounded-md"
                  value={scene[key]} onChange={e=>editScene(s=>({...s,[key]:e.target.value}))}/>
              </label>)}
          </div>
          <label className="mt-3 block text-xs text-slate-400">Scene transition
            <select className={field+" mt-1"} value={scene.transition}
              onChange={e=>editScene(s=>({...s,transition:e.target.value==="cut"?"cut":"fade"}))}>
              <option value="fade">Fade in (0.5s)</option><option value="cut">Cut</option>
            </select>
          </label>
          <div className="my-5 h-px bg-white/10"/>
          <h3 className="mb-2 text-xs font-semibold text-cyan-200">Objects · {scene.objects.length}</h3>
          <div className="mb-4 max-h-48 space-y-1 overflow-y-auto">
            {scene.objects.map(o=>(
              <button key={o.id} className={"block w-full rounded-lg px-2 py-2 text-left text-xs "+
                (selectedId===o.id?"bg-cyan-400/20 text-white":"text-slate-300 hover:bg-white/5")}
                onClick={()=>setSelectedId(o.id)}>{o.name}</button>
            ))}
            {scene.objects.length===0&&<p className="text-xs text-slate-500">Add a shape to begin.</p>}
          </div>
          {selected&&pose&&<>
            <label className="block text-xs text-slate-400">Object name
              <input className={field+" mt-1"} maxLength={160} value={selected.name}
                onChange={e=>updateSelected({name:e.target.value})}/>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <NumberControl label="X" value={selected.x} onChange={v=>updateSelected({x:v})}/>
              <NumberControl label="Y" value={selected.y} onChange={v=>updateSelected({y:v})}/>
              <NumberControl label="Width" min={1} value={selected.width} onChange={v=>updateSelected({width:v})}/>
              <NumberControl label="Height" min={1} value={selected.height} onChange={v=>updateSelected({height:v})}/>
              <NumberControl label="Rotation" min={-360} max={360} value={selected.rotation} onChange={v=>updateSelected({rotation:v})}/>
              <NumberControl label="Scale" min={.05} max={10} step={.05} value={selected.scale} onChange={v=>updateSelected({scale:v})}/>
              <NumberControl label="Opacity" min={0} max={1} step={.05} value={selected.opacity} onChange={v=>updateSelected({opacity:v})}/>
              <label className="text-xs text-slate-400">Fill color
                <input type="color" className="mt-1 h-9 w-full" value={selected.fill}
                  onChange={e=>updateSelected({fill:e.target.value})}/>
              </label>
            </div>
            {selected.shape==="text"&&
              <label className="mt-3 block text-xs text-slate-400">Text
                <textarea className={field+" mt-1"} rows={3} maxLength={500}
                  value={selected.text} onChange={e=>updateSelected({text:e.target.value})}/>
              </label>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={button} onClick={()=>{
                const clone={...selected,id:studioId(),name:selected.name+" copy",
                  x:selected.x+25,y:selected.y+25,keyframes:selected.keyframes.map(k=>({...k}))};
                editScene(s=>({...s,objects:[...s.objects,clone]}));setSelectedId(clone.id);
              }}>Duplicate</button>
              <button className={button} onClick={()=>{
                editScene(s=>({...s,objects:s.objects.filter(o=>o.id!==selected.id)}));setSelectedId(null);
              }}>Remove</button>
              <button className={button} onClick={()=>{
                editScene(s=>{
                  const objects=[...s.objects],idx=objects.findIndex(o=>o.id===selected.id);
                  if(idx>=0&&idx<objects.length-1)[objects[idx],objects[idx+1]]=[objects[idx+1],objects[idx]];
                  return {...s,objects};
                });
              }}>Bring forward</button>
            </div>
            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-cyan-200">Keyframes</h3>
                <button className={primary} onClick={addKeyframe}>+ At playhead</button>
              </div>
              <p className="mb-3 text-[11px] text-slate-400">To animate: add a keyframe, adjust its values below, then add another at a later time. Canvas dragging shifts the whole motion path.</p>
              {selected.keyframes.map((k,i)=>
                <div key={i} className="mb-2 rounded-lg border border-white/10 p-2">
                  <div className="flex items-center justify-between">
                    <button className="text-xs font-semibold text-white" onClick={()=>{
                      setPlaying(false);setTime(relativeSceneStart+k.time);
                    }}>{k.time.toFixed(2)}s</button>
                    <button className={button+" !p-1"} onClick={()=>removeKeyframe(i)}>×</button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["x","y","rotation","opacity","scale"] as const).map(key=>
                      <NumberControl key={key} label={key} value={k[key]??selected[key]}
                        min={key==="opacity"?0:key==="scale"?0.05:-5000}
                        max={key==="opacity"?1:key==="scale"?20:5000}
                        step={key==="opacity"||key==="scale"?0.05:1}
                        onChange={v=>updateSelected({keyframes:selected.keyframes.map((f,j)=>
                          j===i?{...f,[key]:v}:f)})}/>
                    )}
                  </div>
                  <select aria-label="Keyframe easing" className={field+" mt-2"}
                    value={k.easing??"easeInOut"} onChange={e=>updateSelected({
                      keyframes:selected.keyframes.map((f,j)=>j===i?{...f,easing:e.target.value==="linear"?"linear":"easeInOut"}:f),
                    })}>
                    <option value="easeInOut">Smooth ease</option><option value="linear">Linear</option>
                  </select>
                </div>
              )}
              {selected.keyframes.length===0&&<p className="text-xs text-slate-500">No keyframes. This object is static.</p>}
            </div>
          </>}
        </aside>
      </div>
    </main>
  );
}
