"use client";

import { useState } from "react";
import { rimBrakeReference, sampleReferenceDots } from "@/lib/rimBrakeReference";

type Fidelity = "dots" | "dots-and-contours";
type PartId = "lever" | "cable" | "caliper" | "left-pad" | "right-pad" | "wheel-rim";

const PARTS: readonly { id: PartId; title: string; color: string; labelX: number; labelY: number; explanation: string }[] = [
  {id:"lever",title:"Brake lever",color:"#7dd3fc",labelX:21,labelY:125,
    explanation:"Lever movement initiates a pull in the cable; geometry here is a schematic inset rather than a shared physical-scale view."},
  {id:"cable",title:"Cable and housing",color:"#fbbf24",labelX:148,labelY:93,
    explanation:"Cable tension transfers the input from the lever to the caliper. Check whether the route and end anchors are plausible."},
  {id:"caliper",title:"Brake arms / caliper",color:"#c4b5fd",labelX:277,labelY:162,
    explanation:"The caliper mechanism converts cable tension into inward pad motion. Pivot and arm placement still need human mechanical review."},
  {id:"left-pad",title:"Left brake pad",color:"#fb7185",labelX:128,labelY:219,
    explanation:"One braking pad must reach a wheel-rim braking surface. Contact is not yet established by automated geometry checks."},
  {id:"right-pad",title:"Right brake pad",color:"#fb7185",labelX:298,labelY:223,
    explanation:"The opposite pad must contact the other braking surface. Verify pad-to-rim alignment in this visual."},
  {id:"wheel-rim",title:"Wheel rim",color:"#5eead4",labelX:303,labelY:305,
    explanation:"The two contour paths represent the visible upper wheel-rim region. This is deliberately simplified, not a complete wheel drawing."},
];
const POINT_SPACING = 3.8;
const DOTS = sampleReferenceDots(rimBrakeReference, POINT_SPACING);
const PATH_COUNT = rimBrakeReference.parts.reduce((sum,part)=>sum+part.paths.length,0);
const POINT_COUNT = DOTS.length;

export default function AmC3BrakeVisualReview() {
  const [fidelity,setFidelity] = useState<Fidelity>("dots-and-contours");
  const [reveal,setReveal] = useState(false);
  const [selected,setSelected] = useState<PartId|null>(null);
  const selectedPart = PARTS.find(p=>p.id===selected);
  const colorFor = (id:string)=>PARTS.find(p=>p.id===id)?.color ?? "#e2e8f0";
  const opacityFor = (id:string)=> selected && selected!==id ? 0.2 : 1;
  const revealParts = () => {setReveal(true);setSelected(null);};
  const hideParts = () => {setReveal(false);setSelected(null);};

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
      <section className="min-w-0 rounded-3xl border border-white/10 bg-[#0b1c24] p-4 sm:p-6" aria-label="DOT rim-brake drawing">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-emerald-200">Offline DOT geometry</p>
            <p className="mt-1 text-sm text-slate-300">{reveal ? "Named part inspection" : "Blind silhouette inspection"}</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Rendering treatment">
            <button type="button" aria-pressed={fidelity==="dots"} onClick={()=>setFidelity("dots")}
              className={`rounded-lg border px-3 py-2 text-xs ${fidelity==="dots"?"border-emerald-400 bg-emerald-400/15 text-emerald-100":"border-white/15 text-slate-300"}`}>
              DOT points
            </button>
            <button type="button" aria-pressed={fidelity==="dots-and-contours"} onClick={()=>setFidelity("dots-and-contours")}
              className={`rounded-lg border px-3 py-2 text-xs ${fidelity==="dots-and-contours"?"border-emerald-400 bg-emerald-400/15 text-emerald-100":"border-white/15 text-slate-300"}`}>
              Points + contours
            </button>
          </div>
        </div>
        <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#07141d]">
          <svg viewBox="0 0 480 340" className="h-auto w-full" role="img"
            aria-label="Read-only dot-built cable-actuated bicycle rim-brake geometry reference; not yet visually approved">
            <rect width="480" height="340" fill="#07141d"/>
            <path d="M0 160H480 M0 260H480" stroke="#19303a" strokeWidth=".6" strokeDasharray="3 7" aria-hidden="true"/>
            {fidelity==="dots-and-contours" && rimBrakeReference.parts.flatMap(part=>
              part.paths.map(path=>
                <polyline key={`${part.id}/${path.id}`}
                  points={path.points.map(point=>`${point.x},${point.y}`).join(" ")}
                  fill="none" stroke={colorFor(part.id)} strokeWidth={selected===part.id?2.2:1.05}
                  opacity={0.4*opacityFor(part.id)} strokeLinecap="round" strokeLinejoin="round" />
              )
            )}
            {DOTS.map((dot,index)=><circle key={`${dot.partId}/${dot.pathId}/${index}`}
              cx={dot.x} cy={dot.y} r={selected===dot.partId?2.1:1.55}
              fill={colorFor(dot.partId)} opacity={opacityFor(dot.partId)}/>)}
            {reveal && PARTS.map(part=>
              <text key={part.id} x={part.labelX} y={part.labelY}
                fontSize="10" fontWeight="600" fill={part.color} opacity={opacityFor(part.id)}>
                {part.title}
              </text>
            )}
          </svg>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-400">
          {POINT_COUNT} DOT points, {PATH_COUNT} independently owned paths and {rimBrakeReference.parts.length} semantic components.
          Coordinates come from a hand-authored offline C3 fixture, not Gemini. Lines follow only declared paths.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!reveal ? (
            <button type="button" onClick={revealParts}
              className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-[#06211a] hover:bg-emerald-300">
              Reveal parts for inspection
            </button>
          ) : (
            <button type="button" onClick={hideParts}
              className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-medium text-slate-100 hover:border-emerald-400">
              Hide labels for blind review
            </button>
          )}
        </div>
      </section>
      <aside className="rounded-3xl border border-white/10 bg-[#10212a] p-5 sm:p-6" aria-label="Reference review inspector">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-amber-200">Quality review · not accepted</p>
        <h2 className="mt-2 text-xl font-semibold">What can you recognize?</h2>
        {!reveal ? (
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
            <p>Before revealing the labels, judge whether the silhouette communicates a bicycle braking mechanism at normal zoom.</p>
            <p>Look for a visible control, routed tension transfer, caliper arms, brake pads, wheel rim, and believable component contact.</p>
            <p className="font-semibold text-amber-200">Do not count this drawing as physically correct or portfolio-ready solely because the tests pass.</p>
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Select a component to inspect its independent DOT paths. No persistent scene or generation call is involved.
            </p>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose a semantic component">
              {PARTS.map(part=>
                <button key={part.id} type="button" aria-pressed={selected===part.id}
                  onClick={()=>setSelected(selected===part.id?null:part.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium ${selected===part.id?"border-emerald-300 bg-emerald-400/10 text-white":"border-white/15 text-slate-200 hover:border-white/40"}`}>
                  <span className="mr-1.5" style={{color:part.color}}>●</span>{part.title}
                </button>
              )}
            </div>
            <div className="mt-5 min-h-32 rounded-xl bg-[#091821] p-4 text-sm leading-6 text-slate-300" aria-live="polite">
              {selectedPart ? (
                <>
                  <h3 className="font-semibold text-white">{selectedPart.title}</h3>
                  <p className="mt-2">{selectedPart.explanation}</p>
                </>
              ) : <p>Select a named part to highlight its geometry and read the review prompt.</p>}
            </div>
          </>
        )}
        <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-slate-400">
          C3 human QA pending: silhouettes, pad–rim contact, accurate viewpoint, responsive legibility and physical operation.
          This gallery is offline, read-only, and independent of AM-A approval and Gemini transport.
        </div>
      </aside>
    </div>
  );
}
