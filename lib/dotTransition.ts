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
 * Begin a new transition using each dot's current position and target.
 * Implementation is intentionally deferred until the T06 regression tests run.
 */
export function beginDotTransition(
  dots: Dot[],
  durationMs: number,
  startTimeMs: number
): DotTransition {
  void dots;
  void durationMs;
  void startTimeMs;
  throw new Error("T06 implementation pending");
}

/**
 * Advance a transition to an absolute timestamp.
 * Returns true when all dots have reached their captured target positions.
 */
export function updateDotTransition(
  transition: DotTransition,
  nowMs: number
): boolean {
  void transition;
  void nowMs;
  throw new Error("T06 implementation pending");
}
