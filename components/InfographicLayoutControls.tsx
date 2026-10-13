"use client";

import type { JSX } from "react";
import type { InfographicLayoutPreset } from "@/lib/infographicLayout";

/**
 * T24-I RED — explicit role-aware layout presets, not automatic
 * changes to saved scenes. Invoked only on deliberate user action.
 */
export interface InfographicLayoutControlsProps {
  readonly onApply: (preset: InfographicLayoutPreset) => void;
}

export default function InfographicLayoutControls(
  _props: InfographicLayoutControlsProps
): JSX.Element | null {
  return null;
}
