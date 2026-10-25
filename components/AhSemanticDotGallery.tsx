"use client";

import { useMemo, useState } from "react";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import {
  compileAhSemanticRecipe,
  type AhCompiledPath, type AhCompiledRecipe,
} from "@/lib/semanticDotRecipes";
import type { DotFidelityMode, Point } from "@/lib/dotVisualFidelity";

const MODES: readonly {
  readonly id: DotFidelityMode;
  readonly label: string;
  readonly description: string;
}[]=[
  {id:"skeleton",label:"Dot Skeleton",description:"Sparse construction points"},
  {id:"dot-stroke",label:"Dot Stroke",description:"Clean connected contours"},
  {id:"dot-illustration",label:"Dot Illustration",description:"Detailed semantic parts"},
];

function svgPath(points:readonly Point[],closed:boolean):string {
  if(points.length<2)return "";
  return "M "+points.map(q=>q.x.toFixed(2)+" "+q.y.toFixed(2))
    .join(" L ")+(closed?" Z":"");
}
function renderStroke(path:AhCompiledPath,opacity:number) {
  return (
    <path key={path.id} d={svgPath(path.points,path.closed)}
      fill="none" stroke={path.color} strokeOpacity={opacity}
      strokeWidth={path.role==="contour"?1.25:.8}
      strokeLinejoin="round" strokeLinecap="round" pointerEvents="none"/>
  );
}

export default function AhSemanticDotGallery() {
  const [recipeId,setRecipeId]=useState("learning-rocket");
  const [mode,setMode]=useState<DotFidelityMode>("dot-illustration");
  const [partId,setPartId]=useState<string|null>(null);
  const selected=useMemo(()=>ahRecipeById(recipeId),[recipeId]);
  const compiled=useMemo(
    ()=>compileAhSemanticRecipe(selected,mode),
    [selected,mode]
  );
  const inspected=compiled.parts.find(x=>x.id===partId);
  const selectRecipe=(id:string)=>{
    setRecipeId(id);
    setPartId(null);
  };
  const detailsText=inspected
    ? inspected.meaning
    : "Select a named part in the illustration or the inspector list to learn how this recipe is organized.";

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-emerald-900/60 bg-[#102428] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
              Semantic object recipes
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              One renderer. Four kinds of object.
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Every illustration is assembled from the same validated vocabulary
              of independent contours, Bézier curves, ellipses, internal
              structures and DOT particles.
            </p>
          </div>
          <span className="rounded-full border border-emerald-700 bg-emerald-950 px-3 py-2 text-xs text-emerald-200">
            Read-only · No live AI
          </span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Choose an educational object">
          {AH_SEMANTIC_RECIPE_CATALOG.map(item=>(
            <button type="button" key={item.id}
              aria-pressed={recipeId===item.id}
              onClick={()=>selectRecipe(item.id)}
              className={"rounded-xl border px-4 py-3 text-left " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                (recipeId===item.id
                  ? "border-emerald-400 bg-emerald-900/50 text-white"
                  : "border-slate-700 bg-[#07181b] text-slate-300 hover:border-emerald-600")}>
              <span className="text-xs uppercase tracking-wide text-emerald-300">
                {item.category}
              </span>
              <span className="mt-1 block font-semibold">{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 rounded-3xl border border-emerald-900/50 bg-[#08191d] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                DOT semantic illustration
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                {compiled.label}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                {compiled.description}
              </p>
            </div>
            <span className="rounded-lg border border-slate-700 px-3 py-2 font-mono text-xs text-emerald-200">
              {compiled.dotCount.toLocaleString("en-US")} dots
            </span>
          </div>
          <svg role="img"
            aria-label={compiled.label+" in "+mode+" mode, with "+compiled.parts.length+" named semantic parts"}
            viewBox={"0 0 "+compiled.viewport.width+" "+compiled.viewport.height}
            className="mt-5 aspect-[4/3] w-full rounded-2xl border border-emerald-950 bg-[#061416]">
            {compiled.parts.map(part=>{
              const faded=partId!==null&&partId!==part.id;
              const opacity = faded ? 0.18 : 1;
              return (
                <g key={part.id} data-ah-part={part.id}
                  opacity={opacity}
                  className="cursor-pointer outline-none"
                  role="button" tabIndex={0}
                  aria-label={"Inspect "+part.label}
                  aria-pressed={part.id===partId}
                  onClick={()=>setPartId(part.id)}
                  onKeyDown={e=>{
                    if(e.key==="Enter"||e.key===" ") {
                      e.preventDefault();
                      setPartId(part.id);
                    }
                  }}>
                  {part.fillRegions.map((region,i)=>(
                    <path key={"region-"+i}
                      d={svgPath(region,true)} fill={part.color}
                      fillOpacity=".11" stroke="none"
                      pointerEvents="none"/>
                  ))}
                  {part.strokes.map(stroke=>renderStroke(
                    stroke, compiled.strokeOpacity *
                    (stroke.role === "detail" ? 0.65 : 1)
                  ))}
                  {part.dots.map((dot,i)=>(
                    <circle key={i} cx={dot.x} cy={dot.y}
                      r={dot.role === "fill" ? 0.75 : compiled.dotRadius}
                      fill={part.color}
                      opacity={dot.role === "fill" ? 0.34 : dot.role === "detail" ? 0.64 : 1}/>
                  ))}
                </g>
              );
            })}
          </svg>
          <div className="mt-4 grid gap-2 sm:grid-cols-3"
            aria-label="Choose fidelity level">
            {MODES.map(item=>(
              <button key={item.id} type="button"
                aria-pressed={mode===item.id}
                onClick={()=>setMode(item.id)}
                className={"rounded-xl border p-3 text-left " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (mode===item.id
                    ? "border-emerald-400 bg-emerald-900/60 text-white"
                    : "border-slate-700 bg-[#061416] text-slate-300 hover:border-emerald-700")}>
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="mt-1 block text-xs opacity-70">{item.description}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-400">
            Visual symbols are illustrative rather than scale-accurate engineering,
            botanical, astronomical or computational simulations.
          </p>
        </div>

        <aside aria-label="Semantic object inspector" aria-live="polite"
          className="min-w-0 rounded-3xl border border-emerald-900/50 bg-[#0e2527] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
            Inspect semantic parts
          </p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            {inspected?.label??"Select a part"}
          </h3>
          <p className="mt-3 text-sm leading-6 text-slate-200">
            {detailsText}
          </p>
          <div className="mt-5 flex flex-col gap-2">
            {compiled.parts.map(part=>(
              <button key={part.id} type="button"
                aria-pressed={partId===part.id}
                onClick={()=>setPartId(part.id)}
                className={"rounded-xl border p-3 text-left " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (part.id===partId
                    ? "border-emerald-400 bg-emerald-900/45"
                    : "border-slate-700 bg-[#07191d] hover:border-emerald-600")}>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{background:part.color}}/>
                  <span className="text-sm font-semibold text-white">{part.label}</span>
                </span>
                <span className="mt-1 block pl-4 text-xs text-slate-400">
                  {part.dots.length} dots · {part.strokes.length} visible paths
                </span>
              </button>
            ))}
          </div>
          {partId!==null&&(
            <button type="button" onClick={()=>setPartId(null)}
              className="mt-5 rounded-xl border border-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900/60">
              Show all parts
            </button>
          )}
          <p className="mt-6 text-xs leading-5 text-slate-400">
            Every part has a stable ID and authored geometry. Selection changes
            this preview only; no saved DOT scene or API request is involved.
          </p>
        </aside>
      </section>
    </div>
  );
}
