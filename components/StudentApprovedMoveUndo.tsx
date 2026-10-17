import type { JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import type { StudentApprovedMoveUndoReceipt } from "@/lib/studentApprovedMoveUndo";

export interface StudentApprovedMoveUndoProps {
  readonly context: StudentSceneFollowUpContext;
  readonly receipt: StudentApprovedMoveUndoReceipt | null;
  readonly onUndo: (receipt: StudentApprovedMoveUndoReceipt) => void;
  readonly feedback?: string;
  readonly pending?: boolean;
}

/** T25-B4 intentional RED UI placeholder. Never changes a DOT scene. */
export default function StudentApprovedMoveUndo({
  context, receipt, onUndo, feedback, pending,
}: StudentApprovedMoveUndoProps): JSX.Element {
  void context; void receipt; void onUndo; void feedback; void pending;
  return <section aria-label="Undo last approved move" />;
}
