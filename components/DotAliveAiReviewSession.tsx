"use client";

import { useMemo, useState, type JSX } from "react";
import type { AmValidatedProposal } from "@/lib/safeVisualPlanning";
import {
  prepareAjDotSource, compileAjDotProfile,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import type { StudentLearningIntent } from "@/lib/studentLearningRoutes";
import type { Point } from "@/lib/dotVisualFidelity";

export interface DotAliveAiReviewSessionProps {
  readonly proposal: AmValidatedProposal;
  readonly intent: StudentLearningIntent;
  readonly onClose: () => void;
}

function drawPath(points: readonly Point[], closed: boolean): string {
  return points.length < 2 ? "" :
    "M " + points.map(p => p.x.toFixed(2) + " " + p.y.toFixed(2))
      .join(" L ") + (closed ? " Z" : "");
}

/**
 * C8A review-only, in-page DOT visual search. Reuses the existing AH/AJ DOT
 * renderer/point compiler, not an image, iframe, or uncontrolled SVG markup.
 * The model's proposed educational claims are NOT independently verified.
 */
export default function DotAliveAiReviewSession({
  proposal, intent, onClose,
}: DotAliveAiReviewSessionProps): JSX.Element {
  const [approved, setApproved] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [focusPartId, setFocusPartId] = useState<string | null>(null);
  const [profile, setProfile] = useState<AjDeviceProfile>("balanced");
  const result = useMemo(
    () => compileAjDotProfile(prepareAjDotSource(proposal.plan.recipe), profile),
    [proposal, profile],
  );
  const view = result.views["dot-illustration"];
  const step = proposal.plan.steps[stepIndex];
  const focused = intent === "infographic" ? step.partId : focusPartId;
  const part = proposal.plan.recipe.parts.find(item => item.id === focusPartId);

  return (
    <main aria-label="AI-generated DOT visual proposal review"
      data-dot-ai-visual-review={intent}
      className="h-[100dvh] min-h-[440px] w-full overflow-y-auto bg-[#07101e] px-4 pb-12 pt-[max(5.5rem,env(safe-area-inset-top))] text-white sm:px-8">
      <header className="fixed inset-x-0 top-0 z-[70] flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#07101e]/95 px-4 py-3 backdrop-blur-xl sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="rounded-full border border-cyan-200/45 bg-[#10324c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1c4868] focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <span className="text-xs font-semibold text-amber-200 sm:text-sm">
          AI visual proposal · Review required
        </span>
      </header>

      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">
          DOT AI · {intent === "explore" ? "Explore" : "Infographic"} · Local Gemini pilot
        </p>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
          {proposal.plan.topic}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-200">
          {proposal.plan.summary}
        </p>
        <p className="mt-3 max-w-3xl text-xs leading-5 text-amber-200">
          Model-generated draft. Its geometry and educational explanations
          have passed structural validation, but visual fidelity, accuracy and
          scientific claims have not been independently verified.
        </p>

        {!approved ? (
          <section aria-label="Review AI lesson before rendering"
            className="mt-6 rounded-3xl border border-cyan-200/20 bg-[#0e2238] p-5 sm:p-7">
            <h2 className="text-lg font-semibold">Review the proposed learning steps</h2>
            <ol className="mt-4 grid gap-3 md:grid-cols-2">
              {proposal.plan.steps.map((item, index) => (
                <li key={item.partId}
                  className="rounded-xl border border-white/10 bg-white/[.04] p-4">
                  <p className="text-xs text-cyan-200">Part {index + 1}</p>
                  <h3 className="mt-1 font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {item.explanation}
                  </p>
                </li>
              ))}
            </ol>
            <button type="button"
              onClick={() => setApproved(true)}
              className="mt-6 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Render temporary DOT preview
            </button>
            <p className="mt-3 text-xs leading-5 text-slate-400">
              This is a temporary, local-browser preview—not a saved scene,
              independently verified explanation, or physical simulation.
            </p>
          </section>
        ) : (
          <section aria-label="Temporary AI DOT learning preview"
            className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(250px,320px)]">
            <div className="min-w-0 rounded-3xl border border-cyan-200/20 bg-[#0b1b2a] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  DOT point illustration
                </h2>
                <span className="text-xs text-cyan-100">
                  {view.dotCount} DOT points
                </span>
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#06151c]">
                <svg viewBox={"0 0 " + view.viewport.width + " " + view.viewport.height}
                  className="block aspect-[4/3] w-full"
                  role="img"
                  aria-label={"AI-proposed DOT illustration for " + proposal.plan.topic}>
                  {view.parts.map(item => (
                    <g key={item.id}
                      opacity={focused && focused !== item.id ? 0.22 : 1}>
                      {item.fillRegions.map((region, index) => (
                        <path key={"fill-" + index}
                          d={drawPath(region, true)} fill={item.color}
                          fillOpacity=".12" />
                      ))}
                      {item.strokes.map(path => (
                        <path key={path.id} d={drawPath(path.points, path.closed)}
                          fill="none" stroke={item.color}
                          strokeOpacity={view.strokeOpacity} strokeWidth="1.2"
                          strokeLinejoin="round" strokeLinecap="round" />
                      ))}
                      {item.dots.map((dot, index) => (
                        <circle key={index} cx={dot.x} cy={dot.y}
                          r={dot.role === "fill" ? 0.7 : view.dotRadius}
                          fill={item.color}
                          opacity={dot.role === "fill" ? 0.34 : 1} />
                      ))}
                    </g>
                  ))}
                </svg>
              </div>
              <div className="mt-4 flex flex-wrap gap-2" role="group"
                aria-label="DOT rendering density">
                {(["mobile", "balanced", "desktop"] as const).map(option => (
                  <button key={option} type="button"
                    onClick={() => setProfile(option)}
                    aria-pressed={profile === option}
                    className={"rounded-full border px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 " +
                      (profile === option
                        ? "border-cyan-300 bg-cyan-900/45 text-white"
                        : "border-white/20 text-slate-300")}>
                    {option}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-400">
                Validated semantic paths are compiled into bounded DOT points
                using the existing AH/AJ engine. Artwork is illustrative.
              </p>
            </div>

            <aside aria-label="DOT AI learning controls"
              className="min-w-0 rounded-3xl border border-cyan-200/20 bg-[#112337] p-5">
              {intent === "explore" ? (
                <>
                  <h2 className="text-lg font-semibold">Inspect a part</h2>
                  <div className="mt-4 flex flex-wrap gap-2" role="group"
                    aria-label="Select an AI-proposed object part">
                    {proposal.plan.recipe.parts.map(item => (
                      <button key={item.id} type="button"
                        aria-pressed={focusPartId === item.id}
                        onClick={() => setFocusPartId(
                          focusPartId === item.id ? null : item.id)}
                        className={"rounded-full border px-3 py-2 text-xs font-medium " +
                          (focusPartId === item.id
                            ? "border-cyan-300 bg-cyan-900/40"
                            : "border-white/20")}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <h3 className="mt-6 font-semibold">
                    {part?.label ?? "Whole-object overview"}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300"
                    aria-live="polite">
                    {part?.meaning ?? proposal.plan.recipe.description}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs uppercase tracking-wider text-cyan-300">
                    Guided explanation · {stepIndex + 1} of {proposal.plan.steps.length}
                  </p>
                  <h2 className="mt-3 text-lg font-semibold">{step.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-300">{step.explanation}</p>
                  <p className="mt-4 text-sm text-cyan-100">{step.question}</p>
                  <div className="mt-6 flex gap-2">
                    <button type="button" disabled={stepIndex === 0}
                      onClick={() => setStepIndex(i => i - 1)}
                      className="rounded-lg border border-white/30 px-4 py-2 text-sm disabled:opacity-40">
                      Previous
                    </button>
                    <button type="button"
                      disabled={stepIndex + 1 >= proposal.plan.steps.length}
                      onClick={() => setStepIndex(i => i + 1)}
                      className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40">
                      Next
                    </button>
                  </div>
                </>
              )}
              <button type="button" onClick={() => setApproved(false)}
                className="mt-8 block text-sm font-medium text-cyan-200 underline underline-offset-4">
                Back to proposal review
              </button>
            </aside>
          </section>
        )}
      </div>
    </main>
  );
}
