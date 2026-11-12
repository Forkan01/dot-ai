import { dotAliveFishLocalPoint, type DotAliveFishPart } from "./dotAliveFishAnatomy";

/**
 * Small distant fish schools, built from the same semantic DOT fish point
 * recipe as the foreground creatures. These are visual accents and never
 * replace the four larger fish used in the fish↔wordmark transformation.
 */
export interface DotAliveAmbientPoint {
  readonly x: number;
  readonly y: number;
  readonly group: number;
  readonly fish: number;
  readonly part: DotAliveFishPart;
  readonly depth: number;
}
export interface DotAliveAmbientMotion {
  readonly x: number;
  readonly y: number;
}
const finitePositive = (n: number) => Number.isFinite(n) && n > 0;

export function createDotAliveAmbientSchool(
  width: number, height: number,
): DotAliveAmbientPoint[] {
  if (!finitePositive(width) || !finitePositive(height) ||
      width > 6000 || height > 6000) {
    throw new RangeError("Invalid DOT Alive shoal viewport");
  }
  const mobile = width < 640;
  const groups = [
    { x: width * (mobile ? 0.82 : 0.80), y: height * (mobile ? 0.135 : 0.145), n: mobile ? 4 : 6, direction: -1 as const },
    { x: width * (mobile ? 0.37 : 0.46), y: height * (mobile ? 0.68 : 0.67), n: mobile ? 3 : 5, direction: 1 as const },
  ];
  const output: DotAliveAmbientPoint[] = [];
  for (let group = 0; group < groups.length; group++) {
    const g = groups[group];
    for (let fish = 0; fish < g.n; fish++) {
      const length = (mobile ? 12 : 21) * (0.84 + (fish % 3) * 0.1);
      const advance = mobile ? 19 : 29;
      const centerX = g.x + (fish - (g.n - 1) / 2) * advance;
      const centerY = g.y + Math.sin(fish * 1.77 + group * 2.1) * (mobile ? 7 : 10);
      const count = mobile ? 30 : 36;
      for (let i = 0; i < count; i++) {
        const local = dotAliveFishLocalPoint(i, count);
        output.push({
          x: centerX + local.x * length * g.direction,
          y: centerY + local.y * length,
          group,
          fish,
          part: local.part,
          depth: 0.5 + (fish % 3) * 0.14,
        });
      }
    }
  }
  return output;
}

/**
 * The schools circulate quietly behind the branding without random jitter.
 * Each school's particles share a group offset. Motion stays bounded and
 * continuous, even when the window is resized and its targets regenerated.
 */
export function dotAliveAmbientMotion(
  point: DotAliveAmbientPoint,
  elapsedMs: number,
  reducedMotion = false,
): DotAliveAmbientMotion {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 ||
      !Number.isSafeInteger(point.group) || point.group < 0 ||
      !Number.isSafeInteger(point.fish) || point.fish < 0) {
    throw new RangeError("Invalid DOT Alive ambient motion");
  }
  if (reducedMotion) return { x: 0, y: 0 };
  const t = elapsedMs / 1000;
  const phase = point.group * 2.05 + point.fish * 0.14;
  const direction = point.group === 0 ? -1 : 1;
  return {
    x: direction * Math.sin(t * 0.29 + phase) * 11,
    y: Math.sin(t * 0.44 + phase) * 3.4 +
      Math.sin(t * 0.62 + point.fish * 0.8) * 1.1,
  };
}
