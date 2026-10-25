"use client";

import { useState } from "react";
import type { PhotosynthesisConcept, PhotosynthesisVisualStory } from "@/lib/photosynthesisDotVisuals";
import {
  DOT_FIDELITY_LEVELS, dotFidelityScenePreview,
  type DotFidelityMode, type DotFidelityView, type Point,
} from "@/lib/dotVisualFidelity";

interface Props { readonly story: PhotosynthesisVisualStory; }

function pathShape(points: readonly Point[], closed:boolean):string {
  if(points.length===0)return "";
  return "M "+points.map(q=>q.x.toFixed(2)+" "+q.y.toFixed(2)).join(" L ")+
    (closed?" Z":"");
}

function FidelityIllustration({
  view,
  bounds,
}: {
  view:DotFidelityView;
  bounds:{minX:number;minY:number;width:number;height:number};
}) {
  const x=bounds.minX-36,y=bounds.minY-36,
    width=bounds.width+72,height=bounds.height+72;
  return (
    <svg role="img"
      aria-label={view.label+" rendered in "+view.mode+" using "+view.dots.length+" visible DOT points"}
      viewBox={x+" "+y+" "+width+" "+height}
      className="aspect-[4/3] w-full rounded-xl border border-emerald-950 bg-[#081b1d]">
      {view.fillRegions.map((region,i) => (
        <path key={"fill-"+i} d={pathShape(region,true)}
          fill={view.color} fillOpacity=".11" stroke="none"/>
      ))}
      {view.strokes.map(s => (
        <path key={s.id} d={pathShape(s.points,s.closed)}
          fill="none" stroke={view.color}
          strokeOpacity={s.role === "detail" ? 0.25 : view.strokeOpacity}
          strokeWidth={s.role==="contour"?1.35:.85}
          strokeLinecap="round" strokeLinejoin="round"/>
      ))}
      {view.dots.map((dot,i)=>(
        <circle key={i} cx={dot.x} cy={dot.y}
          r={dot.role === "fill" ? 0.7 : view.dotRadius * (dot.role === "detail" ? 0.68 : 1)}
          fill={view.color}
          opacity={dot.role === "fill" ? 0.32 : dot.role === "detail" ? 0.65 : 1}/>
      ))}
    </svg>
  );
}

export default function AgFidelityGallery({story}:Props) {
  const [selectedId,setSelectedId]=useState<PhotosynthesisConcept>("leaf");
  const [selectedMode,setSelectedMode]=useState<DotFidelityMode>("dot-illustration");
  const source=story.glyphs.find(g=>g.id===selectedId)!;
  const views=dotFidelityScenePreview(story,selectedId);
  const all=source.dots;
  const xs=all.map(p=>p.x), ys=all.map(p=>p.y);
  const bounds={
    minX:Math.min(...xs),minY:Math.min(...ys),
    width:Math.max(...xs)-Math.min(...xs),
    height:Math.max(...ys)-Math.min(...ys),
  };
  // Always show each mode in the exact same frame; no misleading scale change.
  const selectedView=views.find(v=>v.mode===selectedMode)!;
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-emerald-900/60 bg-[#0b2023] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
              Select a semantic DOT object
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              One object, three visual fidelity levels
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              At normal distance the silhouette should read immediately.
              Up close you should recognize the dots that construct it.
              Change the object to compare the exact same three styles.
            </p>
          </div>
          <span className="rounded-full border border-emerald-700 bg-emerald-950 px-3 py-2 text-xs text-emerald-200">
            Read-only · Offline
          </span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2" aria-label="Select a DOT illustration object">
          {story.glyphs.map(glyph=>(
            <button key={glyph.id} type="button"
              onClick={()=>setSelectedId(glyph.id)}
              aria-pressed={selectedId===glyph.id}
              className={"rounded-xl border px-3 py-2 text-sm font-medium " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                (selectedId===glyph.id
                  ? "border-emerald-400 bg-emerald-900/60 text-white"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-600")}>
              {glyph.label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3"
        aria-label={"Fidelity comparison for "+source.label}>
        {DOT_FIDELITY_LEVELS.map((level,i)=>{
          const view=views[i],selected=selectedMode===level.mode;
          return (
            <article key={level.mode}
              className={"min-w-0 rounded-2xl border p-4 sm:p-5 " +
                (selected?"border-emerald-400 bg-[#0e2a2a]":"border-slate-800 bg-[#0d1920]")}>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Level {i+1}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-white">
                    {level.title}
                  </h3>
                </div>
                <span className="rounded-lg bg-slate-900 px-2 py-1 font-mono text-xs text-slate-300">
                  {view.dots.length} dots
                </span>
              </div>
              <FidelityIllustration view={view} bounds={bounds}/>
              <p className="mt-4 text-sm leading-6 text-slate-200">
                {level.purpose}
              </p>
              <p className="mt-1 text-xs text-slate-400">{level.density}</p>
              <button type="button" onClick={()=>setSelectedMode(level.mode)}
                aria-pressed={selected}
                className={"mt-4 w-full rounded-xl border px-4 py-2.5 text-sm font-semibold " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (selected?"border-emerald-300 bg-emerald-400 text-emerald-950"
                    :"border-slate-600 bg-slate-950 text-white hover:border-emerald-500")}>
                {selected?"Selected for focus":"Use for focus"}
              </button>
            </article>
          );
        })}
      </section>

      <section aria-live="polite"
        className="grid gap-5 rounded-2xl border border-emerald-900/60 bg-[#0b2023] p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
            Current focus style
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            {source.label} · {DOT_FIDELITY_LEVELS.find(l=>l.mode===selectedMode)?.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            The geometry is deterministic and remains composed of explicit DOT points.
            Only recognized contour paths receive subtle connecting strokes.
            Decorative detail increases selectively—never just everywhere.
          </p>
          <p className="mt-3 text-sm text-emerald-200">
            {selectedView.dots.length} DOT points · {selectedView.strokes.length} separately
            authored paths · {selectedView.fillRegions.length} subtle fill regions
          </p>
          <div className="mt-5 rounded-xl border border-slate-700/60 bg-slate-950/70 p-4">
            <h3 className="font-semibold text-white">Proposed DOT learning behavior</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Overview shows a recognizable silhouette, Focus uses a crisp dot-stroke
              object, and Deep Inspect reveals structured details and smaller dots.
              Those automatic transitions are a future integration; this preview
              compares the styles without modifying the accepted camera engine.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#071719] p-4">
          <h3 className="text-sm font-semibold text-white">DOT structure remains visible</h3>
          <div className="mt-3 flex items-center justify-center gap-3 rounded-xl bg-[#0b2724] p-7">
            {[2.8,2.2,1.65,1.2,.8].map((radius,i)=>(
              <span key={i} className="inline-block rounded-full bg-emerald-400"
                style={{width:radius*10,height:radius*10}}/>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-400">
            The same dot-based scene data can be rendered differently at overview,
            normal focus, or deep-inspection scale. No raster image and no AI
            reconstruction are involved in this milestone.
          </p>
        </div>
      </section>
    </div>
  );
}
