import type { InfographicTextNodeV1 } from "@/lib/infographicScene";

/**
 * T24-I — semantic role-driven type scale for the actual infographic viewport.
 * Pure presentational values; no fields added to saved JSON or network calls.
 */
export interface InfographicTypography {
  readonly fontSizePx: number;
  readonly lineHeightPx: number;
  readonly fontWeight: number;
}

/**
 * Responsive typography is based on the infographic's projection size, not
 * window globals. Floors preserve readability on mobile, caps avoid oversize
 * desktop headings. Higher visual roles are always visibly stronger.
 */
export function resolveInfographicTypography(
  role: InfographicTextNodeV1["role"],
  width: number,
  height: number
): InfographicTypography {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic typography viewport must be positive and finite");
  }

  const extra = Math.max(0, width - 320);
  let size: number;
  let fontWeight: number;
  switch (role) {
    case "heading":
      size = Math.min(32, 18 + extra * 0.015);
      fontWeight = 700;
      break;
    case "body":
      size = Math.min(20, 14 + extra * 0.009);
      fontWeight = 450;
      break;
    case "caption":
      size = Math.min(15, 12 + extra * 0.004);
      fontWeight = 400;
      break;
    default:
      throw new RangeError("Unsupported infographic typography role");
  }
  return {
    fontSizePx: Math.round(size * 10) / 10,
    lineHeightPx: Math.round(size * 1.32 * 10) / 10,
    fontWeight,
  };
}
