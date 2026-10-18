import {
  STUDENT_VIEWPORT_MAX_ZOOM,
  STUDENT_VIEWPORT_MIN_ZOOM,
  type StudentCanvasViewport,
} from "@/lib/studentCanvasViewport";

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

function validCamera(input: unknown, label: string): StudentCanvasViewport {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError(label + " must be a camera");
  }
  const camera = input as Partial<StudentCanvasViewport>;
  if (typeof camera.zoom !== "number" ||
      !Number.isFinite(camera.zoom) ||
      camera.zoom < STUDENT_VIEWPORT_MIN_ZOOM ||
      camera.zoom > STUDENT_VIEWPORT_MAX_ZOOM ||
      typeof camera.offsetX !== "number" ||
      !Number.isFinite(camera.offsetX) ||
      typeof camera.offsetY !== "number" ||
      !Number.isFinite(camera.offsetY)) {
    throw new RangeError(label + " must have bounded zoom and finite offsets");
  }
  return {
    zoom: camera.zoom,
    offsetX: camera.offsetX,
    offsetY: camera.offsetY,
  };
}

function validTiming(startedAtMs: unknown, durationMs: unknown): void {
  if (typeof startedAtMs !== "number" ||
      !Number.isFinite(startedAtMs) || startedAtMs < 0 ||
      typeof durationMs !== "number" || !Number.isFinite(durationMs) ||
      durationMs < 120 || durationMs > 1200) {
    throw new RangeError("Camera transition timing must be finite, positive and bounded");
  }
}

/**
 * Pure, detachable camera transition. It does not own RAF, scene coordinates,
 * DOT particles, selection, approval or browser state.
 */
export function createExploreCameraTransition(
  from: StudentCanvasViewport,
  to: StudentCanvasViewport,
  startedAtMs: number,
  durationMs: number = EXPLORE_CAMERA_TRANSITION_MS
): ExploreCameraTransition {
  validTiming(startedAtMs, durationMs);
  return {
    from: validCamera(from, "Source"),
    to: validCamera(to, "Destination"),
    startedAtMs,
    durationMs,
  };
}

/**
 * Independent deterministic camera-only interpolation. RAF scheduling and
 * cancellation remain owned by the Explore UI and never by this module.
 */
export function sampleExploreCameraTransition(
  transition: ExploreCameraTransition,
  nowMs: number
): ExploreCameraTransitionFrame {
  if (!transition || typeof transition !== "object" ||
      Array.isArray(transition)) {
    throw new RangeError("Camera transition must be an object");
  }
  const from = validCamera(transition.from, "Source");
  const to = validCamera(transition.to, "Destination");
  validTiming(transition.startedAtMs, transition.durationMs);
  if (typeof nowMs !== "number" || !Number.isFinite(nowMs) || nowMs < 0) {
    throw new RangeError("Sample timestamp must be finite and nonnegative");
  }

  const elapsed = (nowMs - transition.startedAtMs) / transition.durationMs;
  const progress = Math.min(1, Math.max(0, elapsed));
  if (progress === 0) {
    return { camera: from, progress: 0, complete: false };
  }
  if (progress === 1) {
    return { camera: to, progress: 1, complete: true };
  }

  const eased = progress < 0.5
    ? 4 * progress ** 3
    : 1 - (-2 * progress + 2) ** 3 / 2;
  // Weighted interpolation avoids overflow in (b - a) when two individually
  // finite offsets are very large and have opposite signs.
  const interpolate = (a: number, b: number) => a * (1 - eased) + b * eased;
  return {
    camera: {
      zoom: interpolate(from.zoom, to.zoom),
      offsetX: interpolate(from.offsetX, to.offsetX),
      offsetY: interpolate(from.offsetY, to.offsetY),
    },
    progress,
    complete: false,
  };
}
