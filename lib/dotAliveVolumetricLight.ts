/** C4 — soft, deterministic underwater light corridors. */
export interface DotAliveLightRay {
  readonly x: number;
  readonly bend: number;
  readonly width: number;
  readonly endY: number;
  readonly intensity: number;
}
export function dotAliveLightRays(
  width: number, height: number,
): DotAliveLightRay[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width < 1 || height < 1 || width > 6000 || height > 6000) {
    throw new RangeError("Invalid DOT Alive light viewport");
  }
  const mobile = width < 640;
  const count = mobile ? 4 : 6;
  return Array.from({ length: count }, (_, i) => {
    const u = (i + 0.58) / (count + 0.15);
    return {
      x: width * (0.10 + u * 0.82),
      bend: width * (0.015 + 0.008 * Math.sin(i * 2.3)) * (i % 2 ? -1 : 1),
      width: Math.min(mobile ? 80 : 200, width * (mobile ? 0.205 : 0.14)),
      endY: height * (0.66 + (i % 3) * 0.045),
      intensity: 0.78 + (i % 3) * 0.10,
    };
  });
}
