import { DOT_ALIVE_TIMELINE } from "./dotAliveScene";

/** Pure, deterministic branding plan for the existing DOT particle engine. */
export const DOT_ALIVE_BRAND_TITLE = "DOT AI";
export const DOT_ALIVE_BRAND_TAGLINE = "LEARN VISUALLY";
export type DotAlivePhase = "school" | "gather" | "brand" | "reform";
export interface DotAliveBrandLayout {
  readonly titleCenterY: number;
  readonly taglineCenterY: number;
  readonly titleFontPx: number;
  readonly taglineFontPx: number;
  readonly titleMaxWidth: number;
  readonly taglineMaxWidth: number;
  readonly titleParticles: number;
  readonly taglineParticles: number;
}
export interface DotAliveFrame {
  readonly phase: DotAlivePhase;
  /** Fraction of the phase that has elapsed, 0–1. */
  readonly progress: number;
}
const clamp = (n: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, n));

export function dotAliveBrandLayout(
  width: number, height: number, count: number,
): DotAliveBrandLayout {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0 || !Number.isSafeInteger(count) ||
      count < 1 || count > 4000) {
    throw new RangeError("Invalid DOT Alive branding viewport or particle count");
  }
  const mobile = width < 640;
  const titleFontPx = clamp(
    Math.floor(Math.min(width * (mobile ? 0.19 : 0.12), height * 0.16)),
    28, mobile ? 76 : 162,
  );
  const taglineFontPx = clamp(
    Math.floor(Math.min(width * (mobile ? 0.068 : 0.032), height * 0.058)),
    18, mobile ? 29 : 48,
  );
  const taglineParticles = Math.round(count * (mobile ? 0.46 : 0.43));
  return {
    titleCenterY: height * (mobile ? 0.375 : 0.405),
    taglineCenterY: height * (mobile ? 0.480 : 0.535),
    titleFontPx,
    taglineFontPx,
    titleMaxWidth: width * (mobile ? 0.82 : 0.69),
    taglineMaxWidth: width * (mobile ? 0.88 : 0.62),
    titleParticles: count - taglineParticles,
    taglineParticles,
  };
}

/** Shared clock: exact holds and explicit transition durations. */
export function dotAliveFrameAt(elapsedMs: number): DotAliveFrame {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0)
    throw new RangeError("Invalid DOT Alive timeline");
  const t = elapsedMs % DOT_ALIVE_TIMELINE.totalMs;
  const schoolEnd = DOT_ALIVE_TIMELINE.schoolMs;
  const gatherEnd = schoolEnd + DOT_ALIVE_TIMELINE.morphMs;
  const brandEnd = gatherEnd + DOT_ALIVE_TIMELINE.wordmarkMs;
  if (t < schoolEnd) {
    return { phase: "school", progress: t / schoolEnd };
  }
  if (t < gatherEnd) {
    return {
      phase: "gather",
      progress: (t - schoolEnd) / DOT_ALIVE_TIMELINE.morphMs,
    };
  }
  if (t < brandEnd) {
    return { phase: "brand", progress: (t - gatherEnd) / DOT_ALIVE_TIMELINE.wordmarkMs };
  }
  return {
    phase: "reform",
    progress: (t - brandEnd) / DOT_ALIVE_TIMELINE.reformMs,
  };
}

/**
 * Select distinct mask pixels whenever possible, evenly traversing the
 * candidate list with a coprime stride. Avoid frame-to-frame random flicker.
 */
export function selectDotAliveMaskPoints<T>(
  candidates: readonly T[], count: number,
): T[] {
  if (!Number.isSafeInteger(count) || count < 0 || count > 4000)
    throw new RangeError("Invalid DOT Alive mask sample count");
  if (count === 0) return [];
  if (candidates.length === 0) return [];
  const n = candidates.length;
  let step = Math.max(1, Math.floor(n * 0.6180339887498949));
  const gcd = (a: number, b: number): number => {
    let x = a, y = b;
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  while (gcd(step, n) !== 1) step++;
  const offset = Math.floor(n * 0.137);
  return Array.from({ length: count }, (_, i) =>
    candidates[(offset + i * step) % n]);
}
