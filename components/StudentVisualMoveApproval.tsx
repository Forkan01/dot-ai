"use client";

import { useState, type JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  isStudentVisualFollowUpProposalCurrent,
  type StudentVisualFollowUpProposal,
} from "@/lib/studentVisualFollowUpProposal";
import {
  approveStudentVisualMoveProposal,
  type StudentApprovedVisualMove,
} from "@/lib/studentVisualMoveApproval";

export interface StudentVisualMoveApprovalProps {
  readonly context: StudentSceneFollowUpContext;
  readonly proposal: StudentVisualFollowUpProposal | null;
  readonly onApply: (approval: StudentApprovedVisualMove) => void;
  readonly onDiscard: () => void;
  readonly feedback?: string;
  readonly pending?: boolean;
}

/**
 * Separate, explicit consent surface. B2's preview remains read-only.
 * Only a direct Apply click can produce an approved move; the canvas will
 * independently reject stale commands before mutating existing DOT targets.
 */
export default function StudentVisualMoveApproval({
  context, proposal, onApply, onDiscard, feedback = "", pending = false,
}: StudentVisualMoveApprovalProps): JSX.Element {
  const [error, setError] = useState("");
  const isCurrent = proposal !== null &&
    isStudentVisualFollowUpProposalCurrent(proposal, context);
  const plan = isCurrent ? proposal.plan : null;

  const apply = () => {
    if (!proposal || !plan || pending) return;
    try {
      const approval = approveStudentVisualMoveProposal(
        proposal, context, true
      );
      setError("");
      onApply(approval);
    } catch {
      setError("Scene changed — preview again before applying a move.");
    }
  };

  if (proposal === null && !feedback) {
    return (
      <section aria-label="Approve a visual change"
        className="mt-3 text-xs text-slate-500">
        Preview a proposed position above to enable explicit approval.
      </section>
    );
  }

  return (
    <section aria-label="Approve a visual change"
      className="mt-3 min-w-0 rounded-2xl border border-emerald-300/20 bg-[#092322]/80 p-3 sm:p-4">
      <h2 className="text-sm font-semibold text-emerald-100">
        Review before applying
      </h2>
      {plan ? (
        <>
          <p className="mt-2 break-words text-sm text-slate-200">
            {context.selected?.label ?? plan.objectId} — Move only this
            selected DOT object.
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-300">
            From X {plan.from.x.toFixed(3)}, Y {plan.from.y.toFixed(3)}
            {" → "} X {plan.to.x.toFixed(3)}, Y {plan.to.y.toFixed(3)}
            {" (normalized canvas coordinates)."}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Preview alone changes nothing. Apply only if these positions are correct.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" aria-label="Apply previewed change"
              disabled={pending} onClick={apply}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
              Apply previewed change
            </button>
            <button type="button" aria-label="Discard visual change proposal"
              onClick={onDiscard}
              disabled={pending}
              className="rounded-lg border border-white/20 px-3 py-2 text-sm text-slate-200 hover:bg-white/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
              Discard proposal
            </button>
          </div>
        </>
      ) : (
        <>
          {proposal !== null && (
            <p className="mt-2 text-sm text-amber-100">
              Scene changed — preview again before applying a move.
            </p>
          )}
          {proposal !== null && (
            <button type="button" aria-label="Discard visual change proposal"
              onClick={onDiscard}
              className="mt-3 rounded-lg border border-white/20 px-3 py-2 text-sm text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300">
              Discard proposal
            </button>
          )}
        </>
      )}
      <p role="status" aria-live="polite" aria-atomic="true"
        className="mt-3 min-h-5 text-sm leading-5 text-slate-200">
        {error || feedback || (pending ? "Applying in the DOT canvas…" : "")}
      </p>
    </section>
  );
}
