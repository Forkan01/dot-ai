import type { Dot } from "@/lib/dotEngine";

export interface DotPosition {
  x: number;
  y: number;
}

/**
 * A single linear transition from captured start positions to captured targets.
 * Times use one monotonic clock (for example requestAnimationFrame timestamps).
 */
export interface DotTransition {
  readonly dots: Dot[];
  readonly starts: readonly DotPosition[];
  readonly targets: readonly DotPosition[];
  readonly startTimeMs: number;
  readonly durationMs: number;
}

/**
 * Capture current positions and targets without moving any dots.
 * A new transition can start mid-motion, using the dots' current locations.
 */
export function beginDotTransition(
  dots: Dot[],
  durationMs: number,
  startTimeMs: number
): DotTransition {
  if (!Number.isFinite(durationMs) || durationMs < 0) {
    throw new RangeError("Transition duration must be finite and non-negative");
  }
  if (!Number.isFinite(startTimeMs)) {
    throw new RangeError("Transition start time must be finite");
  }

  return {
    dots,
    starts: dots.map(({ x, y }) => ({ x, y })),
    targets: dots.map(({ targetX, targetY }) => ({
      x: targetX,
      y: targetY,
    })),
    startTimeMs,
    durationMs,
  };
}

/**
 * Sample a transition at an absolute timestamp, independently of frame rate.
 * Returns true once the transition has reached its destination.
 */
export function updateDotTransition(
  transition: DotTransition,
  nowMs: number
): boolean {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError("Transition timestamp must be finite");
  }

  const { dots, starts, targets, startTimeMs, durationMs } = transition;
  const elapsedMs = nowMs - startTimeMs;
  const complete = elapsedMs >= durationMs;

  // A zero-duration transition completes at its start time.
  const progress =
    durationMs === 0
      ? (elapsedMs >= 0 ? 1 : 0)
      : Math.max(0, Math.min(1, elapsedMs / durationMs));

  for (let i = 0; i < dots.length; i++) {
    const start = starts[i];
    const target = targets[i];

    if (complete) {
      // Set exact target coordinates rather than relying on rounding.
      dots[i].x = target.x;
      dots[i].y = target.y;
    } else {
      dots[i].x = start.x + (target.x - start.x) * progress;
      dots[i].y = start.y + (target.y - start.y) * progress;
    }
  }

  return complete;
}
