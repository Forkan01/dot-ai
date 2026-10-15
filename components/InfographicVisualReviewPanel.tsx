import type { JSX } from "react";
import type {
  InfographicVisualAuditReport,
  InfographicVisualMultiViewportReport,
} from "@/lib/infographicVisualAudit";

/**
 * T24-O RED: accessible, read-only visual quality review of the current
 * displayed presentation, including pending (unapproved) AI proposals.
 * No repair action, data mutation, DOM measurement or network call.
 */
export interface InfographicVisualReviewPanelProps {
  readonly current: InfographicVisualAuditReport;
  readonly responsive?: InfographicVisualMultiViewportReport;
  readonly source?: "committed" | "proposal";
}

export default function InfographicVisualReviewPanel(
  _props: InfographicVisualReviewPanelProps
): JSX.Element | null {
  return null;
}
