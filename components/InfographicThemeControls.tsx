"use client";

import type { JSX } from "react";
import type { InfographicThemeId } from "@/lib/infographicThemes";

/**
 * T24-K RED — explicit, accessible opt-in presentation theme selector.
 * Theme changes are local to the live infographic preview and cannot affect
 * saved semantic node boxes, links, T17 motion or particle colors.
 */
export interface InfographicThemeControlsProps {
  readonly activeTheme: InfographicThemeId;
  readonly onChange: (theme: InfographicThemeId) => void;
}

export default function InfographicThemeControls(
  _props: InfographicThemeControlsProps
): JSX.Element | null {
  return null;
}
