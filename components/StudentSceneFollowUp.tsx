import type { JSX } from "react";
import type { StudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";

export interface StudentSceneFollowUpProps {
  readonly context: StudentSceneFollowUpContext;
}

/**
 * T25-B1 intentional RED placeholder. The real user-initiated, offline
 * contextual follow-up panel will be implemented after local RED verification.
 */
export default function StudentSceneFollowUp({
  context,
}: StudentSceneFollowUpProps): JSX.Element {
  void context;
  return <section aria-label="Ask about selected object" />;
}
