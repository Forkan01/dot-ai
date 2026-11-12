/**
 * DOT Alive A — deterministic, curated 2D fish target geometry.
 *
 * These are semantic DOT particle targets, not images or model output.
 * Local Canvas 2D renders the same targets; no per-frame randomness.
 */
import { dotAliveFishLocalPoint, type DotAliveFishPart } from "./dotAliveFishAnatomy";

export type AlivePart = DotAliveFishPart;
export interface AlivePoint {
  readonly x: number;
  readonly y: number;
  readonly fish: number;
  readonly part: AlivePart;
}
export interface AliveFish {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly direction: 1 | -1;
  readonly share: number;
}
const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

export function dotAliveParticleBudget(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0) throw new RangeError("Invalid DOT Alive viewport");
  const area = width * height;
  if (width < 640) return clamp(Math.round(area / 365), 750, 1100);
  if (width < 1024) return clamp(Math.round(area / 850), 620, 1100);
  return clamp(Math.round(area / 1050), 850, 1800);
}

/** All fish stay above the prompt, with explicit mobile composition. */
export function dotAliveFishLayout(width: number, height: number): readonly AliveFish[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0) throw new RangeError("Invalid DOT Alive viewport");
  const mobile = width < 640;
  if (mobile) {
    return [
      { x: 0.32 * width, y: 0.29 * height,
        length: Math.min(width * 0.44, 190), direction: 1, share: 0.37 },
      { x: 0.73 * width, y: 0.43 * height,
        length: Math.min(width * 0.28, 125), direction: -1, share: 0.22 },
      { x: 0.25 * width, y: 0.57 * height,
        length: Math.min(width * 0.29, 130), direction: 1, share: 0.20 },
      { x: 0.73 * width, y: 0.63 * height,
        length: Math.min(width * 0.32, 145), direction: -1, share: 0.21 },
    ];
  }
  return [
    { x: 0.24 * width, y: 0.30 * height,
      length: Math.min(width * 0.28, 320), direction: 1, share: 0.38 },
    { x: 0.80 * width, y: 0.34 * height,
      length: Math.min(width * 0.22, 250), direction: -1, share: 0.25 },
    { x: 0.18 * width, y: 0.60 * height,
      length: Math.min(width * 0.15, 160), direction: 1, share: 0.17 },
    { x: 0.81 * width, y: 0.62 * height,
      length: Math.min(width * 0.18, 195), direction: -1, share: 0.20 },
  ];
}
/** Convert stable local fish geometry into world-space DOT targets. */
export function createDotAliveSchoolTargets(
  count: number, width: number, height: number,
): AlivePoint[] {
  if (!Number.isSafeInteger(count) || count < 0 || count > 4000)
    throw new RangeError("Invalid DOT Alive particle count");
  const fish = dotAliveFishLayout(width, height);
  const points: AlivePoint[] = [];
  let begin = 0;
  for (let f = 0; f < fish.length; f++) {
    const remaining = count - begin;
    const portion = f === fish.length - 1
      ? remaining : Math.min(remaining, Math.round(count * fish[f].share));
    for (let i = 0; i < portion; i++) {
      const local = dotAliveFishLocalPoint(i, portion);
      points.push({
        x: fish[f].x + local.x * fish[f].length * fish[f].direction,
        y: fish[f].y + local.y * fish[f].length,
        fish: f,
        part: local.part,
      });
    }
    begin += portion;
  }
  return points;
}

/** Foundation loop timing; actual transitions use the existing DOT engine. */
export const DOT_ALIVE_TIMELINE = Object.freeze({
  schoolMs: 5700,
  morphMs: 1850,
  wordmarkMs: 4400,
  reformMs: 1950,
  get totalMs() { return this.schoolMs + this.morphMs + this.wordmarkMs + this.reformMs; },
});
