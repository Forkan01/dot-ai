"use client";

import { useState, type JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  isStudentApprovedMoveUndoAvailable,
  type StudentApprovedMoveUndoReceipt,
} from "@/lib/studentApprovedMoveUndo";

export interface StudentApprovedMoveUndoProps {
  readonly context: StudentSceneFollowUpContext;
  readonly receipt: StudentApprovedMoveUndoReceipt | null;
  readonly onUndo: (receipt: StudentApprovedMoveUndoReceipt) => void;
  readonly feedback?: string;
  readonly pending?: boolean;
}

/** Student-controlled, one-step rollback surface. The canvas owns all edits. */
export default function StudentApprovedMoveUndo({
  context, receipt, onUndo, feedback = "", pending = false,
}: StudentApprovedMoveUndoProps): JSX.Element {
  const [error, setError] = useState("");
  const available = receipt !== null &&
    isStudentApprovedMoveUndoAvailable(receipt, context);
  const undo = () => {
    if (!receipt || !available || pending) return;
    setError("");
    onUndo(receipt);
  };
  return (
    <section aria-label="Undo last approved move"
      className="mt-3 min-w-0 rounded-2xl border border-amber-300/20 bg-[#231d0d]/80 p-3 sm:p-4">
      <h2 className="text-sm font-semibold text-amber-100">Undo an approved move</h2>
      {available && receipt ? (
        <>
          <p className="mt-2 text-xs leading-5 text-slate-200">
            Undo the last approved move of {context.selected?.label ?? receipt.objectId}.
            Restore X {receipt.from.x.toFixed(3)}, Y {receipt.from.y.toFixed(3)}
            {" (normalized DOT canvas coordinates)."}
          </p>
          <button type="button" aria-label="Undo last approved move action"
            disabled={pending} onClick={undo}
            className="mt-3 rounded-lg border border-amber-300/35 bg-amber-600 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-500 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">
            Undo last approved move
          </button>
        </>
      ) : (
        <p className="mt-2 text-xs leading-5 text-slate-400">
          {receipt
            ? "Scene changed — undo unavailable. A new approved move is required."
            : "Undo becomes available after a successful explicitly approved move."}
        </p>
      )}
      <p role="status" aria-live="polite" aria-atomic="true"
        className="mt-2 min-h-5 break-words text-xs leading-5 text-slate-200">
        {error || feedback ||
          (pending ? "Undo pending in the DOT canvas…" : "")}
      </p>
    </section>
  );
}
