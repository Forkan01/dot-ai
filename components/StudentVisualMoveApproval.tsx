import type { JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import type { StudentVisualFollowUpProposal } from "@/lib/studentVisualFollowUpProposal";
import type { StudentApprovedVisualMove } from "@/lib/studentVisualMoveApproval";

export interface StudentVisualMoveApprovalProps {
  readonly context: StudentSceneFollowUpContext;
  readonly proposal: StudentVisualFollowUpProposal | null;
  readonly onApply: (approval: StudentApprovedVisualMove) => void;
  readonly onDiscard: () => void;
  readonly feedback?: string;
}

/** Intentional T25-B3 RED stub: no user-triggered edits exist yet. */
export default function StudentVisualMoveApproval({
  context, proposal, onApply, onDiscard, feedback,
}: StudentVisualMoveApprovalProps): JSX.Element {
  void context; void proposal; void onApply; void onDiscard; void feedback;
  return <section aria-label="Approve a visual change" />;
}
