"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import { ahRecipeById, AH_SEMANTIC_RECIPE_CATALOG } from "@/lib/semanticDotRecipeCatalog";
import type { AhCompiledPath } from "@/lib/semanticDotRecipes";
import type { DotFidelityMode, Point } from "@/lib/dotVisualFidelity";
import {
  aiCameraForFocus, aiChangeFocus, aiInitialFocus, aiModeForFocus,
  aiPartHitBox, aiSelectedPart, prepareAiFidelityBundle,
  type AiFocusAction,
} from "@/lib/cameraAwareDotFidelity";
import {
  AJ_DEVICE_PRESETS, prepareAjDotSource, compileAjDotProfile,
  type AjDeviceProfile, type AjDotView,
} from "@/lib/optimizedDotDensity";

type DeviceChoice = AjDeviceProfile | "auto";

function readViewportProfile(): AjDeviceProfile {
  if (window.matchMedia("(max-width: 620px)").matches) return "mobile";
  if (window.matchMedia("(min-width: 1150px)").matches) return "desktop";
  return "balanced";
}

function subscribeViewport(onChange: () => void): () => void {
  const mobile = window.matchMedia("(max-width: 620px)");
  const desktop = window.matchMedia("(min-width: 1150px)");
  mobile.addEventListener("change", onChange);
  desktop.addEventListener("change", onChange);
  return () => {
    mobile.removeEventListener("change", onChange);
    desktop.removeEventListener("change", onChange);
  };
}

function serverViewportProfile(): AjDeviceProfile {
  return "balanced";
}
const MODES: readonly DotFidelityMode[] = [
  "skeleton", "dot-stroke", "dot-illustration",
];

function svgPath(points: readonly Point[], closed: boolean): string {
  return points.length < 2 ? "" :
    "M " + points.map(p => p.x.toFixed(2) + " " + p.y.toFixed(2))
      .join(" L ") + (closed ? " Z" : "");
}

function DotLayer({ view, focusedId }: {
  readonly view: AjDotView;
  readonly focusedId: string | null;
}) {
  return (
    <g data-aj-tier={view.mode}>
      {view.parts.map(part => {
        // Deliberately preserve more contextual visibility than AI's dimming.
        const opacity = focusedId && part.id !== focusedId ? .46 : 1;
        return (
          <g key={part.id} opacity={opacity} pointerEvents="none">
            {part.fillRegions.map((region, i) => (
              <path key={"fill-" + i} d={svgPath(region, true)}
                fill={part.color} fillOpacity=".10"/>
            ))}
            {part.strokes.map((s: AhCompiledPath) => (
              <path key={s.id} d={svgPath(s.points, s.closed)}
                fill="none" stroke={s.color}
                strokeOpacity={s.role === "detail"
                  ? view.strokeOpacity * .64 : view.strokeOpacity}
                strokeWidth={s.role === "contour" ? 1.2 : .75}
                strokeLinejoin="round" strokeLinecap="round"/>
            ))}
            {part.dots.map((dot, i) => (
              <circle key={i} cx={dot.x} cy={dot.y}
                r={dot.role === "fill" ? .7 : view.dotRadius}
                fill={part.color}
                opacity={dot.role === "fill" ? .32 : 1}/>
            ))}
          </g>
        );
      })}
    </g>
  );
}

export default function AjDotPerformanceLab() {
  const [recipeId, setRecipeId] = useState("learning-rocket");
  const [focus, setFocus] = useState(aiInitialFocus);
  const [deviceChoice, setDeviceChoice] = useState<DeviceChoice>("auto");
  const viewportProfile = useSyncExternalStore(
    subscribeViewport, readViewportProfile, serverViewportProfile
  );
  const [outgoingMode, setOutgoingMode] = useState<DotFidelityMode | null>(null);

  const profile = deviceChoice === "auto" ? viewportProfile : deviceChoice;
  const recipe = useMemo(() => ahRecipeById(recipeId), [recipeId]);
  const ajSource = useMemo(() => prepareAjDotSource(recipe), [recipe]);
  const optimized = useMemo(() => compileAjDotProfile(ajSource, profile),
    [ajSource, profile]);
  const cameraBundle = useMemo(() => prepareAiFidelityBundle(recipe), [recipe]);
  const mode = aiModeForFocus(focus);
  const camera = aiCameraForFocus(cameraBundle, focus);
  const inspector = aiSelectedPart(cameraBundle, focus);
  const current = optimized.views[mode];

  // Keep at most two fidelity layers in the DOM during transitions.
  useEffect(() => {
    if (outgoingMode === null) return;
    const timer = window.setTimeout(() => setOutgoingMode(null), 465);
    return () => window.clearTimeout(timer);
  }, [outgoingMode, mode]);
  const dispatch = (action: AiFocusAction) => {
    const next = aiChangeFocus(cameraBundle, focus, action);
    const nextMode = aiModeForFocus(next);
    if (nextMode !== mode) setOutgoingMode(mode);
    setFocus(next);
  };
  const selectRecipe = (id: string) => {
    setRecipeId(id);
    setOutgoingMode(null);
    setFocus(aiInitialFocus());
  };
  const onHitKey = (event: KeyboardEvent<SVGGElement>, partId: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      dispatch({type:"select",partId});
    }
  };
  const outgoing = outgoingMode && outgoingMode !== mode
    ? optimized.views[outgoingMode] : null;
  const activePart = cameraBundle.views["dot-illustration"].parts.find(
    p => p.id === focus.selectedPartId
  );
  const contourHighlight = activePart?.strokes.filter(
    s => s.role === "contour"
  ) ?? [];

  return (
    <div className="aj-lab space-y-5">
      <section className="rounded-3xl border border-emerald-900/60 bg-[#102629] p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
          Curvature-aware dots · Device budgets · Stable semantic parts
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-white">
          Detail where it matters, not everywhere.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
          Compare the same DOT objects and camera depths across desktop,
          balanced and mobile point budgets. Only their presentation changes.
        </p>
        <div className="mt-5 flex flex-wrap gap-2" aria-label="Choose object">
          {AH_SEMANTIC_RECIPE_CATALOG.map(item => (
            <button key={item.id} type="button"
              onClick={() => selectRecipe(item.id)}
              aria-pressed={item.id === recipeId}
              className={"rounded-xl border px-4 py-2.5 text-sm font-semibold " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                (item.id === recipeId
                  ? "border-emerald-400 bg-emerald-900/60 text-white"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-600")}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2"
          aria-label="Device dot budget preset">
          {(["auto", "desktop", "balanced", "mobile"] as const).map(option => (
            <button key={option} type="button"
              onClick={() => setDeviceChoice(option)}
              aria-pressed={deviceChoice === option}
              className={"rounded-full border px-4 py-2 text-xs font-semibold " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                (deviceChoice === option
                  ? "border-emerald-300 bg-emerald-950 text-emerald-100"
                  : "border-slate-700 bg-[#071a1c] text-slate-300")}>
              {option === "auto" ? "Auto viewport"
                : AJ_DEVICE_PRESETS[option].label}
            </button>
          ))}
          <span className="text-xs text-slate-400">
            Effective: {AJ_DEVICE_PRESETS[profile].label} · Max {optimized.maximumDots} points
          </span>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 rounded-3xl border border-emerald-900/50 bg-[#071a1c] p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                {focus.phase === "deep" ? "Deep Inspect · Adaptive Illustration"
                  : focus.phase === "focus" ? "Object Focus · Adaptive Stroke"
                    : "Overview · Adaptive Skeleton"}
              </p>
              <h3 className="mt-1 text-xl font-semibold text-white">
                {recipe.label}
              </h3>
            </div>
            <span className="rounded-lg border border-slate-700 px-3 py-2 font-mono text-xs text-emerald-200"
              data-aj-count={current.dotCount}>
              {current.dotCount} dots · {camera.zoom.toFixed(2)}×
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-emerald-950 bg-[#061416]">
            <svg viewBox={"0 0 " + recipe.viewport.width + " " +
              recipe.viewport.height}
              role="group" aria-label={"Curvature-aware DOT scene: "+recipe.label}
              className="aspect-[4/3] w-full">
              <g className="aj-camera-world"
                data-aj-camera={focus.phase}
                style={{
                  transform: "translate("+camera.x+"px,"+camera.y+
                    "px) scale("+camera.zoom+")",
                  transformOrigin: "0px 0px",
                }}>
                {outgoing && (
                  <g className="aj-outgoing-layer" aria-hidden="true"
                    pointerEvents="none">
                    <DotLayer view={outgoing} focusedId={focus.selectedPartId}/>
                  </g>
                )}
                <g key={mode} className={outgoing ? "aj-incoming-layer" : ""}
                  aria-hidden="true" pointerEvents="none">
                  <DotLayer view={current} focusedId={focus.selectedPartId}/>
                </g>
                {activePart && contourHighlight.length > 0 && (
                  <g className="aj-contour-focus" aria-hidden="true"
                    pointerEvents="none" data-aj-contour-focus={activePart.id}>
                    {contourHighlight.map(path => (
                      <path key={path.id}
                        d={svgPath(path.points,path.closed)}
                        fill="none" stroke={activePart.color}
                        strokeWidth="3.5" strokeOpacity=".34"
                        strokeLinejoin="round" strokeLinecap="round"/>
                    ))}
                  </g>
                )}
                <g aria-label="Selectable semantic DOT parts">
                  {cameraBundle.views["dot-illustration"].parts.map(part => {
                    const hit = aiPartHitBox(part);
                    return (
                      <g role="button" tabIndex={0}
                        key={part.id} data-aj-hit={part.id}
                        aria-label={"Focus "+part.label}
                        aria-pressed={focus.selectedPartId === part.id}
                        onClick={() => dispatch({type:"select",partId:part.id})}
                        onKeyDown={event => onHitKey(event, part.id)}
                        className="aj-hit-target cursor-pointer outline-none">
                        <rect x={hit.x} y={hit.y} width={hit.width}
                          height={hit.height} rx="6"
                          fill="transparent" stroke="transparent"/>
                      </g>
                    );
                  })}
                </g>
              </g>
            </svg>
          </div>
          <nav className="mt-4 grid grid-cols-3 gap-2"
            aria-label="Change inspection depth">
            {(["overview","focus","deep"] as const).map(phase => (
              <button key={phase} type="button"
                disabled={phase !== "overview" && !inspector}
                onClick={() => dispatch(phase === "overview"
                  ? {type:"overview"}
                  : phase === "focus" ? {type:"focus"} : {type:"deepen"})}
                aria-pressed={focus.phase === phase}
                className={"rounded-xl border px-3 py-3 text-left text-sm " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  "disabled:cursor-not-allowed disabled:opacity-40 " +
                  (focus.phase === phase
                    ? "border-emerald-400 bg-emerald-900/45 text-white"
                    : "border-slate-700 bg-[#071719] text-slate-300")}>
                {phase === "overview" ? "Overview"
                  : phase === "focus" ? "Object Focus" : "Deep Inspect"}
              </button>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Select object parts">
            {recipe.parts.map(part => (
              <button key={part.id} type="button"
                onClick={() => dispatch({type:"select",partId:part.id})}
                aria-pressed={focus.selectedPartId === part.id}
                className={"rounded-full border px-3 py-2 text-xs " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (focus.selectedPartId === part.id
                    ? "border-emerald-300 bg-emerald-900/50 text-white"
                    : "border-slate-700 bg-slate-950 text-slate-300")}>
                {part.label}
              </button>
            ))}
          </div>
        </div>

        <aside aria-live="polite" aria-label="DOT performance and learning inspector"
          className="rounded-3xl border border-emerald-900/60 bg-[#0e2828] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
            Semantic object inspector
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-white">
            {inspector?.label ?? "Whole object"}
          </h3>
          <p className="mt-3 text-sm leading-6 text-slate-200">
            {inspector?.meaning ?? recipe.description}
          </p>
          <div className="mt-5 rounded-xl border border-emerald-900/70 bg-[#071e20] p-4">
            <h4 className="text-sm font-semibold text-emerald-200">
              Active rendering budget
            </h4>
            <p className="mt-3 font-mono text-sm text-white">
              {current.dotCount} / {optimized.maximumDots} dots
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-emerald-400"
                style={{width:(100*current.dotCount/optimized.maximumDots)+"%"}}/>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-300">
              {AJ_DEVICE_PRESETS[profile].description}.
              Curvature-aware path sampling with shared DOT coordinates.
              The accepted AH Illustration uses {optimized.sourceAHDotCount} points.
            </p>
          </div>
          <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Semantic parts remain connected
          </h4>
          <div className="mt-3 flex flex-col gap-2">
            {recipe.parts.map(part => (
              <button key={part.id} type="button"
                aria-pressed={focus.selectedPartId === part.id}
                onClick={() => dispatch({type:"select",partId:part.id})}
                className={"rounded-xl border p-3 text-left " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 " +
                  (focus.selectedPartId === part.id
                    ? "border-emerald-400 bg-emerald-900/40"
                    : "border-slate-700 bg-slate-950/70")}>
                <span className="text-sm font-semibold text-white">
                  {part.label}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-400">
            Scene and meaning remain unchanged. Rendering presets are offline
            approximations of device capability—not measured frame rates.
          </p>
        </aside>
      </section>
    </div>
  );
}
