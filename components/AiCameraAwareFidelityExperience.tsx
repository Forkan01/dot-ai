"use client";

import { useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import type { AhCompiledPath, AhCompiledRecipe } from "@/lib/semanticDotRecipes";
import type { DotFidelityMode, Point } from "@/lib/dotVisualFidelity";
import {
  AI_FIDELITY_PHASES, aiCameraForFocus, aiChangeFocus,
  aiInitialFocus, aiModeForFocus, aiPartHitBox, aiSelectedPart,
  prepareAiFidelityBundle,
  type AiFocusAction, type AiFocusPhase,
} from "@/lib/cameraAwareDotFidelity";

const PHASES: readonly AiFocusPhase[] = [
  "overview", "focus", "deep",
];
const MODE_ORDER: readonly DotFidelityMode[] = [
  "skeleton", "dot-stroke", "dot-illustration",
];

function pathData(points: readonly Point[], closed: boolean): string {
  if (points.length < 2) return "";
  return "M " + points.map(p => p.x.toFixed(2) + " " + p.y.toFixed(2))
    .join(" L ") + (closed ? " Z" : "");
}

function showStroke(stroke: AhCompiledPath, view: AhCompiledRecipe) {
  return (
    <path key={stroke.id} d={pathData(stroke.points, stroke.closed)}
      fill="none" stroke={stroke.color}
      strokeOpacity={stroke.role === "detail"
        ? view.strokeOpacity * 0.65 : view.strokeOpacity}
      strokeWidth={stroke.role === "contour" ? 1.25 : 0.85}
      strokeLinecap="round" strokeLinejoin="round"/>
  );
}

export default function AiCameraAwareFidelityExperience() {
  const [recipeId, setRecipeId] = useState("learning-rocket");
  const [focus, setFocus] = useState(aiInitialFocus);
  const recipe = useMemo(() => ahRecipeById(recipeId), [recipeId]);
  const bundle = useMemo(() => prepareAiFidelityBundle(recipe), [recipe]);
  const mode = aiModeForFocus(focus);
  const view = bundle.views[mode];
  const inspector = aiSelectedPart(bundle, focus);
  const camera = aiCameraForFocus(bundle, focus);
  const sourceGeometry = bundle.views["dot-illustration"];
  const send = (action: AiFocusAction) =>
    setFocus(current => aiChangeFocus(bundle, current, action));
  const selectRecipe = (id: string) => {
    setRecipeId(id);
    setFocus(aiInitialFocus());
  };
  const selectPart = (partId: string) => send({type:"select", partId});
  const onObjectKey = (e: KeyboardEvent<SVGGElement>, partId: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectPart(partId);
    }
  };

  return (
    <div className="ai-fidelity space-y-6">
      <section className="rounded-3xl border border-emerald-900/60 bg-[#0c2124] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-300">
              Explore · Camera-aware object detail
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              Follow an object from outline to illustration
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Overview starts with the object&apos;s DOT skeleton. Selecting a named
              part focuses the camera and refines its contours. Deep Inspect
              reveals the detailed DOT illustration automatically.
            </p>
          </div>
          <span className="rounded-full border border-emerald-700 bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-emerald-200">
            Offline · No provider requests
          </span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Select a semantic recipe">
          {AH_SEMANTIC_RECIPE_CATALOG.map(item => (
            <button key={item.id} type="button"
              onClick={() => selectRecipe(item.id)}
              aria-pressed={item.id === recipeId}
              className={"rounded-xl border px-4 py-3 text-left " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                (recipeId === item.id
                  ? "border-emerald-400 bg-emerald-900/50 text-white"
                  : "border-slate-700 bg-[#081518] text-slate-300 hover:border-emerald-600")}>
              <span className="text-xs uppercase tracking-wider text-emerald-300">
                {item.category}
              </span>
              <span className="mt-1 block font-semibold">{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_345px]">
        <div className="min-w-0 rounded-3xl border border-emerald-900/50 bg-[#081a1d] p-3 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 px-2 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-emerald-300">
                {AI_FIDELITY_PHASES[focus.phase].title}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                {bundle.recipe.label}
              </h2>
            </div>
            <span className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-emerald-200">
              {view.dotCount} dots · {camera.zoom.toFixed(2)}× zoom
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-emerald-950 bg-[#061418]">
            <svg viewBox={"0 0 " + recipe.viewport.width + " " + recipe.viewport.height}
              role="group" aria-label={"DOT scene: " + recipe.label +
                ". Use Tab and Enter to select a named object part."}
              className="block aspect-[4/3] w-full">
              <g className="ai-camera-world" style={{
                transform: "translate(" + camera.x + "px," + camera.y +
                  "px) scale(" + camera.zoom + ")",
                transformOrigin: "0px 0px",
              }} data-ai-camera={focus.phase}>
                {MODE_ORDER.map(tier => {
                  const layer = bundle.views[tier];
                  const active = tier === mode;
                  return (
                    <g key={tier}
                      aria-hidden="true" pointerEvents="none"
                      data-ai-tier={tier}
                      className="ai-fidelity-layer"
                      opacity={active ? 1 : 0}>
                      {layer.parts.map(part => {
                        const dimmed = inspector !== null &&
                          inspector.id !== part.id;
                        return (
                          <g key={part.id} opacity={dimmed ? 0.22 : 1}
                            className="ai-fidelity-part">
                            {part.fillRegions.map((region, i) => (
                              <path key={"fill-" + i}
                                d={pathData(region, true)}
                                fill={part.color} fillOpacity=".11"/>
                            ))}
                            {part.strokes.map(stroke => showStroke(stroke, layer))}
                            {part.dots.map((dot, i) => (
                              <circle key={i}
                                cx={dot.x} cy={dot.y}
                                r={dot.role === "fill"
                                  ? 0.75 : layer.dotRadius}
                                fill={part.color}
                                opacity={dot.role === "fill" ? 0.36
                                  : dot.role === "detail" ? 0.72 : 1}/>
                            ))}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
                <g aria-label="Interactive semantic DOT parts">
                  {sourceGeometry.parts.map(part => {
                    const box = aiPartHitBox(part);
                    const active = inspector?.id === part.id;
                    return (
                      <g key={part.id} role="button" tabIndex={0}
                        aria-pressed={active}
                        aria-label={"Focus " + part.label}
                        data-ai-hit={part.id}
                        onClick={() => selectPart(part.id)}
                        onKeyDown={event => onObjectKey(event, part.id)}
                        className="ai-part-hit cursor-pointer outline-none">
                        <rect x={box.x} y={box.y} width={box.width}
                          height={box.height} rx={7}
                          fill="transparent" strokeWidth={active ? 1.5 : 0}
                          stroke={active ? "#6ee7b7" : "transparent"}/>
                      </g>
                    );
                  })}
                </g>
              </g>
            </svg>
          </div>

          <p className="mt-3 px-2 text-xs leading-5 text-slate-400">
            The geometry stays tied to the same semantic parts. Each fidelity
            layer fades into the next while the camera moves to the chosen part.
          </p>

          <nav className="mt-4 grid grid-cols-3 gap-2"
            aria-label="Select exploration depth">
            {PHASES.map(phase => {
              const disabled = phase !== "overview" && !inspector;
              return (
                <button key={phase} type="button"
                  disabled={disabled}
                  aria-pressed={focus.phase === phase}
                  onClick={() => send(phase === "overview"
                    ? {type:"overview"}
                    : phase === "focus"
                      ? {type:"focus"} : {type:"deepen"})}
                  className={"rounded-xl border px-3 py-3 text-left " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                    "disabled:cursor-not-allowed disabled:opacity-35 " +
                    (focus.phase === phase
                      ? "border-emerald-400 bg-emerald-900/55 text-white"
                      : "border-slate-700 bg-[#061417] text-slate-300 hover:border-emerald-700")}>
                  <span className="block text-xs uppercase tracking-wide opacity-70">
                    {phase === "overview" ? "Step 1" : phase === "focus" ? "Step 2" : "Step 3"}
                  </span>
                  <span className="mt-1 block text-sm font-semibold">
                    {phase === "overview" ? "Overview"
                      : phase === "focus" ? "Object Focus" : "Deep Inspect"}
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2"
            aria-label="Select named object parts">
            {bundle.recipe.parts.map(part => (
              <button key={part.id} type="button"
                onClick={() => selectPart(part.id)}
                aria-pressed={inspector?.id === part.id}
                className={"rounded-full border px-3 py-2 text-xs font-semibold " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (inspector?.id === part.id
                    ? "border-emerald-300 bg-emerald-900/55 text-white"
                    : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-emerald-700")}>
                {part.label}
              </button>
            ))}
          </div>
        </div>

        <aside aria-label="Guided DOT object inspector"
          aria-live="polite"
          className="min-w-0 rounded-3xl border border-emerald-900/50 bg-[#10282a] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
            Camera-aware learning
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-white">
            {inspector?.label ?? "Whole scene overview"}
          </h3>
          <p className="mt-3 text-sm leading-6 text-slate-200">
            {inspector?.meaning ?? bundle.recipe.description}
          </p>
          <div className="mt-5 rounded-xl border border-emerald-800/70 bg-[#081f21] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              {AI_FIDELITY_PHASES[focus.phase].title}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-100">
              {AI_FIDELITY_PHASES[focus.phase].educationalIntent}
            </p>
            <p className="mt-3 font-mono text-xs text-emerald-200">
              {view.mode} · {camera.zoom.toFixed(2)}× · {view.dotCount} dots
            </p>
          </div>
          {inspector ? (
            <div className="mt-5 space-y-3">
              {focus.phase !== "deep" ? (
                <button type="button"
                  onClick={() => send({type:"deepen"})}
                  className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-left text-sm font-semibold text-emerald-950 hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
                  Look closer · Reveal detailed dots
                </button>
              ) : (
                <button type="button"
                  onClick={() => send({type:"focus"})}
                  className="w-full rounded-xl border border-emerald-500 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-emerald-900/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
                  Back to object focus
                </button>
              )}
              <button type="button"
                onClick={() => send({type:"overview"})}
                className="w-full rounded-xl border border-slate-600 px-4 py-2.5 text-sm text-white hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-emerald-300">
                Return to overview
              </button>
            </div>
          ) : (
            <p className="mt-5 text-sm leading-6 text-slate-400">
              Choose a DOT part in the scene, or use its labeled button below
              the drawing. The camera will focus it and increase contour detail.
            </p>
          )}
          <h4 className="mt-6 text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Semantic parts
          </h4>
          <div className="mt-3 flex flex-col gap-2">
            {bundle.recipe.parts.map(part => (
              <button key={part.id} type="button"
                aria-pressed={inspector?.id === part.id}
                onClick={() => selectPart(part.id)}
                className={"rounded-xl border p-3 text-left " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (inspector?.id === part.id
                    ? "border-emerald-400 bg-emerald-900/45"
                    : "border-slate-700 bg-slate-950/60 hover:border-emerald-500")}>
                <span className="block text-sm font-semibold text-white">
                  {part.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-slate-400">
                  {part.meaning}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-400">
            Illustrative semantic geometry, not an accurate physics simulation
            or an AI-generated cross-section. No saved scenes are changed.
          </p>
        </aside>
      </section>
    </div>
  );
}
