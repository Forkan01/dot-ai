"use client";

import type { JSX } from "react";
import type {
  InfographicGuideNavigation,
  InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";

/**
 * T24-R2 RED placeholder — accessible learner controls are specified but
 * deliberately not rendered yet. No callbacks, timers or side effects.
 */
export interface InfographicGuideControlsProps {
  readonly guide: InfographicGuideV1;
  readonly stepIndex: number;
  readonly onNavigate: (action: InfographicGuideNavigation) => void;
  readonly onExit: () => void;
  readonly disabled?: boolean;
}

export default function InfographicGuideControls(
  props: InfographicGuideControlsProps
): JSX.Element | null {
  void props;
  return null;
}
