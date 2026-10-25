"use client";

import {useMemo,useState} from "react";
import Link from "next/link";
import StudentNavigation from "@/components/StudentNavigation";
import {
  buildAmPlannerRequest,
  parseAmVisualPlanJson,
  type AmValidatedProposal,
} from "@/lib/safeVisualPlanning";
import {amSyntheticPlan,type AmSampleId} from "@/lib/syntheticVisualPlans";
import {
  AJ_DEVICE_PRESETS,compileAjDotProfile,prepareAjDotSource,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import {resolveInfographicTheme,type InfographicThemeId}
  from "@/lib/infographicThemes";
import type {DotFidelityMode,Point} from "@/lib/dotVisualFidelity";

type DraftOrigin="synthetic"|"external";
function pathD(points:readonly Point[],closed:boolean):string{
  return points.length<2?"":"M "+points.map(p=>p.x.toFixed(2)+" "+p.y.toFixed(2))
    .join(" L ")+(closed?" Z":"");
}

/**
 * AM isolated local visual-planning lab. The only preview state transition
 * occurs after explicit validation AND a second independent approval click.
 * No API route, network, browser storage, saved project or mutation.
 */
export default function AmVisualPlanningLab(){
  const [topic,setTopic]=useState("The water cycle");
  const [draft,setDraft]=useState(
    JSON.stringify(amSyntheticPlan("water-cycle"),null,2)
  );
  const [origin,setOrigin]=useState<DraftOrigin>("synthetic");
  const [proposal,setProposal]=useState<AmValidatedProposal|null>(null);
  const [approved,setApproved]=useState(false);
  const [error,setError]=useState("");
  const [stepIndex,setStepIndex]=useState(0);
  const [profile,setProfile]=useState<AjDeviceProfile>("balanced");
  const [mode,setMode]=useState<DotFidelityMode>("dot-illustration");
  const [themeId,setThemeId]=useState<InfographicThemeId>("midnight");
  const [showPrompt,setShowPrompt]=useState(false);
  const theme=useMemo(()=>resolveInfographicTheme(themeId),[themeId]);
  const prepared=useMemo(
    ()=>proposal?prepareAjDotSource(proposal.plan.recipe):null,[proposal]
  );
  const view=useMemo(
    ()=>prepared?compileAjDotProfile(prepared,profile).views[mode]:null,
    [prepared,profile,mode]
  );
  const step=proposal?.plan.steps[stepIndex]??null;
  const request=useMemo(()=>{
    try{return buildAmPlannerRequest(topic)}
    catch{return null}
  },[topic]);

  const changeDraft=(value:string,nextOrigin:DraftOrigin="external")=>{
    setDraft(value);setOrigin(nextOrigin);setProposal(null);setApproved(false);
    setStepIndex(0);setError("");
  };
  const loadSample=(id:AmSampleId)=>{
    const sample=amSyntheticPlan(id);
    setTopic(sample.topic);
    changeDraft(JSON.stringify(sample,null,2),"synthetic");
  };
  const validate=()=>{
    try{
      const proposal=parseAmVisualPlanJson(draft);
      setProposal(proposal);setApproved(false);setStepIndex(0);setError("");
    }catch(cause){
      setProposal(null);setApproved(false);
      setError(cause instanceof Error?cause.message:"AM rejected this plan");
    }
  };
  const chooseStep=(index:number)=>{
    if(proposal&&index>=0&&index<proposal.plan.steps.length){
      setStepIndex(index);
    }
  };

  return (
    <main className="min-h-[100dvh]" style={{
      backgroundColor:theme.surface,color:theme.body,
    }} aria-label="Safe AI visual proposal laboratory">
      <StudentNavigation active="infographic"/>
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider"
              style={{color:theme.linkStroke}}>DOT AI · AM · Proposal review</p>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl"
              style={{color:theme.heading}}>
              From a topic to a reviewable DOT illustration
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6">
              Inspect a structured visual plan, check its teaching steps,
              then explicitly approve a temporary preview.
            </p>
          </div>
          <Link href="/infographic?experience=semantic"
            className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
            style={{borderColor:theme.linkStroke,color:theme.heading}}>
            Back to Infographic
          </Link>
        </div>

        <section aria-label="Proposal source and validation"
          className="mt-6 rounded-3xl border p-5 sm:p-6"
          style={{backgroundColor:theme.panelFill,borderColor:theme.linkStroke}}>
          <h2 className="text-xl font-semibold" style={{color:theme.heading}}>
            1. Prepare and validate a visual proposal
          </h2>
          <p className="mt-2 text-sm leading-6">
            Start with an offline example, or paste untrusted JSON from an AI
            model. Both follow the same strict validation process.
          </p>
          <div className="mt-4 flex flex-wrap gap-2" role="group"
            aria-label="Offline synthetic example">
            <button type="button" onClick={()=>loadSample("water-cycle")}
              className="rounded-xl border px-4 py-2 text-sm font-semibold"
              style={{borderColor:theme.linkStroke,color:theme.heading}}>
              Water cycle example
            </button>
            <button type="button" onClick={()=>loadSample("basic-circuit")}
              className="rounded-xl border px-4 py-2 text-sm font-semibold"
              style={{borderColor:theme.linkStroke,color:theme.heading}}>
              Electric circuit example
            </button>
          </div>
          <label htmlFor="am-topic"
            className="mt-5 block text-sm font-semibold"
            style={{color:theme.heading}}>Topic for a future Gemini request</label>
          <input id="am-topic" type="text" maxLength={120} value={topic}
            onChange={e=>setTopic(e.target.value)}
            className="mt-2 w-full rounded-xl border bg-transparent px-4 py-3 text-sm"
            style={{borderColor:theme.linkStroke,color:theme.heading}}
            placeholder="e.g., Explain how a bicycle brake works"/>
          <div className="mt-3">
            <button type="button" onClick={()=>setShowPrompt(v=>!v)}
              aria-expanded={showPrompt}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{borderColor:theme.linkStroke,color:theme.heading}}>
              {showPrompt?"Hide":"Show"} safe model request
            </button>
            {showPrompt&&(
              <div className="mt-3 rounded-xl border p-3"
                style={{borderColor:theme.linkStroke}}>
                {request?(
                  <>
                    <p className="text-xs font-semibold">Prompt preview only — not sent</p>
                    <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap break-words text-xs">
                      {request.userMessage}
                    </pre>
                    <p className="mt-3 text-xs">
                      The strict JSON contract and system instructions are
                      included in AM source. No API key or provider call occurs.
                    </p>
                  </>
                ):<p role="status" className="text-sm">
                    Enter a valid 4–120 character topic to prepare a request.
                  </p>}
              </div>
            )}
          </div>
          <details className="mt-5 rounded-xl border p-4"
            style={{borderColor:theme.linkStroke}}>
            <summary className="cursor-pointer text-sm font-semibold">
              Advanced: review or replace the untrusted JSON proposal
            </summary>
            <label htmlFor="am-json" className="mt-3 block text-xs">
              AI-shaped proposal JSON, max 24,000 characters
            </label>
            <textarea id="am-json" rows={9} maxLength={24000} spellCheck={false}
              value={draft} onChange={e=>changeDraft(e.target.value)}
              className="mt-2 w-full rounded-lg border bg-[#07151b] p-3 font-mono text-xs text-white"
              style={{borderColor:theme.linkStroke}}
            />
          </details>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={validate}
              className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
              Validate proposal
            </button>
            <span className="text-xs" aria-live="polite">
              {origin==="synthetic"?"Synthetic example, not Gemini output":
                "Externally supplied JSON, untrusted"}
            </span>
          </div>
          {error&&(
            <p role="alert"
              className="mt-4 rounded-xl border border-rose-500 p-3 text-sm">
              Proposal rejected: {error}
            </p>
          )}
        </section>

        <section aria-label="Proposal approval gate"
          className="mt-5 rounded-3xl border p-5 sm:p-6"
          style={{backgroundColor:theme.panelFill,borderColor:theme.linkStroke}}>
          <h2 className="text-xl font-semibold" style={{color:theme.heading}}>
            2. Review before rendering
          </h2>
          {!proposal?(
            <p className="mt-3 text-sm leading-6">
              No validated proposal yet. Review the candidate JSON and click
              Validate proposal to inspect the proposed concepts and teaching order.
            </p>
          ):(
            <>
              <p className="mt-3 text-sm font-semibold" style={{color:theme.heading}}>
                {proposal.plan.topic} — {proposal.plan.recipe.parts.length} semantic parts
              </p>
              <p className="mt-2 text-sm leading-6">{proposal.plan.summary}</p>
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {proposal.plan.steps.map((item,i)=>(
                  <li key={item.partId} className="rounded-xl border p-3"
                    style={{borderColor:theme.linkStroke}}>
                    <p className="text-xs">Step {i+1}</p>
                    <p className="mt-1 text-sm font-semibold"
                      style={{color:theme.heading}}>{item.title}</p>
                    <p className="mt-2 text-xs leading-5">{item.explanation}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-xs leading-5">
                Geometry and data structure passed validation. Scientific
                correctness, educational suitability, and provider identity
                have NOT been verified. This is not a saved DOT scene.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={()=>setApproved(true)}
                  disabled={approved}
                  className="rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-50">
                  {approved?"Temporary preview approved":"Approve temporary preview"}
                </button>
                <button type="button" onClick={()=>setApproved(false)}
                  className="rounded-xl border px-4 py-3 text-sm"
                  style={{borderColor:theme.linkStroke,color:theme.heading}}>
                  Revoke preview
                </button>
              </div>
            </>
          )}
        </section>

        {approved&&proposal&&view&&step&&(
          <section aria-label="Approved temporary DOT preview"
            className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(300px,0.88fr)]">
            <div className="min-w-0 rounded-3xl border p-4 sm:p-5"
              style={{borderColor:theme.linkStroke,backgroundColor:theme.panelFill}}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold" style={{color:theme.heading}}>
                  {proposal.plan.recipe.label}
                </h2>
                <span className="font-mono text-xs" data-am-count={view.dotCount}>
                  {view.dotCount} / {AJ_DEVICE_PRESETS[profile].budget} dots
                </span>
              </div>
              <div className="mt-3 overflow-hidden rounded-xl bg-[#061418]">
                <svg role="img" className="block aspect-[4/3] w-full"
                  viewBox={"0 0 "+view.viewport.width+" "+view.viewport.height}
                  aria-label={"Reviewed DOT preview: "+proposal.plan.recipe.label}>
                  {view.parts.map(part=>(
                    <g key={part.id} data-am-part={part.id}
                      opacity={part.id===step.partId?1:.38}>
                      {part.fillRegions.map((region,i)=>(
                        <path key={"fill-"+i} d={pathD(region,true)}
                          fill={part.color} fillOpacity=".1"/>
                      ))}
                      {part.strokes.map(path=>(
                        <path key={path.id}
                          d={pathD(path.points,path.closed)}
                          fill="none" stroke={part.color}
                          strokeOpacity={view.strokeOpacity}
                          strokeWidth="1.1" strokeLinejoin="round"/>
                      ))}
                      {part.dots.map((dot,i)=>(
                        <circle key={i} cx={dot.x} cy={dot.y}
                          r={dot.role === "fill" ? 0.65 : view.dotRadius}
                          fill={part.color}
                          opacity={dot.role === "fill" ? 0.34 : 1}/>
                      ))}
                    </g>
                  ))}
                </svg>
              </div>
              <div className="mt-4 flex flex-wrap gap-2" role="group"
                aria-label="Preview detail level">
                {(["skeleton","dot-stroke","dot-illustration"] as const)
                  .map(level=>(
                    <button type="button" key={level}
                      onClick={()=>setMode(level)}
                      aria-pressed={mode===level}
                      className="rounded-lg border px-3 py-2 text-xs"
                      style={{borderColor:theme.linkStroke,color:theme.heading}}>
                      {level==="skeleton"?"Skeleton":
                        level==="dot-stroke"?"Outline":"Illustration"}
                    </button>
                  ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="group"
                aria-label="Preview device budget">
                {(["desktop","balanced","mobile"] as const).map(p=>(
                  <button key={p} type="button" aria-pressed={profile===p}
                    onClick={()=>setProfile(p)}
                    className="rounded-lg border px-3 py-2 text-xs"
                    style={{borderColor:theme.linkStroke,color:theme.heading}}>
                    {AJ_DEVICE_PRESETS[p].label}
                  </button>
                ))}
              </div>
            </div>
            <aside className="min-w-0 rounded-3xl border p-4 sm:p-5"
              style={{borderColor:theme.linkStroke,backgroundColor:theme.panelFill}}>
              <p className="text-xs font-semibold uppercase"
                style={{color:theme.linkStroke}}>Approved visual learning tour</p>
              <h2 className="mt-2 text-xl font-semibold" style={{color:theme.heading}}>
                {step.title}
              </h2>
              <p className="mt-2 text-sm leading-6">{step.explanation}</p>
              <p className="mt-3 text-sm">{step.question}</p>
              <ol className="mt-5 space-y-2" aria-label="Review part selection">
                {proposal.plan.steps.map((item,i)=>(
                  <li key={item.partId}>
                    <button type="button" onClick={()=>chooseStep(i)}
                      aria-current={stepIndex===i?"step":undefined}
                      className="w-full rounded-xl border p-3 text-left text-sm"
                      style={{borderColor:theme.linkStroke,color:theme.heading,
                        backgroundColor:stepIndex===i?theme.surface:theme.panelFill}}>
                      {i+1}. {item.title}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={stepIndex===0}
                  onClick={()=>chooseStep(stepIndex-1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:opacity-35"
                  style={{borderColor:theme.linkStroke,color:theme.heading}}>
                  Previous
                </button>
                <button type="button"
                  disabled={stepIndex===proposal.plan.steps.length-1}
                  onClick={()=>chooseStep(stepIndex+1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:opacity-35"
                  style={{borderColor:theme.linkStroke,color:theme.heading}}>
                  Next
                </button>
              </div>
            </aside>
          </section>
        )}
        <div className="mt-5 flex flex-wrap gap-2" role="group"
          aria-label="Proposal review theme">
          {(["midnight","paper","high-contrast"] as const).map(id=>(
            <button type="button" key={id} onClick={()=>setThemeId(id)}
              aria-pressed={themeId===id}
              className="rounded-full border px-4 py-2 text-sm"
              style={{color:theme.heading,borderColor:theme.linkStroke}}>
              {resolveInfographicTheme(id).label}
            </button>
          ))}
        </div>
        <p className="mt-5 text-xs leading-5">
          AM is an offline planner and review gate. Synthetic fixtures are
          not Gemini results. A live Gemini adapter can later supply JSON to
          this same validator, subject to local credential, quota and spending
          controls. No preview is saved or applied to your DOT projects.
        </p>
      </div>
    </main>
  );
}
