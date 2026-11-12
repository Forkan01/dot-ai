/**
 * DOT Alive C2: a recognizable fish silhouette described by semantic dots.
 *
 * Local coordinates look toward +X. The scene flips the X coordinate for
 * fish swimming left. No photographs, model outputs, or frame randomness.
 */
export type DotAliveFishPart =
  | "body" | "tail" | "fin" | "eye"
  | "contour" | "gill" | "scale" | "pupil";

export interface DotAliveFishLocalPoint {
  readonly x: number;
  readonly y: number;
  readonly part: DotAliveFishPart;
}

const GOLD = 0.6180339887498949;
const fract = (n: number) => n - Math.floor(n);

function triangle(
  u: number, v: number,
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
): readonly [number, number] {
  const s = Math.sqrt(u);
  return [
    (1 - s) * a[0] + s * (1 - v) * b[0] + s * v * c[0],
    (1 - s) * a[1] + s * (1 - v) * b[1] + s * v * c[1],
  ];
}

function bodyAt(theta: number, r: number): readonly [number, number] {
  const x = 0.018 + 0.385 * r * Math.cos(theta);
  // Body tapers to a pointed snout and broadens over the shoulder.
  const taper = 1 - 0.27 * Math.max(0, x);
  return [x, 0.20 * r * Math.sin(theta) * taper];
}

/**
 * Shapes use stable index-based sampling with explicit fins, gill arc,
 * repeated scale accents and a contrasting eye/pupil. Semantic parts
 * remain recognizable even with animation and reduced motion disabled.
 */
export function dotAliveFishLocalPoint(
  index: number, count: number,
): DotAliveFishLocalPoint {
  if (!Number.isSafeInteger(index) || !Number.isSafeInteger(count) ||
      count <= 0 || index < 0 || index >= count) {
    throw new RangeError("Invalid DOT Alive fish sampling index");
  }
  const share = index / count;
  const u = fract((index + 1) * GOLD);
  const v = fract((index + 1) * 0.7548776662466927);

  if (share < 0.53) {
    const p = bodyAt(2 * Math.PI * u, Math.sqrt(v));
    return { x: p[0], y: p[1], part: "body" };
  }
  if (share < 0.69) {
    // Two forked tail lobes connect to a narrow caudal peduncle.
    const upper = index % 2 === 0;
    const p = upper
      ? triangle(u, v, [-0.30, 0], [-0.64, -0.245], [-0.53, -0.018])
      : triangle(u, v, [-0.30, 0], [-0.64, 0.245], [-0.53, 0.018]);
    return { x: p[0], y: p[1], part: "tail" };
  }
  if (share < 0.80) {
    const dorsal = index % 3 !== 0;
    const p = dorsal
      ? triangle(u, v, [-0.18, -0.12], [-0.07, -0.33], [0.13, -0.15])
      : triangle(u, v, [-0.13, 0.12], [0.02, 0.28], [0.19, 0.12]);
    return { x: p[0], y: p[1], part: "fin" };
  }
  if (share < 0.885) {
    // High-contrast outer edge so the fish stays recognizable when paused.
    const p = bodyAt(2 * Math.PI * u, 0.985);
    return { x: p[0], y: p[1], part: "contour" };
  }
  if (share < 0.925) {
    // A curved gill line just behind the eye.
    const theta = -1.15 + v * 2.3;
    return {
      x: 0.12 - 0.018 * Math.cos(theta),
      y: 0.13 * Math.sin(theta),
      part: "gill",
    };
  }
  if (share < 0.965) {
    const x = -0.22 + 0.37 * u;
    return {
      x, y: 0.11 * Math.sin((x + 0.22) * 12.0 + v * Math.PI),
      part: "scale",
    };
  }
  const angle = u * 2 * Math.PI;
  if (share < 0.988) {
    return {
      x: 0.285 + 0.025 * Math.cos(angle),
      y: -0.065 + 0.025 * Math.sin(angle),
      part: "eye",
    };
  }
  return {
    x: 0.286 + 0.009 * Math.cos(angle),
    y: -0.065 + 0.009 * Math.sin(angle),
    part: "pupil",
  };
}

/** Bounded local-space extent, useful for scene containment and QA. */
export const DOT_ALIVE_FISH_EXTENTS = Object.freeze({
  minX: -0.65, maxX: 0.42, minY: -0.35, maxY: 0.30,
});
