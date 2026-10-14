"use client";

import type { JSX } from "react";
import type { InfographicAiPreview } from "@/lib/infographicAiPlanning";

/**
 * T24-L RED — offline, explicit AI JSON plan review. The first slice
 * accepts pasted model output and requires Preview -> Approve/Discard.
 * It never calls a provider or applies plans on paste or render.
 */
export interface InfographicAiReviewPanelProps {
  readonly pending: InfographicAiPreview | null;
  readonly status: string;
  readonly onPreview: (json: string) => void;
  readonly onApprove: () => void;
  readonly onDiscard: () => void;
}

export default function InfographicAiReviewPanel(
  _props: InfographicAiReviewPanelProps
): JSX.Element | null {
  return null;
}
