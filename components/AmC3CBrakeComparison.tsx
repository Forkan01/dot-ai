"use client";

import { useState } from "react";
import { rimBrakeReference, sampleReferenceDots } from "@/lib/rimBrakeReference";
import {
  inspectC3CPadRimContacts, rimBrakeC3CEngaged, rimBrakeC3CReleased,
  type BrakePhase,
} from "@/lib/rimBrakeC3CReference";
import type { Plan } from "@/lib/visualQualityDiagnostics";

type Display = "dots" | "contours";
const LEGEND = [
  { id: "lever", label: "Lever", color: "#7dd3fc" },
  { id: "cable", label: "Cable / housing", color: "#fbbf24" },
  { id: "caliper", label: "Caliper arms", color: "#c4b5fd" },
  { id: "left-pad", label: "Left pad", color: "#fb7185" },
  { id: "right-pad", label: "Right pad", color: "#fb7185" },
  { id: "wheel-rim", label: "Rim", color: "#5eead4" },
  { id: "tire", label: "Tire", color: "#a3e635" },
] as const;

const color = (id: string) => LEGEND.find(e => e.id === id)?.color ?? "#e2e8f0";
const labelPos: Record<string, readonly [number, number]> = {
  lever: [16, 138], cable: [155, 76], caliper: [365, 138],
  "left-pad": [228, 253], "right-pad": [351, 253],
  "wheel-rim": [346, 305], tire: [354, 194],
};
const baselinePos: Record<string, readonly [number, number]> = {
  lever: [16, 137], cable: [140, 90], caliper: [284, 147],
  "left-pad": [107, 231], "right-pad": [289, 235], "wheel-rim": [292, 309],
};
const spacing = 3.8;

function Diagram({
  plan, title, selected, labels, display, baseline,
}: {
  plan: Plan; title: string; selected: string | null; labels: boolean;
  display: Display; baseline: boolean;
}) {
  const dots = sampleReferenceDots(plan, spacing);
  const countPaths = plan.parts.reduce((n, part) => n + part.paths.length, 0);
  const positions = baseline ? baselinePos : labelPos;
  const dim = (id: string) => selected && selected !== id ? 0.14 : 1;

  return (
    <section className={`min-w-0 rounded-3xl border border-white/10 bg-[#0c1d25] p-4 sm:p-5
      ${baseline ? "order-2 xl:order-1" : "order-1 xl:order-2"}`} aria-label={title}>
      <div className="mb-4">
        <p className={`text-xs font-semibold uppercase tracking-[.17em]
          ${baseline ? "text-amber-200" : "text-emerald-200"}`}>
          {baseline ? "C3B · preserved original" : "C3C · corrected candidate"}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-300">
          {baseline
            ? "Unchanged geometry from the prior review; pads miss the rim."
            : "Lever inset is not to scale. Brake and wheel share a frontal cross-section schematic."}
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#07141d]">
        <svg viewBox="0 0 480 340" className="block h-auto w-full" role="img"
          aria-label={baseline
            ? "Earlier rim-brake DOT geometry with detached pad surfaces"
            : "Revised rim brake with opposing pads aligned to rim sidewalls in a frontal schematic"}>
          <rect width="480" height="340" fill="#07141d"/>
          <path d="M0 160H480 M0 260H480" stroke="#1b3038"
            strokeWidth=".65" strokeDasharray="3 9" aria-hidden="true"/>
          {display === "contours" && plan.parts.flatMap(part => part.paths.map(path => (
            <polyline key={`${part.id}-${path.id}`}
              points={path.points.map(point => `${point.x},${point.y}`).join(" ")}
              fill="none" stroke={color(part.id)} opacity={0.45 * dim(part.id)}
              strokeWidth={selected === part.id ? 2.5 : 1.25}
              strokeLinejoin="round" strokeLinecap="round"/>
          )))}
          {dots.map((dot, index) => (
            <circle key={`${dot.partId}-${dot.pathId}-${index}`}
              cx={dot.x} cy={dot.y} r={selected === dot.partId ? 2.25 : 1.6}
              fill={color(dot.partId)} opacity={dim(dot.partId)}/>
          ))}
          {labels && plan.parts.map(part => {
            const [x,y] = positions[part.id] ?? [16,320];
            return (
              <text key={part.id} x={x} y={y} fill={color(part.id)}
                fontSize="9" fontWeight="600" opacity={dim(part.id)}>
                {LEGEND.find(e => e.id === part.id)?.label ?? part.id}
              </text>
            );
          })}
        </svg>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-400">
        {dots.length} actual DOT points · {countPaths} independent paths · {plan.parts.length} named components
      </p>
    </section>
  );
}

/** Render-only, local, no APIs, no persistence, no automatic visual approval. */
export default function AmC3CBrakeComparison() {
  const [phase, setPhase] = useState<BrakePhase>("engaged");
  const [display, setDisplay] = useState<Display>("contours");
  const [labels, setLabels] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const revised = phase === "engaged" ? rimBrakeC3CEngaged : rimBrakeC3CReleased;
  const contacts = inspectC3CPadRimContacts(revised);

  return (
    <div>
      <div className="flex flex-wrap gap-3 rounded-2xl border border-white/10 bg-[#0c1d25] p-4">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-xs text-slate-300">Reference state</legend>
          {(["released","engaged"] as const).map(value => (
            <button key={value} type="button" aria-pressed={phase === value}
              className={`rounded-lg border px-3 py-2 text-sm ${phase === value
                ? "border-emerald-400 bg-emerald-400/15 text-white" : "border-white/20 text-slate-300"}`}
              onClick={() => setPhase(value)}>
              {value === "engaged" ? "Pads engaged" : "Pads released"}
            </button>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-xs text-slate-300">DOT representation</legend>
          {(["dots","contours"] as const).map(value => (
            <button key={value} type="button" aria-pressed={display === value}
              className={`rounded-lg border px-3 py-2 text-sm ${display === value
                ? "border-emerald-400 bg-emerald-400/15 text-white" : "border-white/20 text-slate-300"}`}
              onClick={() => setDisplay(value)}>
              {value === "dots" ? "DOT points" : "DOT + contours"}
            </button>
          ))}
        </fieldset>
        <div className="flex items-end">
          <button type="button" onClick={() => {setLabels(!labels);setSelected(null);}}
            aria-pressed={labels} className="rounded-lg border border-white/25 px-3 py-2 text-sm text-slate-100">
            {labels ? "Hide labels" : "Reveal labels and inspect"}
          </button>
        </div>
      </div>
      {labels && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Highlight a semantic component">
          {LEGEND.map(entry => (
            <button key={entry.id} type="button" aria-pressed={selected === entry.id}
              onClick={() => setSelected(selected === entry.id ? null : entry.id)}
              className={`rounded-lg border px-3 py-2 text-xs ${selected === entry.id
                ? "border-emerald-400 bg-emerald-400/10 text-white" : "border-slate-600 text-slate-200"}`}>
              <span aria-hidden="true" className="mr-1" style={{color:entry.color}}>●</span>{entry.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Diagram plan={rimBrakeReference} title="Previous geometry"
          selected={selected} labels={labels} display={display} baseline/>
        <Diagram plan={revised} title="Revised geometry"
          selected={selected} labels={labels} display={display} baseline={false}/>
      </div>
      <section className="mt-5 rounded-2xl border border-emerald-300/20 bg-[#0b2225] p-5"
        aria-label="Geometric contact evidence">
        <h2 className="font-semibold text-white">Measured pad-to-rim clearance · corrected candidate</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Left: {contacts[0].horizontalGap.toFixed(1)} drawing units; right:
          {" "}{contacts[1].horizontalGap.toFixed(1)} drawing units.
          {phase === "engaged"
            ? " The two pad-face paths meet the two rim sidewalls in this authored state."
            : " Both pads are separated from the rim in this authored state."}
        </p>
        <p className="mt-2 text-xs leading-5 text-amber-200">
          This proves path alignment only. Frontal-view realism, tire/rim proportions,
          lever mechanics, accessibility, and recognizability still require human review.
          Switching states is not a physics simulation.
        </p>
      </section>
    </div>
  );
}
