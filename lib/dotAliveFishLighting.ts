import type { AliveFish, AlivePoint, AlivePart } from "./dotAliveScene";

/**
 * C4: light-aware, semantic styling for DOT fish. Values are stable across
 * frames and never alter the underlying fish or wordmark target positions.
 */
export interface DotAliveFishLightStyle {
  readonly fill: string;
  readonly radiusScale: number;
  readonly alpha: number;
  readonly haloAlpha: number;
}
const clamp = (n: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, n));

const BODY_COLORS = [
  ["#67ecff", "#56aefb", "#bc9aff", "#ffe1ad"],
  ["#ffcb89", "#ff877c", "#d29aff", "#fff1c7"],
  ["#9cf4ff", "#60b2ff", "#e5a5ff", "#ffffff"],
  ["#a2faec", "#67cef9", "#a7adff", "#fff0dd"],
] as const;

export function dotAliveFishLightStyle(
  point: AlivePoint,
  fish: AliveFish,
  index: number,
): DotAliveFishLightStyle {
  if (!Number.isSafeInteger(index) || index < 0 ||
      !Number.isSafeInteger(point.fish) || point.fish < 0 ||
      !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
      !Number.isFinite(fish.x) || !Number.isFinite(fish.y) ||
      !Number.isFinite(fish.length) || fish.length <= 0 ||
      (fish.direction !== 1 && fish.direction !== -1)) {
    throw new RangeError("Invalid DOT Alive light geometry");
  }
  const colors = BODY_COLORS[point.fish % BODY_COLORS.length];
  const localY = (point.y - fish.y) / fish.length;
  const localX = ((point.x - fish.x) / fish.length) * fish.direction;
  const upper = clamp((0.16 - localY) / 0.35, 0, 1);
  const glint = (index % 11) === 0;
  const specular = upper > 0.57 && glint;
  const part: AlivePart = point.part;

  if (part === "pupil") {
    return { fill: "#042239", radiusScale: 0.76, alpha: 1, haloAlpha: 0 };
  }
  if (part === "eye") {
    return { fill: "#fff9db", radiusScale: 1.36, alpha: 1, haloAlpha: 0.20 };
  }
  if (part === "gill") {
    return { fill: "#cafaff", radiusScale: 1.06, alpha: 0.98, haloAlpha: 0.10 };
  }
  if (part === "scale") {
    return {
      fill: specular ? "#ffffff" : colors[3],
      radiusScale: 0.92, alpha: 0.92, haloAlpha: specular ? 0.20 : 0.06,
    };
  }
  if (part === "contour") {
    return {
      fill: upper > 0.45 ? colors[0] : colors[2],
      radiusScale: 1.28, alpha: 0.99, haloAlpha: specular ? 0.18 : 0.07,
    };
  }
  if (part === "tail" || part === "fin") {
    return {
      fill: point.fish % 2 === 0 ? colors[2] : colors[1],
      radiusScale: 0.96, alpha: 0.94,
      haloAlpha: glint ? 0.11 : 0,
    };
  }
  // Interior dots are purposely varied so the fish has a light-facing
  // dorsal side and deeper ventral side, not a flat random-color cloud.
  const fill = specular ? "#f6ffff"
    : upper > 0.72 ? colors[0]
    : upper > 0.37 ? colors[1]
    : localX > 0.20 ? colors[3] : colors[2];
  return {
    fill,
    radiusScale: specular ? 1.20 : upper > 0.5 ? 1.08 : 0.91,
    alpha: specular ? 1 : 0.80 + 0.16 * upper,
    haloAlpha: specular ? 0.18 : 0,
  };
}

/**
 * Underpainting is only a translucent local fish halo, not a filled raster
 * sprite. The bright form is still defined by the actual semantic DOTs.
 */
export interface DotAliveFishAura {
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
  readonly color: string;
  readonly alpha: number;
}
export function dotAliveFishAura(
  fish: AliveFish, fishIndex: number, motionX: number, motionY: number,
): DotAliveFishAura {
  if (![fish.x, fish.y, fish.length, motionX, motionY].every(Number.isFinite) ||
      !Number.isSafeInteger(fishIndex) || fishIndex < 0 ||
      fish.length <= 0) {
    throw new RangeError("Invalid DOT Alive fish aura");
  }
  return {
    x: fish.x + motionX,
    y: fish.y + motionY,
    radiusX: fish.length * 0.39,
    radiusY: fish.length * 0.188,
    color: ["#5ae6ff", "#ff9c8f", "#87baff", "#91eadd"][fishIndex % 4],
    alpha: 0.085,
  };
}
