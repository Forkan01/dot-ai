import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import type { StudentApprovedVisualMove } from "@/lib/studentVisualMoveApproval";

export interface StudentApprovedMoveUndoReceipt {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly afterContextKey: string;
  readonly instruction: string;
}

export interface StudentApprovedMoveUndoPlan {
  readonly objectId: string;
  readonly to: { readonly x: number; readonly y: number };
}

/** T25-B4 RED only: no undo receipt has yet been implemented. */
export function createStudentApprovedMoveUndoReceipt(
  approvedMove: StudentApprovedVisualMove,
  beforeContext: StudentSceneFollowUpContext,
  afterContext: StudentSceneFollowUpContext
): StudentApprovedMoveUndoReceipt {
  void approvedMove; void beforeContext; void afterContext;
  return { objectId: "", from: {x:0,y:0}, to:{x:0,y:0},
    afterContextKey:"", instruction:"" };
}

/** T25-B4 RED only: canvas undo revalidation is not implemented. */
export function validateStudentApprovedMoveUndoReceipt(
  receipt: StudentApprovedMoveUndoReceipt,
  currentContext: StudentSceneFollowUpContext
): StudentApprovedMoveUndoPlan {
  void receipt; void currentContext;
  throw new RangeError("Undo not implemented");
}

/** T25-B4 RED only: UI freshness check not implemented. */
export function isStudentApprovedMoveUndoAvailable(
  receipt: StudentApprovedMoveUndoReceipt | null,
  currentContext: StudentSceneFollowUpContext
): boolean {
  void receipt; void currentContext;
  return false;
}
