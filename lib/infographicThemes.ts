import type { InfographicRenderStyle } from "@/lib/infographicPresentation";

/**
 * T24-K — a small, explicit presentation-only theme system.
 * Semantic nodes/links, DOT particles, the T17 timeline, and v1 JSON remain
 * unchanged. The named themes are deterministic and make no network requests.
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

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const COLOR_KEYS = [
  "surface", "heading", "body", "caption", "objectLabel",
  "panelFill", "linkStroke",
] as const;

const PRESETS: Readonly<Record<InfographicThemeId, InfographicThemeTokens>> = {
  midnight: {
    id: "midnight",
    label: "Midnight",
    surface: "#000000",
    heading: "#E9F2FF",
    body: "#E9F2FF",
    caption: "#E9F2FF",
    objectLabel: "#E9F2FF",
    panelFill: "#26344A",
    linkStroke: "#9DB4D7",
    opacity: 0.8,
  },
  paper: {
    id: "paper",
    label: "Paper",
    surface: "#F8FAFC",
    heading: "#13263D",
    body: "#26384A",
    caption: "#37485C",
    objectLabel: "#26384A",
    panelFill: "#E2EAF3",
    linkStroke: "#294D71",
    opacity: 0.9,
  },
  "high-contrast": {
    id: "high-contrast",
    label: "High contrast",
    surface: "#0C0C0C",
    heading: "#FFFFFF",
    body: "#FFFFFF",
    caption: "#F2F2F2",
    objectLabel: "#FFFFFF",
    panelFill: "#242424",
    linkStroke: "#FFD24A",
    opacity: 1,
  },
};

function channel(value: number): number {
  const linear = value / 255;
  return linear <= 0.04045
    ? linear / 12.92
    : ((linear + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  if (typeof hex !== "string" || !HEX_COLOR.test(hex)) {
    throw new RangeError("Invalid opaque six-digit HEX infographic color");
  }
  const r = channel(Number.parseInt(hex.slice(1, 3), 16));
  const g = channel(Number.parseInt(hex.slice(3, 5), 16));
  const b = channel(Number.parseInt(hex.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG relative-luminance contrast ratio, between 1 and 21. */
export function infographicContrastRatio(
  foreground: string,
  background: string
): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function validateTheme(theme: InfographicThemeTokens): void {
  if (!theme || typeof theme !== "object" ||
      !Object.prototype.hasOwnProperty.call(PRESETS, theme.id) ||
      typeof theme.label !== "string" || !theme.label.trim() ||
      !Number.isFinite(theme.opacity) ||
      theme.opacity < 0 || theme.opacity > 1) {
    throw new RangeError("Invalid infographic theme tokens");
  }
  for (const key of COLOR_KEYS) {
    if (typeof theme[key] !== "string" || !HEX_COLOR.test(theme[key])) {
      throw new RangeError("Invalid infographic theme HEX color: " + key);
    }
  }
  for (const key of ["heading", "body", "caption", "objectLabel"] as const) {
    if (infographicContrastRatio(theme[key], theme.surface) < 4.5) {
      throw new RangeError("Infographic theme text lacks surface color contrast");
    }
  }
  for (const key of ["body", "caption"] as const) {
    if (infographicContrastRatio(theme[key], theme.panelFill) < 4.5) {
      throw new RangeError("Infographic theme text lacks panel color contrast");
    }
  }
  if (infographicContrastRatio(theme.linkStroke, theme.surface) < 3) {
    throw new RangeError("Infographic theme link lacks graphic color contrast");
  }
}

/** Return a fresh immutable-by-convention copy, not a shared mutable preset. */
export function resolveInfographicTheme(id: InfographicThemeId): InfographicThemeTokens {
  if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) {
    throw new RangeError("Unsupported infographic theme");
  }
  const tokens = { ...PRESETS[id] };
  validateTheme(tokens);
  return tokens;
}

/** Safely map ONLY known fields into the existing Canvas2D rendering style. */
export function infographicThemeRenderStyle(
  theme: InfographicThemeTokens
): InfographicRenderStyle {
  validateTheme(theme);
  return {
    panelFill: theme.panelFill,
    linkStroke: theme.linkStroke,
    opacity: theme.opacity,
  };
}
