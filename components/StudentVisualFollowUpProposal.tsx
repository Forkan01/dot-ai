"use client";

import { useState, type FormEvent, type JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  createStudentVisualFollowUpProposal,
  isStudentVisualFollowUpProposalCurrent,
  type StudentVisualFollowUpProposal as VisualProposal,
} from "@/lib/studentVisualFollowUpProposal";

export interface StudentVisualFollowUpProposalProps {
  readonly context: StudentSceneFollowUpContext;
  /** Optional parent notification; never applies a preview to the scene. */
  readonly onProposalChange?: (proposal: VisualProposal | null) => void;
}

const EXAMPLES = ["Center selected", "Move selected right"] as const;

/**
 * Offline, read-only positional preview tied to the real B1 scene context.
 * This component has no canvas commands, application button or provider API.
 */
export default function StudentVisualFollowUpProposal({
  context, onProposalChange,
}: StudentVisualFollowUpProposalProps): JSX.Element {
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState<VisualProposal | null>(null);
  const [feedback, setFeedback] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const next = createStudentVisualFollowUpProposal(context, instruction);
      setResult(next);
      onProposalChange?.(next.status === "proposed" ? next : null);
      setFeedback("");
    } catch {
      setResult(null);
      onProposalChange?.(null);
      setFeedback("Use a plain-text instruction of at most 200 characters.");
    }
  };

  const current = result && (
    result.status === "proposed"
      ? isStudentVisualFollowUpProposalCurrent(result, context)
      : result.sourceContextKey === context.contextKey &&
        result.selectedObjectId === (context.selected?.id ?? null)
  );
  const proposal = current && result?.status === "proposed" ? result : null;
  const plan = proposal?.plan;
  const changed = result !== null && !current;

  return (
    <section aria-label="Preview a visual change"
      className="mt-4 min-w-0 rounded-2xl border border-violet-300/20 bg-[#100f29]/80 p-3 sm:p-4">
      <h2 className="text-sm font-semibold text-violet-100">
        Preview a visual change
      </h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">
        Preview only — no scene changes applied. This local tool
        proposes a position for the selected DOT object.
      </p>
      <div role="group" aria-label="Suggested visual changes"
        className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button key={example} type="button"
            onClick={() => {
              setInstruction(example);
              setResult(null);
              onProposalChange?.(null);
              setFeedback("");
            }}
            className="rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-3 py-2 text-xs text-violet-100 hover:bg-violet-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300">
            {example}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-3 flex min-w-0 flex-col gap-2">
        <label htmlFor="student-visual-instruction"
          className="text-xs font-medium text-slate-300">
          Visual change instruction
        </label>
        <input id="student-visual-instruction" type="text"
          aria-label="Visual change instruction"
          maxLength={200} autoComplete="off"
          placeholder="Move selected to 0.40 0.60"
          value={instruction}
          onChange={(event) => {
            setInstruction(event.currentTarget.value);
            setResult(null);
            onProposalChange?.(null);
            setFeedback("");
          }}
          className="min-w-0 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"/>
        <button type="submit"
          className="self-start rounded-lg border border-violet-300/40 bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300">
          Preview change
        </button>
      </form>
      <p role="status" aria-live="polite" aria-atomic="true"
        className="mt-3 min-h-6 break-words text-sm leading-6 text-slate-200">
        {proposal?.message ||
          (current ? result?.message : null) ||
          feedback ||
          (changed
            ? "Scene changed — preview again to use the current object position."
            : context.selected
              ? "Select an example or enter a supported position instruction."
              : "Select a DOT scene object first.")}
      </p>
      {plan && (
        <dl aria-label="Proposed position comparison"
          className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <dt className="text-xs text-slate-400">Current position</dt>
            <dd className="mt-1 break-words font-medium tabular-nums text-white">
              {"X " + plan.from.x.toFixed(3)}
              <span className="block">{"Y " + plan.from.y.toFixed(3)}</span>
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-violet-300/20 bg-violet-400/[0.08] p-3">
            <dt className="text-xs text-violet-200">Proposed position</dt>
            <dd className="mt-1 break-words font-medium tabular-nums text-white">
              {"X " + plan.to.x.toFixed(3)}
              <span className="block">{"Y " + plan.to.y.toFixed(3)}</span>
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
