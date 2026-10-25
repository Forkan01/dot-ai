"use client";

import { useState } from "react";
import type { KeyboardEvent } from "react";
import type {
  PhotosynthesisConcept, PhotosynthesisStage,
  PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";
import {
  highlightPhotosynthesisFlow, inspectPhotosynthesisObject,
} from "@/lib/photosynthesisObjectInspection";
import {
  afStartingFocus, afChangeFocus, afCameraForSelection,
  afObjectHitBox, afDotBounds, afSelectedKnowledge,
  type AfFocusAction, type AfFocusState,
} from "@/lib/photosynthesisGuidedFocus";

interface Props {
  readonly story: PhotosynthesisVisualStory;
}

function conceptName(story: PhotosynthesisVisualStory,
  id: PhotosynthesisConcept): string {
  return story.glyphs.find(g => g.id === id)?.label ?? id;
}

export default function AfGuidedObjectFocus({ story }: Props) {
  const [focus, setFocus] = useState<AfFocusState>(afStartingFocus);
  const send = (action: AfFocusAction) =>
    setFocus(current => afChangeFocus(story, current, action));
  const details = inspectPhotosynthesisObject(story, focus.selectedId);
  const knowledge = afSelectedKnowledge(story, focus.selectedId);
  const camera = afCameraForSelection(story, focus);
  const highlighted = new Set<PhotosynthesisConcept>(
    details
      ? [details.id, ...details.connections.map(edge => edge.otherId)]
      : story.stages[focus.stage].focusConcepts
  );
  const select = (id: PhotosynthesisConcept) => send({ type: "select", id });
  const onGlyphKey = (
    e: KeyboardEvent<SVGGElement>, id: PhotosynthesisConcept
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select(id);
    }
  };

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-emerald-900/60 bg-[#081b1e]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950 px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-300">
              Explore · Guided object focus
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              Look closer at photosynthesis
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Select a DOT object, follow its connections, and go deeper without
              leaving the scene. Keyboard users can also choose the labeled
              object buttons below the illustration.
            </p>
          </div>
          <span className="rounded-full border border-emerald-800 bg-emerald-950/70 px-3 py-2 text-xs font-semibold text-emerald-200">
            {details ? "Focused: " + details.label : "Stage " + (focus.stage + 1)}
          </span>
        </header>

        <div className="grid gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-6">
          <div className="min-w-0">
            <div className="relative aspect-[12/7] overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#071417]">
              <svg viewBox="0 0 960 560"
                aria-label="DOT photosynthesis scene. Select objects to smoothly focus the camera."
                role="group" className="block h-full w-full">
                <defs>
                  <radialGradient id="af-background" cx="50%" cy="45%" r="65%">
                    <stop offset="0%" stopColor="#14583c" stopOpacity=".32"/>
                    <stop offset="100%" stopColor="#071417" stopOpacity="0"/>
                  </radialGradient>
                  <marker id="af-flow-arrow" viewBox="0 0 10 10"
                    refX="8" refY="5" markerWidth="5" markerHeight="5"
                    orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10Z" fill="#a5b4b6"/>
                  </marker>
                </defs>
                <rect x="0" y="0" width="960" height="560"
                  fill="url(#af-background)"/>
                <g className="af-camera-world" style={{
                  transform: "translate(" + camera.x + "px," + camera.y +
                    "px) scale(" + camera.zoom + ")",
                  transformOrigin: "0px 0px",
                }} data-af-camera={focus.selectedId ?? "overview"}>
                  <path d="M 300 463 Q 490 449 660 463"
                    stroke="#557347" strokeWidth="2" fill="none"
                    strokeDasharray="4 11" opacity=".65"/>
                  <text x="618" y="510" fill="#9bb5a8" fontSize="16">
                    Soil
                  </text>
                  {story.flows.map(flow => {
                    const active = highlightPhotosynthesisFlow(
                      story, focus, flow.id
                    );
                    return (
                      <g key={flow.id} opacity={active ? 1 : .10}
                        className="af-flow">
                        <path d={flow.path} fill="none"
                          stroke={flow.color} strokeWidth={active ? 4 : 2}
                          strokeLinecap="round" strokeDasharray="4 10"
                          markerEnd="url(#af-flow-arrow)"/>
                        {active && (
                          <circle r="5.5" fill={flow.color}
                            className="af-traveling-dot">
                            <animateMotion path={flow.path} dur="3.2s"
                              repeatCount="indefinite"/>
                          </circle>
                        )}
                      </g>
                    );
                  })}
                  {story.glyphs.map(glyph => {
                    const active = highlighted.has(glyph.id);
                    const selected = focus.selectedId === glyph.id;
                    const bounds = afObjectHitBox(glyph);
                    return (
                      <g key={glyph.id}
                        role="button" tabIndex={0}
                        aria-label={"Inspect " + glyph.label}
                        aria-pressed={selected}
                        data-af-object={glyph.id}
                        onClick={() => select(glyph.id)}
                        onKeyDown={e => onGlyphKey(e, glyph.id)}
                        className="af-object cursor-pointer outline-none"
                        opacity={active ? 1 : .26}>
                        <rect x={bounds.x} y={bounds.y}
                          width={bounds.width} height={bounds.height}
                          rx={10} fill="transparent"
                          stroke={selected ? "#6ee7b7" : "transparent"}
                          strokeWidth={selected ? 2 : 0}
                          className="af-object-hit"/>
                        <g pointerEvents="none">
                          {glyph.dots.map((point, i) => (
                            <circle key={glyph.id + "-" + i}
                              cx={point.x} cy={point.y}
                              r={selected ? 3.3 : 2.5}
                              fill={glyph.color}/>
                          ))}
                          <text x={afDotBounds(glyph).centerX}
                            y={afDotBounds(glyph).maxY + 29}
                            textAnchor="middle" fontSize="19" fontWeight="600"
                            fill={active ? glyph.color : "#91a4a0"}>
                            {glyph.label}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>
              </svg>
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-emerald-900/80 bg-[#071417]/90 px-3 py-1.5 text-xs text-emerald-200">
                {focus.selectedId
                  ? "Camera zoom " + camera.zoom.toFixed(2) + "×"
                  : "Overview · Full scene"}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2"
              aria-label="Choose a DOT object">
              {story.glyphs.map(glyph => (
                <button type="button" key={glyph.id}
                  aria-pressed={focus.selectedId === glyph.id}
                  onClick={() => select(glyph.id)}
                  className={"rounded-full border px-3 py-2 text-xs font-semibold " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                    (focus.selectedId === glyph.id
                      ? "border-emerald-300 bg-emerald-950 text-white"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500")}>
                  {glyph.label}
                </button>
              ))}
            </div>
            <nav className="mt-4 flex flex-wrap items-center gap-2 text-xs"
              aria-label="Object navigation trail">
              <span className="text-slate-400">Journey</span>
              <button type="button" onClick={() => send({ type: "reset" })}
                className="rounded-md border border-slate-700 px-2 py-1.5 text-slate-200 hover:border-emerald-400">
                Overview
              </button>
              {focus.trail.map((id, index) => (
                <span key={index + "-" + id} className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-emerald-400">→</span>
                  <button type="button" onClick={() => select(id)}
                    className="rounded-md border border-slate-700 px-2 py-1.5 text-white hover:border-emerald-400">
                    {conceptName(story, id)}
                  </button>
                </span>
              ))}
              {focus.selectedId && (
                <button type="button" onClick={() => send({ type: "back" })}
                  className="rounded-md border border-emerald-800 px-3 py-1.5 text-emerald-200 hover:bg-emerald-900/50">
                  Back
                </button>
              )}
            </nav>
          </div>

          <aside aria-live="polite" aria-label="Focused DOT object inspector"
            className="flex min-w-0 flex-col rounded-2xl border border-emerald-900/70 bg-[#10282a] p-5">
            {details && knowledge ? (
              <>
                <p className="text-xs font-bold uppercase tracking-[.17em] text-emerald-300">
                  Selected DOT object
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">{details.label}</h3>
                <p className="mt-1 text-sm font-medium text-emerald-200">
                  {details.role} · {details.stageTitle}
                </p>
                <p className="mt-4 text-sm leading-6 text-slate-200">
                  {details.explanation}
                </p>
                <button type="button" onClick={() => send({ type: "toggle-deep" })}
                  aria-expanded={focus.deepView}
                  aria-controls="af-deeper-view"
                  className="mt-5 rounded-xl border border-emerald-500/70 bg-emerald-950/70 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-emerald-900/60 focus-visible:outline-2 focus-visible:outline-emerald-200">
                  {focus.deepView ? "Close detailed view" : "Look closer inside this concept"}
                </button>
                <div id="af-deeper-view" hidden={!focus.deepView}
                  className="mt-3 rounded-xl border border-emerald-800 bg-[#091e21] p-3"
                  data-af-deep={focus.deepView ? "open" : "closed"}>
                  <h4 className="text-base font-semibold text-emerald-100">
                    {knowledge.deeperTitle}
                  </h4>
                  {(() => {
                    const glyph = story.glyphs.find(g => g.id === details.id);
                    if (!glyph) return null;
                    const b = afDotBounds(glyph);
                    return (
                      <svg role="img"
                        aria-label={"Magnified original DOT points of " + glyph.label}
                        viewBox={(b.minX - 32) + " " + (b.minY - 32) + " " +
                          (b.width + 64) + " " + (b.height + 64)}
                        className="mt-3 h-36 w-full rounded-lg bg-[#071417]">
                        {glyph.dots.map((p, i) => (
                          <circle key={i} cx={p.x} cy={p.y}
                            r="3.5" fill={glyph.color}/>
                        ))}
                      </svg>
                    );
                  })()}
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-200">
                    {knowledge.observations.map(note => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                  <p className="mt-4 text-xs leading-5 text-emerald-200">
                    {knowledge.keyFact}
                  </p>
                </div>
                <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Follow a connection
                </h4>
                <div className="mt-3 flex flex-col gap-2">
                  {details.connections.map(edge => (
                    <button type="button" key={edge.id}
                      data-af-follow={edge.otherId}
                      onClick={() => send({ type: "follow", id: edge.otherId })}
                      className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-left hover:border-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-200">
                      <span className="block text-sm font-semibold text-emerald-200">
                        {edge.direction === "incoming" ? "← From " : "→ To "}
                        {edge.otherLabel}
                      </span>
                      <span className="mt-1 block text-xs text-slate-300">
                        {edge.label}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-5 rounded-xl bg-[#091e21] p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                    Think about it
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-200">
                    {details.question}
                  </p>
                </div>
                <button type="button" onClick={() => send({
                  type: "stage", stage: focus.stage,
                })}
                  className="mt-4 rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200">
                  Return to stage overview
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-[.17em] text-emerald-300">
                  Guided Explore overview
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">
                  {story.stages[focus.stage].title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-200">
                  {story.stages[focus.stage].teachingNote}
                </p>
                <div className="mt-5 rounded-xl border border-emerald-700/40 bg-[#091e21] p-4">
                  <p className="text-xs font-semibold uppercase text-emerald-300">
                    Try this
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-200">
                    Select one object to move the DOT camera toward it,
                    or choose a linked object to follow its relationship.
                  </p>
                </div>
              </>
            )}
          </aside>
        </div>

        <div className="border-t border-emerald-900/60 px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                Guided teaching stages
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Stage selection returns to the full scene.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={focus.stage === 0}
                onClick={() => send({
                  type: "stage",
                  stage: Math.max(0, focus.stage - 1) as PhotosynthesisStage,
                })}
                className="rounded-xl border border-emerald-700 px-4 py-2 text-sm text-white disabled:opacity-30">
                Previous
              </button>
              <button type="button" disabled={focus.stage === 2}
                onClick={() => send({
                  type: "stage",
                  stage: Math.min(2, focus.stage + 1) as PhotosynthesisStage,
                })}
                className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-emerald-950 disabled:opacity-30">
                Next
              </button>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {story.stages.map(item => (
              <button key={item.index} type="button"
                aria-pressed={focus.selectedId === null && focus.stage === item.index}
                onClick={() => send({ type: "stage", stage: item.index })}
                className={"rounded-xl border px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-emerald-300 " +
                  (focus.selectedId === null && focus.stage === item.index
                    ? "border-emerald-300 bg-emerald-900/50 text-white"
                    : "border-slate-700 bg-slate-950 text-slate-300")}>
                <span className="block text-xs uppercase opacity-70">
                  Stage {item.index + 1}
                </span>
                <span className="mt-1 block font-semibold">{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
          Relationship overview
        </p>
        <h2 className="mt-1 text-xl font-semibold text-white">
          Inputs and products stay connected
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {story.flows.map(flow => {
            const from = story.glyphs.find(g => g.id === flow.from);
            const to = story.glyphs.find(g => g.id === flow.to);
            const active = highlightPhotosynthesisFlow(story, focus, flow.id);
            return (
              <div key={flow.id}
                className={"rounded-xl border p-3 " +
                  (active ? "border-emerald-500 bg-emerald-950/40"
                    : "border-slate-800 bg-slate-900/30")}>
                <p className="text-xs font-semibold text-emerald-200">
                  {flow.label}
                </p>
                <p className="mt-2 text-sm text-slate-100">
                  {from?.label} → {to?.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
