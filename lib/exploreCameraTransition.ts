import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";

export const EXPLORE_CAMERA_TRANSITION_MS = 480;

export interface ExploreCameraTransition {
  readonly from: StudentCanvasViewport;
  readonly to: StudentCanvasViewport;
  readonly startedAtMs: number;
  readonly durationMs: number;
}

export interface ExploreCameraTransitionFrame {
  readonly camera: StudentCanvasViewport;
  readonly progress: number;
  readonly complete: boolean;
}

/**
 * E2-C1 intentionally RED: the validated transition factory is not yet
 * implemented. The user must verify RED before GREEN changes are made.
 */
export function createExploreCameraTransition(
  from: StudentCanvasViewport,
  to: StudentCanvasViewport,
  startedAtMs: number,
  durationMs: number = EXPLORE_CAMERA_TRANSITION_MS
): ExploreCameraTransition {
  void to;
  return { from, to: from, startedAtMs, durationMs };
}

/** E2-C1 intentionally RED: no camera interpolation yet. */
export function sampleExploreCameraTransition(
  transition: ExploreCameraTransition,
  nowMs: number
): ExploreCameraTransitionFrame {
  void nowMs;
  return { camera: transition.from, progress: 0, complete: false };
}
