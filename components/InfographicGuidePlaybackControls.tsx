"use client";

import type { JSX } from "react";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type {
  InfographicGuidePlaybackAction,
  InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";

/**
 * T24-R3-B2-A RED — typed accessible teaching-playback control placeholder.
 * A separate component from DOT particle controls; will mount only when the
 * existing R2 guided explanation is active after B2-B integration.
 */
export interface InfographicGuidePlaybackControlsProps {
  readonly guide: InfographicGuideV1;
  readonly state: InfographicGuidePlaybackState;
  readonly onAction: (action: InfographicGuidePlaybackAction) => void;
}

export default function InfographicGuidePlaybackControls({
  guide, state, onAction,
}: InfographicGuidePlaybackControlsProps): JSX.Element | null {
  void guide;
  void state;
  void onAction;
  return null;
}
