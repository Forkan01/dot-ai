import type { InfographicTextNodeV1 } from "@/lib/infographicScene";

/**
 * T24-I RED — one local type scale for accessible infographic explanations.
 * This is presentational and never adds fields to the strict v1 JSON schema.
 */
export interface InfographicTypography {
  readonly fontSizePx: number;
  readonly lineHeightPx: number;
  readonly fontWeight: number;
}

/**
 * RED: deterministic role-first typography with legible mobile bounds.
 * No browser dependencies, font downloads or dynamic global CSS.
 */
export function resolveInfographicTypography(
  _role: InfographicTextNodeV1["role"],
  _width: number,
  _height: number
): InfographicTypography {
  throw new Error("T24-I RED: resolve role typography");
}
