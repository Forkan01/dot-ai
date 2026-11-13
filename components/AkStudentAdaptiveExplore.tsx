"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import StudentNavigation from "@/components/StudentNavigation";
// The learner also mounts from DOT Alive, not only the /explore route.
import "@/app/explore/ak-explore.css";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import {
  prepareAjDotSource, compileAjDotProfile, AJ_DEVICE_PRESETS,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import {
  prepareAiFidelityBundle, aiChangeFocus, aiInitialFocus,
  aiCameraForFocus, aiModeForFocus, aiPartHitBox, aiSelectedPart,
  type AiFocusAction,
} from "@/lib/cameraAwareDotFidelity";
import type { Point } from "@/lib/dotVisualFidelity";

type DeviceChoice = AjDeviceProfile | "auto";
type Phase = "overview" | "focus" | "deep";
const STEPS: readonly {readonly phase:Phase; readonly label:string}[] = [
  {phase:"overview",label:"Overview"},
  {phase:"focus",label:"Object focus"},
  {phase:"deep",label:"Look closer"},
];

function viewportProfile():AjDeviceProfile {
  if (window.matchMedia("(max-width: 620px)").matches) return "mobile";
  if (window.matchMedia("(min-width: 1150px)").matches) return "desktop";
  return "balanced";
}
function subscribeViewport(onChange:()=>void):()=>void {
  const mobile = window.matchMedia("(max-width: 620px)");
  const desktop = window.matchMedia("(min-width: 1150px)");
  mobile.addEventListener("change",onChange);
  desktop.addEventListener("change",onChange);
  return ()=>{
    mobile.removeEventListener("change",onChange);
    desktop.removeEventListener("change",onChange);
  };
}
function serverProfile():AjDeviceProfile {return "balanced";}

function pathD(points:readonly Point[],closed:boolean):string {
  if (points.length<2) return "";
  return "M "+points.map(p=>p.x.toFixed(2)+" "+p.y.toFixed(2))
    .join(" L ")+(closed?" Z":"");
}

/**
 * AK is an opt-in student Explore experience at /explore?experience=adaptive.
 * Unlike AJ's development lab it is a learner-oriented, minimal page.
 * It shares AG/AH/AI/AJ pure geometry and teaching data. It does not edit
 * existing lessons, inspect a vault, save scenes or dispatch provider calls.
 */
export default function AkStudentAdaptiveExplore({
  embedded = false,
}: { readonly embedded?: boolean } = {}) {
  const [recipeId,setRecipeId]=useState("learning-rocket");
  const [focus,setFocus]=useState(aiInitialFocus);
  const [deviceChoice,setDeviceChoice]=useState<DeviceChoice>("auto");
  const matchedProfile=useSyncExternalStore(
    subscribeViewport,viewportProfile,serverProfile
  );
  const profile=deviceChoice==="auto"?matchedProfile:deviceChoice;

  const recipe=useMemo(()=>ahRecipeById(recipeId),[recipeId]);
  const ajSource=useMemo(()=>prepareAjDotSource(recipe),[recipe]);
  const optimized=useMemo(
    ()=>compileAjDotProfile(ajSource,profile),[ajSource,profile]
  );
  const cameraBundle=useMemo(
    ()=>prepareAiFidelityBundle(recipe),[recipe]
  );
  const mode=aiModeForFocus(focus);
  const visual=optimized.views[mode];
  const camera=aiCameraForFocus(cameraBundle,focus);
  const selected=aiSelectedPart(cameraBundle,focus);

  const act=(action:AiFocusAction)=>{
    setFocus(previous=>aiChangeFocus(cameraBundle,previous,action));
  };
  const switchRecipe=(next:string)=>{
    // Navigation is limited to the fixed, curated AH recipe identities.
    if (!AH_SEMANTIC_RECIPE_CATALOG.some(r=>r.id===next))return;
    setRecipeId(next);
    setFocus(aiInitialFocus());
  };
  const select=(id:string)=>act({type:"select",partId:id});
  const onKey=(event:KeyboardEvent<SVGGElement>,id:string)=>{
    if (event.key==="Enter"||event.key===" "){
      event.preventDefault();
      select(id);
    }
  };
  const detailedPart=cameraBundle.views["dot-illustration"].parts
    .find(part=>part.id===focus.selectedPartId);
  const glowPaths=detailedPart?.strokes.filter(p=>p.role==="contour")??[];
  const selectPhase=(phase:Phase)=>{
    act(phase==="overview"?{type:"overview"}:
      phase==="focus"?{type:"focus"}:{type:"deepen"});
  };
  return (
    <main aria-label="DOT adaptive Explore learning experience"
      className="ak-explore min-h-[100dvh] bg-[#07101e] text-white">
      {!embedded && <StudentNavigation active="explore"/>}
      <div className={embedded
        ? "mx-auto max-w-7xl px-4 pb-10 pt-20 sm:px-6"
        : "mx-auto max-w-7xl px-4 pb-10 pt-5 sm:px-6"}>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-cyan-300">
              Explore · Adaptive DOT illustration
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Explore an object, one detail at a time.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Built from real DOT points and named parts. Choose an object,
              select one part, then look closer to reveal more detail.
            </p>
          </div>
          {!embedded && (
            <Link href="/explore"
              className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
              Classic Explore lessons
            </Link>
          )}
        </div>

        <nav aria-label="Choose learning object"
          className="mb-5 flex flex-wrap gap-2">
          {AH_SEMANTIC_RECIPE_CATALOG.map(item=>(
            <button key={item.id} type="button"
              aria-pressed={recipeId===item.id}
              onClick={()=>switchRecipe(item.id)}
              className={"rounded-full border px-4 py-2.5 text-sm font-medium " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                (recipeId===item.id
                  ? "border-cyan-300/70 bg-cyan-800/40 text-white"
                  : "border-white/15 bg-[#101e31] text-slate-300 hover:border-cyan-400/40")}>
              {item.label}
            </button>
          ))}
        </nav>

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]"
          aria-label="Adaptive DOT concept exploration">
          <div className="min-w-0 rounded-3xl border border-white/10 bg-[#0b1b2a] p-3 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {focus.phase==="deep"?"Deep inspection":
                    focus.phase==="focus"?"Object focus":"Whole-object overview"}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-white">{recipe.label}</h2>
              </div>
              <p className="rounded-lg border border-white/15 px-3 py-2 font-mono text-xs text-cyan-100"
                data-ak-count={visual.dotCount}>
                {visual.dotCount} dots · {camera.zoom.toFixed(2)}×
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#06151c]">
              <svg className="block aspect-[4/3] w-full" role="group"
                viewBox={"0 0 "+recipe.viewport.width+" "+recipe.viewport.height}
                aria-label={"Interactive DOT illustration: "+recipe.label}>
                <g className="ak-camera-world"
                  data-ak-camera={focus.phase}
                  style={{transform:"translate("+camera.x+"px,"+camera.y+
                    "px) scale("+camera.zoom+")",transformOrigin:"0px 0px"}}>
                  <g data-ak-tier={mode} aria-hidden="true" pointerEvents="none">
                    {visual.parts.map(part=>(
                      <g key={part.id}
                        opacity={selected && selected.id !== part.id ? 0.46 : 1}>
                        {part.fillRegions.map((region,i)=>(
                          <path key={"fill-"+i} d={pathD(region,true)}
                            fill={part.color} fillOpacity=".10"/>
                        ))}
                        {part.strokes.map(path=>(
                          <path key={path.id}
                            d={pathD(path.points,path.closed)}
                            fill="none" stroke={path.color}
                            strokeOpacity={visual.strokeOpacity*
                              (path.role === "detail" ? 0.65 : 1)}
                            strokeWidth={path.role === "contour" ? 1.2 : 0.8}
                            strokeLinejoin="round" strokeLinecap="round"/>
                        ))}
                        {part.dots.map((dot,i)=>(
                          <circle key={i} cx={dot.x} cy={dot.y}
                            r={dot.role === "fill" ? 0.7 : visual.dotRadius}
                            fill={part.color}
                            opacity={dot.role === "fill" ? 0.32 : 1}/>
                        ))}
                      </g>
                    ))}
                  </g>
                  {detailedPart&&glowPaths.length>0&&(
                    <g aria-hidden="true" pointerEvents="none"
                      className="ak-contour-focus" data-ak-contour={detailedPart.id}>
                      {glowPaths.map(path=>(
                        <path key={path.id}
                          d={pathD(path.points,path.closed)}
                          fill="none" stroke={detailedPart.color}
                          strokeWidth={3} strokeOpacity=".37"
                          strokeLinejoin="round" strokeLinecap="round"/>
                      ))}
                    </g>
                  )}
                  <g aria-label="Selectable DOT parts">
                    {cameraBundle.views["dot-illustration"].parts.map(part=>{
                      const box=aiPartHitBox(part);
                      return (
                        <g key={part.id} role="button" tabIndex={0}
                          className="ak-part-target cursor-pointer outline-none"
                          data-ak-part={part.id}
                          aria-label={"Focus "+part.label}
                          aria-pressed={focus.selectedPartId===part.id}
                          onClick={()=>select(part.id)}
                          onKeyDown={event=>onKey(event,part.id)}>
                          <rect x={box.x} y={box.y} width={box.width}
                            height={box.height} rx={6}
                            stroke="transparent" fill="transparent"/>
                        </g>
                      );
                    })}
                  </g>
                </g>
              </svg>
            </div>

            <div role="group" aria-label="Explore depth"
              className="mt-4 grid grid-cols-3 gap-2">
              {STEPS.map(step=>(
                <button key={step.phase} type="button"
                  aria-pressed={focus.phase===step.phase}
                  disabled={step.phase!=="overview"&&!selected}
                  onClick={()=>selectPhase(step.phase)}
                  className={"rounded-xl border px-3 py-3 text-left text-xs font-semibold sm:text-sm " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                    "disabled:cursor-not-allowed disabled:opacity-40 " +
                    (focus.phase===step.phase
                      ? "border-cyan-300/60 bg-cyan-900/40 text-white"
                      : "border-white/15 bg-[#0c1726] text-slate-300 hover:border-cyan-400/50")}>
                  {step.label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Select a part by name">
              {recipe.parts.map(part=>(
                <button key={part.id} type="button"
                  aria-pressed={selected?.id===part.id}
                  onClick={()=>select(part.id)}
                  className={"rounded-full border px-3 py-2 text-xs font-medium " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                    (selected?.id===part.id
                      ? "border-cyan-300/70 bg-cyan-900/40 text-white"
                      : "border-white/15 bg-[#0b1929] text-slate-300")}>
                  {part.label}
                </button>
              ))}
            </div>
          </div>

          <aside aria-label="DOT object inspector" aria-live="polite"
            className="min-w-0 rounded-3xl border border-white/10 bg-[#112337] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[.14em] text-cyan-300">
              Learn about this object
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {selected?.label??"Choose a part"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              {selected?.meaning??recipe.description}
            </p>
            <p className="mt-5 text-sm leading-6 text-cyan-100">
              {focus.phase==="overview"
                ? "Select a colored DOT part to examine its shape."
                : focus.phase==="focus"
                  ? "The camera is centered on your selection. Look closer to see more DOT detail."
                  : "These finer DOTs reveal authored structure; this is an illustrative diagram, not an anatomical or physical simulation."}
            </p>

            <div className="mt-5 flex flex-col gap-2">
              {selected&&focus.phase!=="deep"&&(
                <button type="button" onClick={()=>act({type:"deepen"})}
                  className="rounded-xl bg-cyan-400 px-4 py-3 text-left text-sm font-semibold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Look closer
                </button>
              )}
              {selected&&focus.phase==="deep"&&(
                <button type="button" onClick={()=>act({type:"focus"})}
                  className="rounded-xl border border-cyan-400/60 px-4 py-3 text-left text-sm text-white hover:bg-cyan-900/30">
                  Back to object focus
                </button>
              )}
              {selected&&(
                <button type="button" onClick={()=>act({type:"overview"})}
                  className="rounded-xl border border-white/20 px-4 py-3 text-left text-sm text-white hover:border-cyan-400/50">
                  Return to overview
                </button>
              )}
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Display detail
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-300">
                {visual.dotCount} of {optimized.maximumDots} point budget · {AJ_DEVICE_PRESETS[profile].label}
              </p>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Display detail preset">
                {(["auto","desktop","balanced","mobile"] as const).map(choice=>(
                  <button type="button" key={choice}
                    onClick={()=>setDeviceChoice(choice)}
                    aria-pressed={deviceChoice===choice}
                    className={"rounded-full border px-3 py-1.5 text-xs " +
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                      (deviceChoice===choice
                        ? "border-cyan-300/70 bg-cyan-900/40 text-white"
                        : "border-white/15 text-slate-300")}>
                    {choice==="auto"?"Auto":AJ_DEVICE_PRESETS[choice].label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-400">
                Display quality is adjusted for viewport width, not measured device speed.
                Nothing is saved or sent to Gemini.
              </p>
            </div>
          </aside>
        </section>

        <p className="mt-4 text-xs leading-5 text-slate-400">
          {embedded
            ? "Choose an object above to inspect its DOT structure. Use Aquarium to return to the main learning canvas."
            : "This opt-in Explore experience uses four curated visual recipes. The original Sun/Earth and circuit lessons remain available in Classic Explore."}
        </p>
      </div>
    </main>
  );
}
