"use client";

import { useState } from "react";
import type {
  PhotosynthesisConcept,
  PhotosynthesisStage,
  PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";
import {
  choosePhotosynthesisObject,
  choosePhotosynthesisStage,
  highlightPhotosynthesisFlow,
  inspectPhotosynthesisObject,
  type PhotosynthesisSelection,
} from "@/lib/photosynthesisObjectInspection";

interface Props {
  readonly story: PhotosynthesisVisualStory;
}

interface HitArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly labelX: number;
  readonly labelY: number;
}

const HIT_AREAS: Readonly<Record<PhotosynthesisConcept, HitArea>> = {
  sunlight: { x: 166, y: 125, width: 148, height: 144, labelX: 166, labelY: 216 },
  "carbon-dioxide": { x: 139, y: 275, width: 190, height: 90, labelX: 139, labelY: 342 },
  water: { x: 164, y: 422, width: 116, height: 118, labelX: 164, labelY: 524 },
  leaf: { x: 489, y: 279, width: 206, height: 164, labelX: 503, labelY: 164 },
  roots: { x: 495, y: 463, width: 126, height: 103, labelX: 495, labelY: 529 },
  sugar: { x: 802, y: 238, width: 126, height: 122, labelX: 802, labelY: 316 },
  oxygen: { x: 805, y: 395, width: 145, height: 110, labelX: 805, labelY: 485 },
};

const STAGE_SUMMARY = [
  "Green leaves absorb light energy through chlorophyll.",
  "Roots absorb water; carbon dioxide enters leaves from air.",
  "The plant builds sugars and releases oxygen.",
] as const;

const FOCUS_NOTE = [
  "Observe how sunlight reaches the green leaves.",
  "Follow water toward the roots and CO₂ toward the leaves.",
  "Trace the sugar and oxygen paths away from the leaves.",
] as const;

export default function AeObjectLearningExperience({ story }: Props) {
  const [selection, setSelection] = useState<PhotosynthesisSelection>(
    () => choosePhotosynthesisStage(story, 0)
  );
  const inspector = inspectPhotosynthesisObject(story, selection.selectedId);
  const select = (id: PhotosynthesisConcept) =>
    setSelection(choosePhotosynthesisObject(story, id));
  const stage = (next: PhotosynthesisStage) =>
    setSelection(choosePhotosynthesisStage(story, next));

  const relatedIds = new Set<PhotosynthesisConcept>(
    inspector
      ? [inspector.id, ...inspector.connections.map(link => link.otherId)]
      : story.stages[selection.stage].focusConcepts
  );

  return (
    <div className="space-y-7">
      <section className="overflow-hidden rounded-3xl border border-emerald-900/50 bg-[#08181c]">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-6 sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-300">
              Explore · Select a real DOT object
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              Inspect the photosynthesis scene
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Select the sun, leaves, roots or a molecule to explore its role.
              Connected objects and directional paths light up automatically.
            </p>
          </div>
          <span className="rounded-full border border-emerald-700/60 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-100">
            {inspector ? "Inspecting " + inspector.label : "Stage " + (selection.stage + 1) + " of 3"}
          </span>
        </div>

        <div className="grid gap-4 px-3 pb-5 pt-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5 lg:px-6">
          <div className="min-w-0">
            <div
              className="relative aspect-[12/7] w-full overflow-hidden rounded-2xl border border-emerald-950 bg-[#071a1d]"
              aria-label="Select photosynthesis objects on the dot illustration"
            >
              <svg viewBox="0 0 960 560" role="img"
                aria-label="Photosynthesis scene made from DOT particles with sunlight, leaves, roots, water, carbon dioxide, sugar and oxygen"
                className="absolute inset-0 h-full w-full">
                <defs>
                  <radialGradient id="ae-glow" cx="50%" cy="45%" r="60%">
                    <stop offset="0%" stopColor="#14583c" stopOpacity=".38"/>
                    <stop offset="100%" stopColor="#071a1d" stopOpacity="0"/>
                  </radialGradient>
                  <marker id="ae-arrow" viewBox="0 0 10 10" refX="8" refY="5"
                    markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10Z" fill="#94a3b8"/>
                  </marker>
                </defs>
                <rect width="960" height="560" fill="url(#ae-glow)"/>
                <path d="M300 463 Q490 449 660 463"
                  stroke="#557347" strokeWidth="2" strokeDasharray="4 11"
                  fill="none" opacity=".6"/>
                <text x="618" y="508" fill="#9aaf9d" fontSize="15">Soil</text>
                {story.flows.map(flow => {
                  const active = highlightPhotosynthesisFlow(story, selection, flow.id);
                  return (
                    <g key={flow.id} opacity={active ? 1 : .12}
                      className="transition-opacity duration-300">
                      <path d={flow.path} fill="none" stroke={flow.color}
                        strokeWidth={active ? 4 : 2.2} strokeLinecap="round"
                        strokeDasharray="4 10" markerEnd="url(#ae-arrow)"/>
                      {active && (
                        <circle r="5.5" fill={flow.color}
                          className="ae-flow-particle">
                          <animateMotion path={flow.path} dur="3s"
                            repeatCount="indefinite"/>
                        </circle>
                      )}
                    </g>
                  );
                })}
                {story.glyphs.map(glyph => {
                  const selected = selection.selectedId === glyph.id;
                  const related = relatedIds.has(glyph.id);
                  const opacity = related ? 1 : .25;
                  const loc = HIT_AREAS[glyph.id];
                  return (
                    <g key={glyph.id} data-concept={glyph.id}
                      opacity={opacity}
                      className="transition-opacity duration-300">
                      {glyph.dots.map((dot, i) => (
                        <circle key={glyph.id + "-" + i}
                          cx={dot.x} cy={dot.y}
                          r={selected ? 3.3 : 2.4} fill={glyph.color}/>
                      ))}
                      <text x={loc.labelX} y={loc.labelY}
                        fontSize="18" fontWeight={selected ? 700 : 600}
                        textAnchor="middle" fill={related ? glyph.color : "#607273"}>
                        {glyph.label}
                      </text>
                    </g>
                  );
                })}
                <g transform="translate(694 37)">
                  <rect width="220" height="58" rx="12"
                    fill="#0a2a2a" stroke="#205d50"/>
                  <text x="14" y="24" fill="#cffce3" fontSize="16">
                    Sunlight + CO₂ + H₂O
                  </text>
                  <text x="14" y="44" fill="#bfdfd4" fontSize="14">
                    → sugars + O₂
                  </text>
                </g>
              </svg>

              {story.glyphs.map(glyph => {
                const loc = HIT_AREAS[glyph.id];
                const selected = selection.selectedId === glyph.id;
                return (
                  <button type="button" key={glyph.id}
                    data-ae-hit={glyph.id}
                    aria-label={"Inspect " + glyph.label}
                    aria-pressed={selected}
                    onClick={() => select(glyph.id)}
                    title={"Inspect " + glyph.label}
                    style={{
                      left: (loc.x / story.width * 100) + "%",
                      top: (loc.y / story.height * 100) + "%",
                      width: (loc.width / story.width * 100) + "%",
                      height: (loc.height / story.height * 100) + "%",
                    }}
                    className={"absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl border-2 bg-transparent transition-colors " +
                      "hover:border-emerald-300/70 hover:bg-white/5 " +
                      "focus-visible:z-10 focus-visible:border-emerald-300 " +
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 " +
                      (selected ? "border-emerald-300/90 bg-emerald-300/5" : "border-transparent")}>
                    <span className="sr-only">Inspect {glyph.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-2" aria-label="Choose a photosynthesis object">
              {story.glyphs.map(glyph => (
                <button key={glyph.id} type="button"
                  aria-pressed={selection.selectedId === glyph.id}
                  onClick={() => select(glyph.id)}
                  className={"rounded-full border px-3 py-2 text-xs font-semibold transition-colors " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                    (selection.selectedId === glyph.id
                      ? "border-emerald-300 bg-emerald-900/60 text-white"
                      : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-emerald-500 hover:text-white")}>
                  {glyph.label}
                </button>
              ))}
            </div>
          </div>

          <aside aria-label="Selected object learning inspector"
            aria-live="polite"
            className="flex min-w-0 flex-col rounded-2xl border border-emerald-900/60 bg-[#10282a] p-5">
            {inspector ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[.17em] text-emerald-300">
                  DOT object inspector
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">
                  {inspector.label}
                </h3>
                <p className="mt-1 text-sm font-medium text-emerald-200">
                  {inspector.role} · {inspector.stageTitle}
                </p>
                <p className="mt-4 text-sm leading-6 text-slate-200">
                  {inspector.explanation}
                </p>
                <div className="mt-5 rounded-xl border border-emerald-700/40 bg-[#0b2021] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Think about it
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-100">
                    {inspector.question}
                  </p>
                </div>

                <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Connected DOT objects
                </h4>
                {inspector.connections.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-400">
                    No modeled connections in this simplified view.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {inspector.connections.map(connection => (
                      <button key={connection.id} type="button"
                        onClick={() => select(connection.otherId)}
                        className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3 text-left hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
                        <span className="block text-xs font-semibold text-emerald-300">
                          {connection.direction === "incoming" ? "← From " : "→ To "}
                          {connection.otherLabel}
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-slate-300">
                          {connection.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" onClick={() => stage(selection.stage)}
                  className="mt-5 rounded-xl border border-emerald-600/60 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
                  Return to stage overview
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-[.17em] text-emerald-300">
                  Guided object exploration
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">
                  {story.stages[selection.stage].title}: explore the scene
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-200">
                  {STAGE_SUMMARY[selection.stage]}
                </p>
                <div className="mt-5 rounded-xl border border-emerald-700/40 bg-[#0b2021] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Try this
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-100">
                    {FOCUS_NOTE[selection.stage]}
                  </p>
                </div>
                <p className="mt-5 text-sm leading-6 text-slate-400">
                  Select a dot-built object or one of the labeled buttons below the
                  diagram to reveal its role, question, and related objects.
                </p>
              </>
            )}
          </aside>
        </div>

        <div className="border-t border-emerald-900/50 bg-[#0b2123] px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Guided stages
              </p>
              <p className="mt-1 text-sm text-slate-300">
                Select a stage to return to its overview. Selecting an object
                automatically focuses the relevant stage.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={selection.stage === 0}
                onClick={() => stage(Math.max(0, selection.stage - 1) as PhotosynthesisStage)}
                className="rounded-xl border border-emerald-700/70 px-4 py-2 text-sm text-white disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-emerald-300">
                Previous
              </button>
              <button type="button" disabled={selection.stage === 2}
                onClick={() => stage(Math.min(2, selection.stage + 1) as PhotosynthesisStage)}
                className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-emerald-950 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-emerald-300">
                Next
              </button>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3" aria-label="Photosynthesis stage navigation">
            {story.stages.map(item => (
              <button key={item.index} type="button"
                aria-pressed={selection.stage === item.index}
                onClick={() => stage(item.index)}
                className={"rounded-xl border px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (selection.stage === item.index
                    ? "border-emerald-400 bg-emerald-900/60 text-white"
                    : "border-slate-700 bg-slate-900/50 text-slate-300 hover:border-emerald-700")}>
                <span className="block text-xs uppercase tracking-wider opacity-75">
                  Stage {item.index + 1}
                </span>
                <span className="mt-1 block font-semibold">{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="rounded-3xl border border-slate-800 bg-[#090f1d] p-5 sm:p-7"
        aria-label="Photosynthesis relationships summary">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
          Infographic · Relationship map
        </p>
        <h2 className="mt-1 text-xl font-semibold text-white">
          Explore each connection
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {story.flows.map(flow => {
            const active = highlightPhotosynthesisFlow(story, selection, flow.id);
            const from = story.glyphs.find(g => g.id === flow.from);
            const to = story.glyphs.find(g => g.id === flow.to);
            return (
              <div key={flow.id}
                className={"rounded-xl border p-3 transition-colors " +
                  (active ? "border-emerald-500 bg-emerald-950/40" : "border-slate-800 bg-slate-900/40")}>
                <p className="text-xs font-semibold text-emerald-300">
                  {flow.label}
                </p>
                <p className="mt-2 text-sm text-white">
                  {from?.label} → {to?.label}
                </p>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          This is an offline synthetic concept model. Connections are curated,
          not a molecular simulation. The selected object and stage change only
          local UI focus; no DOT project data or provider state is modified.
        </p>
      </section>
    </div>
  );
}
