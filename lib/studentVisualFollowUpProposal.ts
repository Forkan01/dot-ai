import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";

export type StudentVisualProposalStatus =
  | "proposed" | "unsupported" | "selection-required"
  | "properties-unavailable" | "out-of-bounds" | "unchanged";

export interface StudentVisualMovePlan {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly sourceContextKey: string;
  readonly instruction: string;
}

export interface StudentVisualFollowUpProposal {
  readonly status: StudentVisualProposalStatus;
  readonly instruction: string;
  readonly message: string;
  readonly selectedObjectId: string | null;
  readonly sourceContextKey: string;
  readonly plan: StudentVisualMovePlan | null;
}

/** Intentional T25-B2 RED placeholder; no live scene edit is permitted. */
export function createStudentVisualFollowUpProposal(
  context: StudentSceneFollowUpContext,
  instruction: string
): StudentVisualFollowUpProposal {
  void context; void instruction;
  return {
    status: "unsupported", instruction: "", message: "Not implemented yet.",
    selectedObjectId: null, sourceContextKey: "", plan: null,
  };
}

/** Intentional T25-B2 RED placeholder; no source freshness check yet. */
export function isStudentVisualFollowUpProposalCurrent(
  result: StudentVisualFollowUpProposal,
  context: StudentSceneFollowUpContext
): boolean {
  void result; void context;
  return true;
}
