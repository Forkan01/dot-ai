import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import type { StudentVisualFollowUpProposal } from "@/lib/studentVisualFollowUpProposal";

export interface StudentApprovedVisualMove {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly sourceContextKey: string;
  readonly instruction: string;
}

/** Intentional RED placeholder; this is not authorization logic yet. */
export function approveStudentVisualMoveProposal(
  proposal: StudentVisualFollowUpProposal,
  context: StudentSceneFollowUpContext,
  explicitlyApproved: boolean
): StudentApprovedVisualMove {
  void proposal;
  void context;
  void explicitlyApproved;
  return {
    objectId: "",
    from: { x: 0, y: 0 },
    to: { x: 0, y: 0 },
    sourceContextKey: "",
    instruction: "",
  };
}

/** Intentional RED placeholder; a real canvas-side gate is still required. */
export function validateStudentApprovedVisualMove(
  approval: StudentApprovedVisualMove,
  currentContext: StudentSceneFollowUpContext
): StudentApprovedVisualMove {
  void approval;
  void currentContext;
  throw new RangeError("Not implemented");
}
