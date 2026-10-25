"use client";

import { useState } from "react";
import type {
  PhotosynthesisConcept,
  PhotosynthesisStage,
  PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";

/**
 * AD is an isolated, read-only teaching view. Its only state is which
 * authored stage is in focus. It has NO network/credential/scene writer.
 */
interface Props {
  readonly story: PhotosynthesisVisualStory;
}

const LOCATION: Record<PhotosynthesisConcept, { x: number; y: number }> = {
  "sunlight": { x: 166, y: 216 },
  "carbon-dioxide": { x: 139, y: 338 },
  "water": { x: 163, y: 516 },
  "leaf": { x: 503, y: 168 },
  "roots": { x: 495, y: 525 },
  "sugar": { x: 802, y: 314 },
  "oxygen": { x: 807, y: 480 },
};

const REACTIONS = [
  { input: "Sunlight", output: "Chlorophyll captures light energy", caption: "Capture" },
  { input: "H₂O + CO₂", output: "Light-powered reactions in the plant", caption: "Use inputs" },
  { input: "Sugar + O₂", output: "Sugar stores energy · Oxygen is released", caption: "Produce" },
] as const;

function segmentColor(active: boolean, muted: string): string {
  return active ? muted : "#475569";
}

export default function AdPhotosynthesisExperience({ story }: Props) {
  const [step, setStep] = useState<PhotosynthesisStage>(0);
  const focus = story.stages[step];
  const next = () => setStep(current => Math.min(current + 1, 2) as PhotosynthesisStage);
  const previous = () => setStep(current => Math.max(current - 1, 0) as PhotosynthesisStage);

  return (
    <div className="space-y-7">
      <section aria-label="Interactive DOT photosynthesis illustration"
        className="overflow-hidden rounded-3xl border border-emerald-900/50 bg-[#08181c] shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-300">
              Explore · Dot-built ecosystem
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              How a plant makes food
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Follow the colored paths into and out of the leaves. Every icon is drawn
              from small DOT particles—not generic geometric placeholders.
            </p>
          </div>
          <span className="rounded-full border border-emerald-600/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            Guided step {step + 1} of 3
          </span>
        </div>

        <div className="px-2 sm:px-4">
          <svg role="img"
            aria-label={"DOT-dot illustration showing sunlight, a leafy plant with roots, carbon dioxide, water, sugar and oxygen. Selected teaching stage: " + focus.title}
            viewBox="0 0 960 560"
            className="block h-auto w-full"
          >
            <defs>
              <radialGradient id="ad-plant-backdrop" cx="50%" cy="42%" r="55%">
                <stop offset="0%" stopColor="#164e36" stopOpacity="0.38"/>
                <stop offset="100%" stopColor="#071a1d" stopOpacity="0"/>
              </radialGradient>
              <marker id="ad-path-arrow" viewBox="0 0 10 10" refX="8" refY="5"
                markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8"/>
              </marker>
            </defs>

            <rect x="0" y="0" width="960" height="560"
              fill="url(#ad-plant-backdrop)"/>
            <path d="M 300 463 Q 490 449 660 463" stroke="#557347"
              strokeWidth="2" fill="none" strokeDasharray="4 11" opacity=".7"/>
            <text x="615" y="505" fill="#789186" fontSize="16">
              Soil
            </text>

            {story.flows.map(flow => {
              const active = flow.stage === step;
              return (
                <g key={flow.id} opacity={active ? 1 : 0.13}
                  className="transition-opacity duration-500">
                  <path d={flow.path} fill="none" stroke={flow.color}
                    strokeWidth={active ? 4 : 2.5} strokeLinecap="round"
                    strokeDasharray="3 10" markerEnd="url(#ad-path-arrow)"/>
                  {active && (
                    <circle className="ad-flow-particle" r="6"
                      fill={flow.color} opacity=".95">
                      <animateMotion path={flow.path} dur="2.8s"
                        repeatCount="indefinite"/>
                    </circle>
                  )}
                </g>
              );
            })}
            {story.glyphs.map(glyph => {
              const active = glyph.activeStages.includes(step);
              return (
                <g key={glyph.id} opacity={active ? 1 : 0.24}
                  className="transition-opacity duration-500"
                  data-concept={glyph.id}>
                  {glyph.dots.map((p, i) => (
                    <circle key={glyph.id + "-" + i}
                      cx={p.x} cy={p.y} r={active ? 2.35 : 2}
                      fill={glyph.color}/>
                  ))}
                  <text x={LOCATION[glyph.id].x} y={LOCATION[glyph.id].y}
                    textAnchor="middle" fontSize="19" fontWeight="600"
                    fill={segmentColor(active, glyph.color)}>
                    {glyph.label}
                  </text>
                </g>
              );
            })}

            <g transform="translate(684 44)" opacity=".8">
              <rect width="238" height="58" rx="13"
                fill="#0b2c31" stroke="#205b53"/>
              <text x="16" y="24" fill="#ccfbe5" fontSize="16"
                fontWeight="600">Light + CO₂ + H₂O</text>
              <text x="16" y="44" fill="#d6e9dd" fontSize="14">
                → sugars + oxygen
              </text>
            </g>
          </svg>
        </div>

        <div className="border-t border-emerald-900/50 bg-[#0c2023] px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                Stage {step + 1} · {focus.title}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-white">
                {REACTIONS[step].output}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-200">
                {focus.geminiText}
              </p>
              <p className="mt-2 text-sm leading-6 text-emerald-200/90">
                {focus.teachingNote}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={previous}
                disabled={step === 0}
                className="rounded-xl border border-emerald-700/60 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-35">
                Previous
              </button>
              <button type="button" onClick={next}
                disabled={step === 2}
                className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-emerald-950 hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-35">
                Next stage
              </button>
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3" aria-label="Select teaching stage">
            {story.stages.map((item) => (
              <button type="button" key={item.index}
                aria-pressed={step === item.index}
                onClick={() => setStep(item.index)}
                className={"rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 " +
                  (step === item.index
                    ? "border-emerald-400 bg-emerald-900/50 text-white"
                    : "border-slate-700/70 bg-slate-900/40 text-slate-400 hover:border-emerald-700 hover:text-white")}>
                <span className="block text-xs uppercase tracking-wide opacity-75">
                  Step {item.index + 1}
                </span>
                <span className="mt-0.5 block font-semibold">{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Photosynthesis flow infographic"
        className="rounded-3xl border border-slate-800 bg-slate-950/60 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
              Infographic · Connected stages
            </p>
            <h2 className="mt-1 text-xl font-semibold text-white">
              One process, clearly connected
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Select any card to focus the diagram
          </span>
        </div>
        <div className="mt-5 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
          {story.stages.map((item, i) => (
            <div key={item.index} className="contents">
              <button type="button" onClick={() => setStep(item.index)}
                aria-pressed={step === item.index}
                className={"min-w-0 flex-1 rounded-2xl border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 " +
                  (step === item.index
                    ? "border-emerald-400 bg-emerald-900/35"
                    : "border-slate-700 bg-slate-900/80 hover:border-emerald-700")}>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  {REACTIONS[i].caption} · {item.title}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  {REACTIONS[i].input}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  {item.geminiText}
                </p>
              </button>
              {i !== story.stages.length - 1 && (
                <div aria-hidden="true"
                  className="flex h-8 shrink-0 items-center justify-center text-2xl text-emerald-400 lg:w-10">
                  <span className="lg:hidden">↓</span>
                  <span className="hidden lg:inline">→</span>
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="mt-5 text-xs leading-5 text-slate-400">
          The dots visualize relationships and inputs/outputs; they do not simulate
          molecular chemistry or plant physiology. Gemini&apos;s educational wording
          remains an unverified draft. Nothing is saved or applied to DOT projects.
        </p>
      </section>
    </div>
  );
}
