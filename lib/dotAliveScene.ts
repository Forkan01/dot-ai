/**
 * DOT Alive A — deterministic, curated 2D fish target geometry.
 *
 * These are semantic DOT particle targets, not images or model output.
 * Local Canvas 2D renders the same targets; no per-frame randomness.
 */
export type AlivePart = "body" | "tail" | "fin" | "eye";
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
const GOLD = 0.6180339887498949;
const fract = (value: number): number => value - Math.floor(value);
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
function trianglePoint(
  t: number, u: number,
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
): readonly [number, number] {
  const s = Math.sqrt(t);
  return [
    (1 - s) * a[0] + s * (1 - u) * b[0] + s * u * c[0],
    (1 - s) * a[1] + s * (1 - u) * b[1] + s * u * c[1],
  ];
}
function fishLocalPoint(index: number, total: number): {
  readonly x: number; readonly y: number; readonly part: AlivePart;
} {
  const share = index / Math.max(1, total);
  const u = fract((index + 1) * GOLD);
  const v = fract((index + 1) * 0.7548776662);
  if (share < 0.68) {
    // Dense elliptical silhouette with a tapered head region.
    const theta = 2 * Math.PI * u;
    const r = Math.sqrt(v);
    let x = 0.015 + 0.38 * r * Math.cos(theta);
    const y = 0.19 * r * Math.sin(theta) * (1 - 0.27 * Math.max(0, x));
    // A pointed nose, not a perfect circular blob.
    if (x > 0.26) x += 0.10 * ((x - 0.26) / 0.14);
    return { x, y, part: "body" };
  }
  if (share < 0.85) {
    const upper = index % 2 === 0;
    const point = upper
      ? trianglePoint(u, v, [-0.30, 0], [-0.61, -0.23], [-0.52, 0.015])
      : trianglePoint(u, v, [-0.30, 0], [-0.61, 0.23], [-0.52, -0.015]);
    return { x: point[0], y: point[1], part: "tail" };
  }
  if (share < 0.93) {
    const point = trianglePoint(u, v, [-0.21, -0.09], [0.01, -0.31], [0.16, -0.12]);
    return { x: point[0], y: point[1], part: "fin" };
  }
  if (share < 0.98) {
    const point = trianglePoint(u, v, [-0.11, 0.10], [0.09, 0.26], [0.20, 0.12]);
    return { x: point[0], y: point[1], part: "fin" };
  }
  const angle = 2 * Math.PI * u;
  return {
    x: 0.275 + 0.018 * Math.cos(angle),
    y: -0.052 + 0.018 * Math.sin(angle),
    part: "eye",
  };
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
      const local = fishLocalPoint(i, portion);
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
