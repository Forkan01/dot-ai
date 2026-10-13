import type { InfographicRenderStyle } from "@/lib/infographicPresentation";

/**
 * T24-K RED — named, deterministic, accessible visual tokens for semantic
 * explanations. Themes affect ONLY presentation: no additions to the strict
 * dot-infographic v1 document or changes to DOT particles/keyframes.
 */
export type InfographicThemeId = "midnight" | "paper" | "high-contrast";

export interface InfographicThemeTokens {
  readonly id: InfographicThemeId;
  readonly label: string;
  readonly surface: string;
  readonly heading: string;
  readonly body: string;
  readonly caption: string;
  readonly objectLabel: string;
  readonly panelFill: string;
  readonly linkStroke: string;
  readonly opacity: number;
}

/** RED: pure, independent copy of the selected named theme. */
export function resolveInfographicTheme(
  _id: InfographicThemeId
): InfographicThemeTokens {
  throw new Error("T24-K RED: resolve infographic theme");
}

/** RED: map semantic theme colors to the existing Canvas2D renderer. */
export function infographicThemeRenderStyle(
  _theme: InfographicThemeTokens
): InfographicRenderStyle {
  throw new Error("T24-K RED: convert infographic theme to render style");
}

/**
 * RED: WCAG relative-luminance contrast ratio for opaque 6-digit HEX colors.
 * Used to validate readable foreground/background combinations.
 */
export function infographicContrastRatio(
  _foreground: string,
  _background: string
): number {
  throw new Error("T24-K RED: compute infographic contrast");
}
