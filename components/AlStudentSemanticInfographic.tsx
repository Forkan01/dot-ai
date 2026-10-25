"use client";

import {useMemo,useState,useSyncExternalStore} from "react";
import Link from "next/link";
import StudentNavigation from "@/components/StudentNavigation";
import {AH_SEMANTIC_RECIPE_CATALOG} from "@/lib/semanticDotRecipeCatalog";
import {compileAlInfographicTour,AL_TOUR_IDS} from "@/lib/semanticInfographicTours";
import {
  prepareAjDotSource,compileAjDotProfile,AJ_DEVICE_PRESETS,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import {
  resolveInfographicTheme,
  type InfographicThemeId,
} from "@/lib/infographicThemes";
import type {DotFidelityMode,Point} from "@/lib/dotVisualFidelity";
import {resolveInfographicTypography} from "@/lib/infographicTypography";

const THEMES:readonly InfographicThemeId[]=[
  "midnight","paper","high-contrast",
];

function currentProfile():AjDeviceProfile {
  if(window.matchMedia("(max-width: 620px)").matches)return "mobile";
  if(window.matchMedia("(min-width: 1150px)").matches)return "desktop";
  return "balanced";
}
function subscribeProfile(change:()=>void):()=>void {
  const mobile=window.matchMedia("(max-width: 620px)");
  const desktop=window.matchMedia("(min-width: 1150px)");
  mobile.addEventListener("change",change);
  desktop.addEventListener("change",change);
  return ()=>{
    mobile.removeEventListener("change",change);
    desktop.removeEventListener("change",change);
  };
}
function initialProfile():AjDeviceProfile{return "balanced";}

function svgPath(points:readonly Point[],closed:boolean):string {
  if(points.length<2)return "";
  return "M "+points.map(p=>p.x.toFixed(2)+" "+p.y.toFixed(2))
    .join(" L ")+(closed?" Z":"");
}

/** Opt-in student infographic route: validated T24 overlay + AH semantic
 * parts + AJ point budgets + existing T24 theme tokens. Nothing persisted. */
export default function AlStudentSemanticInfographic(){
  const [topic,setTopic]=useState(AL_TOUR_IDS[0]);
  const [stage,setStage]=useState(0);
  const [themeId,setThemeId]=useState<InfographicThemeId>("midnight");
  const [fidelity,setFidelity]=useState<DotFidelityMode>("dot-illustration");
  const viewport=useSyncExternalStore(
    subscribeProfile,currentProfile,initialProfile
  );
  const [profileChoice,setProfileChoice]=useState<AjDeviceProfile|"auto">("auto");
  const profile=profileChoice==="auto"?viewport:profileChoice;
  const lesson=useMemo(()=>compileAlInfographicTour(topic),[topic]);
  const source=useMemo(()=>prepareAjDotSource(lesson.recipe),[lesson.recipe]);
  const view=useMemo(
    ()=>compileAjDotProfile(source,profile).views[fidelity],
    [source,profile,fidelity]
  );
  const tokens=useMemo(()=>resolveInfographicTheme(themeId),[themeId]);
  const selected=lesson.steps[stage];
  // Reuse the actual T24 typographic scale, with a conservative profile
  // projection rather than guessing current DOM measurements in SSR.
  const projectedWidth=profile==="mobile"?390:profile==="balanced"?720:1100;
  const titleType=resolveInfographicTypography("heading",projectedWidth,780);
  const bodyType=resolveInfographicTypography("body",projectedWidth,780);
  const switchTopic=(id:string)=>{
    if(!AL_TOUR_IDS.includes(id))return;
    setTopic(id);
    setStage(0);
  };
  const move=(direction:-1|1)=>{
    setStage(previous=>Math.max(0,Math.min(
      lesson.steps.length-1,previous+direction
    )));
  };

  return (
    <main className="al-infographic min-h-[100dvh]"
      style={{backgroundColor:tokens.surface,color:tokens.body}}
      aria-label="DOT semantic infographic experience">
      <StudentNavigation active="infographic"/>
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.17em]"
              style={{color:tokens.linkStroke}}>
              Infographic · Visual learning
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight"
              style={{color:tokens.heading}}>
              One illustration, a connected explanation.
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6">
              Choose an object and follow its named parts. The illustration
              and learning steps stay connected without editing your scenes.
            </p>
          </div>
          <Link href="/infographic"
            className="rounded-xl border px-4 py-2.5 text-sm font-semibold al-focus"
            style={{borderColor:tokens.linkStroke,color:tokens.heading}}>
            Classic Infographic
          </Link>
        </div>

        <nav aria-label="Choose infographic topic"
          className="mt-6 flex flex-wrap gap-2">
          {AH_SEMANTIC_RECIPE_CATALOG.map(item=>(
            <button type="button" key={item.id}
              onClick={()=>switchTopic(item.id)}
              aria-pressed={topic===item.id}
              className="rounded-full border px-4 py-2 text-sm font-semibold al-focus"
              style={{
                backgroundColor:topic===item.id?tokens.panelFill:tokens.surface,
                borderColor:topic===item.id?tokens.linkStroke:tokens.panelFill,
                color:tokens.heading,
              }}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Infographic theme"
            className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase">Theme</span>
            {THEMES.map(id=>{
              const label=resolveInfographicTheme(id).label;
              return (
                <button type="button" key={id}
                  aria-pressed={themeId===id}
                  onClick={()=>setThemeId(id)}
                  className="rounded-lg border px-3 py-2 text-xs font-semibold al-focus"
                  style={{
                    color:tokens.heading,
                    borderColor:themeId===id?tokens.linkStroke:tokens.panelFill,
                    backgroundColor:themeId===id?tokens.panelFill:tokens.surface,
                  }}>
                  {label}
                </button>
              );
            })}
          </div>
          <div role="group" aria-label="DOT illustration detail"
            className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase">Dots</span>
            {(["dot-stroke","dot-illustration"] as const).map(mode=>(
              <button key={mode} type="button"
                aria-pressed={fidelity===mode}
                onClick={()=>setFidelity(mode)}
                className="rounded-lg border px-3 py-2 text-xs font-semibold al-focus"
                style={{
                  color:tokens.heading,
                  borderColor:fidelity===mode?tokens.linkStroke:tokens.panelFill,
                  backgroundColor:fidelity===mode?tokens.panelFill:tokens.surface,
                }}>
                {mode==="dot-stroke"?"Outline":"Detailed"}
              </button>
            ))}
          </div>
        </div>

        <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(300px,0.88fr)]"
          aria-label="Infographic illustration and guided learning path">
          <div className="min-w-0 rounded-3xl border p-4 sm:p-6"
            style={{borderColor:tokens.linkStroke,backgroundColor:tokens.panelFill}}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold"
                  style={{color:tokens.heading,fontSize:titleType.fontSizePx,
                    lineHeight:`${titleType.lineHeightPx}px`}}>{lesson.title}</h2>
                <p className="mt-1 text-sm">{lesson.subtitle}</p>
              </div>
              <span data-al-dots={view.dotCount}
                className="rounded-lg border px-3 py-2 font-mono text-xs"
                style={{borderColor:tokens.linkStroke,color:tokens.heading}}>
                {view.dotCount} DOT points
              </span>
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl bg-[#061418]">
              <svg role="img"
                className="block aspect-[4/3] w-full"
                viewBox={"0 0 "+lesson.recipe.viewport.width+
                  " "+lesson.recipe.viewport.height}
                aria-label={lesson.recipe.label+" DOT illustration; highlighted "+
                  lesson.recipe.parts.find(p=>p.id===selected.objectPartId)?.label}>
                {view.parts.map(part=>{
                  const active=part.id===selected.objectPartId;
                  return (
                    <g key={part.id} data-al-part={part.id}
                      opacity={active?1:.57}>
                      {part.fillRegions.map((region,index)=>(
                        <path key={"fill-"+index}
                          d={svgPath(region,true)}
                          fill={part.color} fillOpacity=".10"/>
                      ))}
                      {part.strokes.map(path=>(
                        <path key={path.id}
                          d={svgPath(path.points,path.closed)}
                          fill="none" stroke={part.color}
                          strokeOpacity={view.strokeOpacity*
                            (path.role === "detail" ? 0.7 : 1)}
                          strokeWidth={path.role === "contour" ? 1.2 : 0.85}
                          strokeLinejoin="round" strokeLinecap="round"/>
                      ))}
                      {part.dots.map((dot,index)=>(
                        <circle key={index}
                          cx={dot.x} cy={dot.y}
                          r={dot.role === "fill" ? 0.7 : view.dotRadius}
                          fill={part.color}
                          opacity={dot.role === "fill" ? 0.36 : 1}/>
                      ))}
                    </g>
                  );
                })}
                {view.parts.filter(p=>p.id===selected.objectPartId)
                  .flatMap(part=>part.strokes
                    .filter(path=>path.role==="contour")
                    .map(path=>(
                      <path key={"focus-"+path.id}
                        className="al-contour-focus"
                        d={svgPath(path.points,path.closed)}
                        fill="none" stroke={part.color}
                        strokeWidth="2.7" strokeOpacity=".35"
                        strokeLinecap="round" strokeLinejoin="round"/>
                    )))}
              </svg>
            </div>
            <div className="mt-4 rounded-xl p-4"
              style={{backgroundColor:tokens.surface}}>
              <p className="text-xs font-semibold uppercase tracking-wider"
                style={{color:tokens.linkStroke}}>
                Part {selected.number} of {lesson.steps.length} · Highlighted
              </p>
              <h3 className="mt-1 text-lg font-semibold"
                style={{color:tokens.heading}}>{selected.title}</h3>
              <p className="mt-2" style={{fontSize:bodyType.fontSizePx,
                lineHeight:`${bodyType.lineHeightPx}px`}}>{selected.description}</p>
              <p className="mt-3 text-sm font-medium"
                style={{color:tokens.heading}}>{selected.prompt}</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div aria-label="Infographic steps navigation"
                className="flex flex-wrap gap-2">
                <button type="button" onClick={()=>move(-1)}
                  disabled={stage===0}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40 al-focus"
                  style={{borderColor:tokens.linkStroke,color:tokens.heading}}>
                  Previous
                </button>
                <button type="button" onClick={()=>move(1)}
                  disabled={stage===lesson.steps.length-1}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40 al-focus"
                  style={{borderColor:tokens.linkStroke,color:tokens.heading}}>
                  Next part
                </button>
              </div>
              <span className="text-xs">{view.dotCount} / {AJ_DEVICE_PRESETS[profile].budget} point budget</span>
            </div>
            <div role="group" aria-label="Display quality preset"
              className="mt-4 flex flex-wrap gap-2">
              {(["auto","desktop","balanced","mobile"] as const).map(choice=>(
                <button type="button" key={choice}
                  aria-pressed={profileChoice===choice}
                  onClick={()=>setProfileChoice(choice)}
                  className="rounded-lg border px-3 py-1.5 text-xs al-focus"
                  style={{
                    borderColor:profileChoice===choice
                      ?tokens.linkStroke:tokens.panelFill,
                    color:tokens.heading,
                  }}>
                  {choice==="auto"?"Auto":AJ_DEVICE_PRESETS[choice].label}
                </button>
              ))}
            </div>
          </div>

          <aside className="min-w-0 rounded-3xl border p-4 sm:p-6"
            style={{borderColor:tokens.linkStroke,backgroundColor:tokens.panelFill}}
            aria-label="Guided infographic steps">
            <p className="text-xs font-semibold uppercase tracking-wider"
              style={{color:tokens.linkStroke}}>Guided learning path</p>
            <h2 className="mt-1 text-lg font-semibold"
              style={{color:tokens.heading}}>{lesson.learningGoal}</h2>
            <p className="mt-2 text-xs leading-5">
              Follow the sequence of explanations, not a physical cause-and-effect process.
            </p>
            <ol className="mt-5 space-y-3" aria-label="Infographic tour steps">
              {lesson.steps.map(step=>{
                const current=stage===step.number-1;
                return (
                  <li key={step.id}>
                    <button type="button"
                      onClick={()=>setStage(step.number-1)}
                      aria-current={current?"step":undefined}
                      className="al-step w-full rounded-xl border p-4 text-left al-focus"
                      style={{
                        backgroundColor:current?tokens.surface:tokens.panelFill,
                        borderColor:current?tokens.linkStroke:tokens.surface,
                        color:tokens.body,
                      }}>
                      <span className="block text-xs font-semibold uppercase tracking-wider"
                        style={{color:tokens.linkStroke}}>
                        Step {step.number} of {lesson.steps.length}
                      </span>
                      <span className="mt-1 block text-base font-semibold"
                        style={{color:tokens.heading}}>{step.title}</span>
                      <span className="mt-2 block text-sm leading-6">
                        {step.description}
                      </span>
                    </button>
                    {step.number<lesson.steps.length&&(
                      <div className="ml-6 py-1 text-sm" aria-hidden="true"
                        style={{color:tokens.linkStroke}}>↓</div>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-5 text-xs leading-5">
              These curated symbols are simplified visual explanations—not
              scale models or scientific simulations. The original infographic
              editor and saved projects remain untouched.
            </p>
          </aside>
        </section>
      </div>
    </main>
  );
}
