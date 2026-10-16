import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  createStudentVisualFollowUpProposal,
  isStudentVisualFollowUpProposalCurrent,
  type StudentVisualFollowUpProposal,
} from "@/lib/studentVisualFollowUpProposal";

export interface StudentApprovedVisualMove {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly sourceContextKey: string;
  readonly instruction: string;
}

/**
 * This is a pure authorization boundary, not a scene editor. An explicit
 * consent event and the exact still-current B2 proposal are both required.
 */
export function approveStudentVisualMoveProposal(
  proposal: StudentVisualFollowUpProposal,
  context: StudentSceneFollowUpContext,
  explicitlyApproved: boolean
): StudentApprovedVisualMove {
  if (explicitlyApproved !== true ||
      !isStudentVisualFollowUpProposalCurrent(proposal, context) ||
      !proposal.plan || proposal.status !== "proposed") {
    throw new RangeError("Only an explicitly approved, current visual proposal may be applied");
  }

  const plan = proposal.plan;
  return {
    objectId: plan.objectId,
    from: { x: plan.from.x, y: plan.from.y },
    to: { x: plan.to.x, y: plan.to.y },
    sourceContextKey: plan.sourceContextKey,
    instruction: plan.instruction,
  };
}

/**
 * The canvas must call this *again*, using its OWN current scene/selection
 * and actual properties rather than trusting the React inspector snapshot.
 * Recreating the original instruction detects forged objects, coordinates
 * and context keys and leaves the underlying renderer untouched.
 */
export function validateStudentApprovedVisualMove(
  approval: StudentApprovedVisualMove,
  currentContext: StudentSceneFollowUpContext
): StudentApprovedVisualMove {
  if (!approval || typeof approval !== "object" || Array.isArray(approval) ||
      typeof approval.instruction !== "string" ||
      typeof approval.sourceContextKey !== "string" ||
      typeof approval.objectId !== "string" ||
      !approval.from || !approval.to ||
      typeof approval.from !== "object" || typeof approval.to !== "object") {
    throw new RangeError("Invalid approved visual move");
  }
  const expectedProposal = createStudentVisualFollowUpProposal(
    currentContext, approval.instruction
  );
  if (!isStudentVisualFollowUpProposalCurrent(expectedProposal, currentContext) ||
      !expectedProposal.plan) {
    throw new RangeError("Approved visual move is no longer valid");
  }
  const expected = expectedProposal.plan;
  if (approval.objectId !== expected.objectId ||
      approval.sourceContextKey !== expected.sourceContextKey ||
      approval.instruction !== expected.instruction ||
      approval.from.x !== expected.from.x ||
      approval.from.y !== expected.from.y ||
      approval.to.x !== expected.to.x ||
      approval.to.y !== expected.to.y ||
      Object.keys(approval).some((k) =>
        !["objectId", "from", "to", "sourceContextKey", "instruction"].includes(k)
      ) ||
      Object.keys(approval.from).some((k) => !["x", "y"].includes(k)) ||
      Object.keys(approval.to).some((k) => !["x", "y"].includes(k))) {
    throw new RangeError("Approved visual move does not match the live preview");
  }
  return {
    objectId: expected.objectId,
    from: { ...expected.from },
    to: { ...expected.to },
    sourceContextKey: expected.sourceContextKey,
    instruction: expected.instruction,
  };
}
