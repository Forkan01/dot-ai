import type { DotAnswerStageLayout } from "@/lib/dotAnimatedAnswerVisuals";

/**
 * DOT Signature Background V1.
 *
 * One nearly-black, edge-to-edge visual identity for all DOT answers,
 * with a subtle fixed category tint. This does not use model colors,
 * images, SVG or a smaller 480x360 rectangle beneath the scene.
 */
export type DotSignatureCategory =
  | "biology" | "space" | "electronics" | "chemistry" | "humanities" | "neutral";

type Rgb = readonly [number, number, number];
export interface DotSignatureMood {
  readonly category: DotSignatureCategory;
  readonly primary: Rgb;
  readonly secondary: Rgb;
}
export interface DotSignatureGlow {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: Rgb;
  readonly opacity: number;
}

const PALETTES: Record<DotSignatureCategory, DotSignatureMood> = {
  biology: {
    category: "biology",
    primary: [18, 110, 92],
    secondary: [75, 110, 73],
  },
  space: {
    category: "space",
    primary: [53, 70, 155],
    secondary: [80, 57, 126],
  },
  electronics: {
    category: "electronics",
    primary: [16, 100, 148],
    secondary: [45, 96, 145],
  },
  chemistry: {
    category: "chemistry",
    primary: [78, 59, 145],
    secondary: [36, 88, 124],
  },
  humanities: {
    category: "humanities",
    primary: [103, 79, 56],
    secondary: [94, 64, 79],
  },
  neutral: {
    category: "neutral",
    primary: [32, 65, 92],
    secondary: [40, 59, 81],
  },
};
const rgba = (rgb: Rgb, alpha: number): string =>
  "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," +
  alpha.toFixed(4) + ")";

export function resolveDotSignatureMood(topic: string): DotSignatureMood {
  if (typeof topic !== "string") return PALETTES.neutral;
  const q = topic.toLowerCase().slice(0, 240);
  // Category is selected from a fixed palette, never from model code/colors.
  if (/\b(photosynthesis|biology|plants?|leaves|leaf|roots?|cells?|ecosystems?|trees?|flowers?|blood|organs?|heart|human body)\b/.test(q)) {
    return PALETTES.biology;
  }
  if (/\b(planets?|stars?|galax(?:y|ies)|orbits?|universe|astronomy|gravity|solar system|moon|spacecraft)\b/.test(q)) {
    return PALETTES.space;
  }
  if (/\b(circuits?|electronics?|electricity|electrons?|transistors?|microchips?|motors?|sensors?|voltage)\b/.test(q)) {
    return PALETTES.electronics;
  }
  if (/\b(chemistry|molecules?|atoms?|reactions?|acids?|bases?|elements?|compounds?)\b/.test(q)) {
    return PALETTES.chemistry;
  }
  if (/\b(history|ancient|society|civilization|culture|language|economics?|government|democracy)\b/.test(q)) {
    return PALETTES.humanities;
  }
  return PALETTES.neutral;
}

const requireFinite = (...values: number[]) => {
  if (values.some(value => !Number.isFinite(value))) {
    throw new RangeError("DOT signature background needs finite geometry");
  }
};

/**
 * Subject-centered glows extend naturally beyond the semantic design space.
 * Radii adapt to the full viewport: no hard stage-sized spotlight edges.
 */
export function dotSignatureGlowLayers(
  width: number, height: number, stage: DotAnswerStageLayout,
  mood: DotSignatureMood,
): readonly DotSignatureGlow[] {
  requireFinite(width, height, stage.x, stage.y, stage.scale);
  if (width <= 0 || height <= 0 || stage.scale <= 0) {
    throw new RangeError("DOT signature background needs a positive viewport");
  }
  const x = (q: number) => stage.x + q * stage.scale;
  const y = (q: number) => stage.y + q * stage.scale;
  const full = Math.max(width * .68, height * .72, 430);
  const general: DotSignatureGlow = {
    x: x(260), y: y(186),
    radius: full,
    color: mood.primary,
    opacity: .095,
  };
  const contrast: DotSignatureGlow = {
    x: x(102), y: y(95),
    radius: Math.max(width * .43, height * .48, 310),
    color: mood.secondary,
    opacity: .055,
  };
  if (mood.category === "biology") {
    return [
      general,
      contrast,
      {
        x: x(89), y: y(77),
        radius: Math.max(width * .27, height * .3, 210),
        color: [138, 91, 33],
        opacity: .045,
      },
      {
        x: x(259), y: y(307),
        radius: Math.max(width * .4, height * .36, 260),
        color: [83, 102, 61],
        opacity: .048,
      },
    ];
  }
  return [general, contrast];
}

function paintSoftGlow(
  ctx: CanvasRenderingContext2D,
  width: number, height: number,
  layer: DotSignatureGlow,
): void {
  const gradient = ctx.createRadialGradient(
    layer.x, layer.y, 0,
    layer.x, layer.y, layer.radius,
  );
  gradient.addColorStop(0, rgba(layer.color, layer.opacity));
  gradient.addColorStop(.32, rgba(layer.color, layer.opacity * .50));
  gradient.addColorStop(.68, rgba(layer.color, layer.opacity * .12));
  gradient.addColorStop(1, rgba(layer.color, 0));
  ctx.fillStyle = gradient;
  // Every glow paints across the viewport, not the 480x360 scene bounds.
  ctx.fillRect(0, 0, width, height);
}

export function renderDotSignatureBackground(
  ctx: CanvasRenderingContext2D,
  width: number, height: number,
  stage: DotAnswerStageLayout,
  mood: DotSignatureMood,
): void {
  requireFinite(width, height);
  if (width <= 0 || height <= 0) {
    throw new RangeError("DOT signature background needs positive dimensions");
  }
  ctx.globalAlpha = 1;
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, "#02050c");
  base.addColorStop(.50, "#050b13");
  base.addColorStop(1, "#02050c");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  for (const layer of dotSignatureGlowLayers(width, height, stage, mood)) {
    paintSoftGlow(ctx, width, height, layer);
  }
  ctx.globalAlpha = 1;
}
