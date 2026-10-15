"use client";

import type { JSX } from "react";
import type { InfographicLayoutRepairProposal } from "@/lib/infographicLayoutRepair";

/**
 * T24-Q RED — user-initiated Suggest -> Preview -> Apply / Discard.
 * The actual layout proposal comes from T24-P and is never silently applied.
 * Unlike T24-O's read-only QA panel, these actions are explicit and separate.
 */
export interface InfographicRepairReviewPanelProps {
  readonly pending: InfographicLayoutRepairProposal | null;
  readonly status: string;
  readonly onSuggest: () => void;
  readonly onApply: () => void;
  readonly onDiscard: () => void;
  /** Prevent competing AI proposals and action during unavailable states. */
  readonly disabled?: boolean;
}

export default function InfographicRepairReviewPanel(
  _props: InfographicRepairReviewPanelProps
): JSX.Element | null {
  return null;
}
