import type { Dot } from "./dotEngine";
import type { DotAlivePhase } from "./dotAliveBranding";

export interface DotAliveMorphAppearance {
  /** 1 = full cinematic fish, 0 = full brand typography */
  readonly fishWeight: number;
  /** Body glow must leave early and return late, never ahead of the fish. */
  readonly auraWeight: number;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smoothstep = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

/**
 * C4B: The same fish DOTs become letters. Their color, radius and glow must
 * transform continuously; switching to "plain" dots at gather start causes
 * the visible regression to the old fish before text formation.
 */
export function dotAliveMorphAppearance(
  phase: DotAlivePhase,
  progress: number,
): DotAliveMorphAppearance {
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
    throw new RangeError("Invalid DOT Alive morph progress");
  }
  if (phase === "school") return { fishWeight: 1, auraWeight: 1 };
  if (phase === "brand") return { fishWeight: 0, auraWeight: 0 };
  if (phase === "gather") {
    return {
      fishWeight: 1 - smoothstep(progress),
      auraWeight: 1 - smoothstep(progress / 0.35),
    };
  }
  if (phase === "reform") {
    return {
      fishWeight: smoothstep(progress),
      auraWeight: smoothstep((progress - 0.68) / 0.32),
    };
  }
  throw new RangeError("Unknown DOT Alive morph phase");
}

/** Blend two #RRGGBB colors without changing either original color target. */
export function blendDotAliveHex(
  fishHex: string,
  brandHex: string,
  brandWeight: number,
): string {
  if (!/^#[0-9a-f]{6}$/i.test(fishHex) ||
      !/^#[0-9a-f]{6}$/i.test(brandHex) ||
      !Number.isFinite(brandWeight) ||
      brandWeight < 0 || brandWeight > 1) {
    throw new RangeError("Invalid DOT Alive morph colors");
  }
  if (brandWeight === 0) return fishHex;
  if (brandWeight === 1) return brandHex;
  const a = Number.parseInt(fishHex.slice(1), 16);
  const b = Number.parseInt(brandHex.slice(1), 16);
  const w = smoothstep(brandWeight);
  const channel = (shift: number) =>
    Math.round(((a >>> shift) & 255) * (1 - w) + ((b >>> shift) & 255) * w);
  return "#" + [channel(16), channel(8), channel(0)]
    .map(value => value.toString(16).padStart(2, "0")).join("");
}

/**
 * Last visible school pose is captured in double precision while painting.
 * On gather, mutate the EXISTING DOT objects before starting the transition.
 * The first morph source therefore matches exactly what the user just saw,
 * including tail/fin articulation, drift and a partially resized school.
 */
export function applyDotAliveVisibleHandoff(
  dots: Dot[],
  paintedPose: Float64Array,
): void {
  if (paintedPose.length !== dots.length * 2 ||
      paintedPose.some(value => !Number.isFinite(value))) {
    throw new RangeError("Invalid DOT Alive visible fish pose");
  }
  for (let i = 0; i < dots.length; i++) {
    dots[i].x = paintedPose[i * 2];
    dots[i].y = paintedPose[i * 2 + 1];
  }
}
