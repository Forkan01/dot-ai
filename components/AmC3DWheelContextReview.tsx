"use client";

import { useState, type ReactNode } from "react";
import { c3dWheelContext } from "@/lib/rimBrakeC3DWheelContext";
import {
  inspectC3CPadRimContacts, rimBrakeC3CEngaged, rimBrakeC3CReleased,
  type BrakePhase,
} from "@/lib/rimBrakeC3CReference";
import { sampleReferenceDots } from "@/lib/rimBrakeReference";
import type { Plan } from "@/lib/visualQualityDiagnostics";

const PART_STYLE: Record<string,{label:string;color:string}> = {
  "wheel-tire": {label:"Tire",color:"#a3e635"},
  "wheel-rim": {label:"Rim",color:"#5eead4"},
  "spokes": {label:"Spokes",color:"#8b9cb6"},
  "hub": {label:"Hub",color:"#f1f5f9"},
  "fork": {label:"Fork",color:"#7dd3fc"},
  "caliper": {label:"Caliper",color:"#c4b5fd"},
  "cable": {label:"Cable",color:"#fbbf24"},
  "lever": {label:"Lever",color:"#38bdf8"},
  "left-pad": {label:"Left pad",color:"#fb7185"},
  "right-pad": {label:"Right pad",color:"#fb7185"},
};
const CONTEXT_POS:Record<string,readonly[number,number]>={
  lever:[40,174],cable:[296,47],caliper:[554,104],fork:[546,229],
  "wheel-tire":[639,264],"wheel-rim":[620,396],spokes:[398,354],hub:[512,291],
};
const CONTACT_POS:Record<string,readonly[number,number]>={
  lever:[16,137],cable:[138,78],caliper:[362,142],
  "left-pad":[215,256],"right-pad":[351,256],"wheel-rim":[346,304],tire:[352,190],
};
const WHEEL_DOTS = sampleReferenceDots(c3dWheelContext,5.1);

function DotDiagram({plan,width,height,selected,mode,label,spacing,dots,showLabels}:{
  plan:Plan; width:number; height:number; selected:string|null;
  mode:"dots"|"enhanced"; label:string; spacing:number; showLabels:boolean;
  dots?:ReadonlyArray<{partId:string;pathId:string;x:number;y:number}>;
}) {
  const points=dots ?? sampleReferenceDots(plan,spacing);
  const intensity=(id:string) => selected && selected !== id ? 0.13 : 1;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" role="img"
      aria-label={label}>
      <rect width={width} height={height} fill="#06131b"/>
      <g aria-hidden="true" stroke="#18303c" strokeWidth=".7" opacity=".8">
        <path d={`M16 26H${width-16} M16 ${height-24}H${width-16}`} strokeDasharray="2 8"/>
      </g>
      {mode==="enhanced" && plan.parts.flatMap(part=>part.paths.map(path=>
        <polyline key={`${part.id}/${path.id}`}
          points={path.points.map(p=>`${p.x},${p.y}`).join(" ")}
          fill="none" stroke={PART_STYLE[part.id]?.color ?? "#e2e8f0"}
          strokeWidth={selected===part.id?2.4:1.35}
          opacity={.46*intensity(part.id)}
          strokeLinecap="round" strokeLinejoin="round"/>
      ))}
      {points.map((d,i)=>
        <circle key={`${d.partId}/${d.pathId}/${i}`}
          cx={d.x} cy={d.y} r={selected===d.partId?2.5:1.55}
          fill={PART_STYLE[d.partId]?.color ?? "#e2e8f0"}
          opacity={intensity(d.partId)}/>
      )}
      {showLabels && plan.parts.map(part=>{
        const labelPos=(width===720?CONTEXT_POS:CONTACT_POS)[part.id];
        if(!labelPos)return null;
        return <text key={part.id} x={labelPos[0]} y={labelPos[1]} fontSize="10"
          fontWeight="600" fill={PART_STYLE[part.id]?.color??"#e2e8f0"}
          opacity={intensity(part.id)}>{PART_STYLE[part.id]?.label??part.id}</text>;
      })}
    </svg>
  );
}

function Summary({name,description,children}:{
  name:string;description:string;children:ReactNode
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-[#10212a] p-4 sm:p-6">
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-white">{name}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default function AmC3DWheelContextReview() {
  const [phase,setPhase]=useState<BrakePhase>("engaged");
  const [mode,setMode]=useState<"dots"|"enhanced">("enhanced");
  const [showLabels,setShowLabels]=useState(false);
  const [selected,setSelected]=useState<string|null>(null);
  const contactPlan=phase==="engaged"?rimBrakeC3CEngaged:rimBrakeC3CReleased;
  const contactDots=sampleReferenceDots(contactPlan,3.8);
  const contacts=inspectC3CPadRimContacts(contactPlan);
  const allParts=Array.from(new Set([
    ...c3dWheelContext.parts.map(p=>p.id),
    ...contactPlan.parts.map(p=>p.id),
  ]));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#10212a] p-4">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-xs text-slate-300">Brake condition</legend>
          {(["released","engaged"] as const).map(next=>
            <button key={next} type="button" aria-pressed={phase===next}
              onClick={()=>setPhase(next)}
              className={`rounded-lg border px-3 py-2 text-sm ${phase===next?
                "border-emerald-400 bg-emerald-400/15 text-white":"border-white/20 text-slate-300"}`}>
              {next==="engaged"?"Pads engaged":"Pads released"}
            </button>
          )}
        </fieldset>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-xs text-slate-300">Visual fidelity</legend>
          {(["dots","enhanced"] as const).map(next=>
            <button key={next} type="button" aria-pressed={mode===next}
              onClick={()=>setMode(next)}
              className={`rounded-lg border px-3 py-2 text-sm ${mode===next?
                "border-emerald-400 bg-emerald-400/15 text-white":"border-white/20 text-slate-300"}`}>
              {next==="dots"?"DOT points only":"DOT + fine contours"}
            </button>
          )}
        </fieldset>
        <button type="button" aria-pressed={showLabels}
          className="rounded-lg border border-white/25 px-3 py-2 text-sm text-slate-100"
          onClick={()=>{setShowLabels(!showLabels);setSelected(null);}}>
          {showLabels?"Hide labels for blind review":"Reveal labeled parts"}
        </button>
      </div>
      {showLabels && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select a named DOT part">
          {allParts.map(id=>
            <button key={id} type="button" aria-pressed={selected===id}
              onClick={()=>setSelected(selected===id?null:id)}
              className={`rounded-lg border px-3 py-2 text-xs ${selected===id
                ? "border-emerald-400 bg-emerald-400/15 text-white"
                : "border-slate-600 text-slate-200"}`}>
              <span aria-hidden="true" className="mr-1" style={{color:PART_STYLE[id]?.color}}>●</span>
              {PART_STYLE[id]?.label ?? id}
            </button>
          )}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[1.16fr_1fr]">
        <Summary name="01 / Recognize the whole wheel"
          description="A 2D side-view CONTEXT illustration: bicycle wheel, tire, rim, spokes, hub, fork, brake cable and caliper. It is intentionally not an exact projection of the mechanism.">
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <DotDiagram plan={c3dWheelContext} width={720} height={480}
              mode={mode} selected={selected} showLabels={showLabels}
              spacing={5.1} dots={WHEEL_DOTS}
              label="Read-only DOT bicycle wheel overview with visible fork, spokes and cable-actuated caliper"/>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {WHEEL_DOTS.length} DOT points · {c3dWheelContext.parts.length} semantic parts
            · hand-authored paths · side-view educational context
          </p>
        </Summary>
        <Summary name="02 / Inspect braking surfaces"
          description="Separate frontal cross-section schematic from C3C. The pad faces and rim sidewalls share this drawing's coordinates; the wheel-context view does not establish their contact.">
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <DotDiagram plan={contactPlan} width={480} height={340}
              mode={mode} selected={selected} showLabels={showLabels} spacing={3.8} dots={contactDots}
              label="Read-only DOT frontal brake and rim-section geometry with testable left and right pad alignment"/>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {contactDots.length} DOT points · Left clearance {contacts[0].horizontalGap.toFixed(1)}
            {" "}· Right clearance {contacts[1].horizontalGap.toFixed(1)} drawing units
          </p>
          <div className="mt-4 rounded-xl border border-amber-400/20 bg-[#17272d] p-4 text-xs leading-6 text-amber-100">
            <strong className="font-semibold">Review boundary:</strong> These are two
            independently labeled perspectives, not one seamless mechanism or physics simulation.
            Contact geometry is checked; physical accuracy and recognizable paused artwork
            still require human visual approval.
          </div>
        </Summary>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#0d2028] p-5 text-sm text-slate-300">
        <h2 className="font-semibold text-white">Quality question</h2>
        <p className="mt-2 leading-6">
          Can you identify a bicycle wheel and rim brake BEFORE revealing any labels?
          In the contact section, do the red pads clearly approach the metal rim rather
          than the tire? Check on desktop and phone. This is an offline read-only reference
          for visual evaluation, not a replacement for the accepted Gemini pipeline.
        </p>
      </div>
    </div>
  );
}
