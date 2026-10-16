import type { JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";

export interface StudentVisualFollowUpProposalProps {
  readonly context: StudentSceneFollowUpContext;
}

/** T25-B2 RED UI placeholder; there are no scene-edit effects. */
export default function StudentVisualFollowUpProposal({
  context,
}: StudentVisualFollowUpProposalProps): JSX.Element {
  void context;
  return <section aria-label="Preview a visual change" />;
}
