import type { Dot } from "./dotEngine";
import { dotAliveFrameAt, type DotAlivePhase } from "./dotAliveBranding";
import { DOT_ALIVE_TIMELINE } from "./dotAliveScene";

/**
 * Rebase the CURRENT scene without generating randomized replacement dots.
 * Fractional-index sampling preserves a stable spread when a responsive
 * viewport requires more or fewer particles (e.g. desktop -> phone).
 * The caller reapplies resized fish/branding targets with DOT setTargets.
 */
export function rebaseDotAliveDots(
  existing: readonly Dot[],
  nextCount: number,
  oldWidth: number,
  oldHeight: number,
  newWidth: number,
  newHeight: number,
): Dot[] {
  if (!Number.isSafeInteger(nextCount) || nextCount < 0 || nextCount > 4000 ||
      [oldWidth, oldHeight, newWidth, newHeight].some(value =>
        !Number.isFinite(value) || value <= 0)) {
    throw new RangeError("Invalid DOT Alive resize dimensions or dot count");
  }
  if (nextCount === 0) return [];
  if (existing.length === 0) {
    throw new RangeError("DOT Alive resize requires an existing scene");
  }
  const scaleX = newWidth / oldWidth;
  const scaleY = newHeight / oldHeight;
  return Array.from({ length: nextCount }, (_, index) => {
    const previousIndex = Math.min(
      existing.length - 1,
      Math.floor((index + 0.5) * existing.length / nextCount),
    );
    const source = existing[previousIndex];
    return {
      id: index,
      x: source.x * scaleX,
      y: source.y * scaleY,
      targetX: source.targetX * scaleX,
      targetY: source.targetY * scaleY,
      radius: source.radius,
      opacity: source.opacity,
    };
  });
}

/**
 * While gathering or reforming, finish inside the SAME phase boundary;
 * otherwise use a brief easing to new positions without replaying the loop.
 */
export function dotAliveResizeEaseMs(
  elapsedMs: number,
  phase: DotAlivePhase,
): number {
  const state = dotAliveFrameAt(elapsedMs);
  if (state.phase !== phase) {
    throw new RangeError("DOT Alive resize phase must match the animation clock");
  }
  if (phase === "gather") {
    return Math.max(16, (1 - state.progress) * DOT_ALIVE_TIMELINE.morphMs);
  }
  if (phase === "reform") {
    return Math.max(16, (1 - state.progress) * DOT_ALIVE_TIMELINE.reformMs);
  }
  return 200;
}
