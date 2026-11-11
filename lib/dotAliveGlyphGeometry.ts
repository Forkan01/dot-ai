/**
 * DOT Alive C1 — deterministic, spatially distributed glyph sampling.
 * A separate sample budget for EACH visible glyph keeps narrow characters
 * and the small tagline from disappearing into random clusters.
 *
 * No DOM, Canvas, network, or provider dependencies in this module.
 */
export interface DotAliveInkPoint {
  readonly x: number;
  readonly y: number;
}
function morton(x: number, y: number): number {
  // Glyph masks stay well under 4096px. Interleaved Morton order distributes
  // regularly selected points across 2D ink instead of scanning in rows.
  let code = 0;
  for (let bit = 0; bit < 12; bit++) {
    code |= ((x >>> bit) & 1) << (bit * 2);
    code |= ((y >>> bit) & 1) << (bit * 2 + 1);
  }
  return code;
}

export function sampleDotAliveGlyphInk(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  count: number,
): DotAliveInkPoint[] {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || width > 4096 || height > 4096 ||
      !Number.isSafeInteger(count) || count < 0 || count > 4000 ||
      rgba.length !== width * height * 4) {
    throw new RangeError("Invalid DOT Alive glyph mask");
  }
  if (count === 0) return [];
  const ink: Array<DotAliveInkPoint & { order: number }> = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] >= 120) {
        ink.push({ x, y, order: morton(x, y) });
      }
    }
  }
  if (ink.length === 0) return [];
  ink.sort((a, b) => a.order - b.order || a.x - b.x || a.y - b.y);
  // Unique pixel coordinates until the ink itself has fewer pixels than dots.
  return Array.from({ length: count }, (_, i) => {
    const selected = ink[Math.floor((i + 0.5) * ink.length / count)];
    return { x: selected.x, y: selected.y };
  });
}

/** Area-weighted allocations with a minimum floor for thin I/L glyphs. */
export function allocateDotAliveGlyphCounts(
  areas: readonly number[], count: number,
): number[] {
  if (!Number.isSafeInteger(count) || count < 0 || count > 4000 ||
      areas.length > 200 ||
      areas.some(a => !Number.isSafeInteger(a) || a < 0)) {
    throw new RangeError("Invalid DOT Alive glyph allocation");
  }
  const allocation = Array<number>(areas.length).fill(0);
  const active = areas.map((area, index) => ({ area, index }))
    .filter(item => item.area > 0);
  if (!active.length || count === 0) return allocation;

  const base = Math.min(12, Math.floor(count / active.length));
  for (const item of active) allocation[item.index] = base;
  const remaining = count - base * active.length;
  const weightTotal = active.reduce((sum, item) => sum + Math.sqrt(item.area), 0);
  const shares = active.map(item => {
    const exact = remaining * Math.sqrt(item.area) / weightTotal;
    const integer = Math.floor(exact);
    allocation[item.index] += integer;
    return { index: item.index, residual: exact - integer };
  });
  let leftover = count - allocation.reduce((sum, n) => sum + n, 0);
  shares.sort((a, b) => b.residual - a.residual || a.index - b.index);
  for (let i = 0; i < shares.length && leftover > 0; i++, leftover--) {
    allocation[shares[i].index]++;
  }
  return allocation;
}

/**
 * Preserve left-to-right scene composition during fish→wordmark morphing:
 * fish on the left predominantly populate letters on the left. Unlike
 * naive index mapping, this avoids large numbers of crossing trajectories.
 */
export function matchDotAliveTargets<T extends DotAliveInkPoint>(
  source: readonly DotAliveInkPoint[],
  target: readonly T[],
): T[] {
  if (source.length !== target.length) {
    throw new RangeError("DOT Alive target count mismatch");
  }
  if (source.length === 0) return [];
  const finite = (p: DotAliveInkPoint) =>
    Number.isFinite(p.x) && Number.isFinite(p.y);
  if (!source.every(finite) || !target.every(finite)) {
    throw new RangeError("DOT Alive target coordinates must be finite");
  }
  const order = source.map((p, index) => ({ ...p, index }))
    .sort((a, b) => a.x - b.x || a.y - b.y || a.index - b.index);
  const sorted = target.map((p, index) => ({ point: p, index }))
    .sort((a, b) =>
      a.point.x - b.point.x || a.point.y - b.point.y || a.index - b.index);
  const result = Array<T>(target.length);
  for (let i = 0; i < order.length; i++) {
    result[order[i].index] = sorted[i].point;
  }
  return result;
}
