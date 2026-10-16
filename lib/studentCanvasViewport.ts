import type { CanvasBounds } from "@/lib/previewPointerInteraction";
import type { CanvasPoint } from "@/lib/objectInteraction";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * Separate view camera in intrinsic canvas pixels. Never modify scene
 * object geometry or particle state to zoom/pan.
 */
export interface StudentCanvasViewport {
  readonly zoom: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

export const STUDENT_VIEWPORT_MIN_ZOOM = 0.5;
export const STUDENT_VIEWPORT_MAX_ZOOM = 3;

export function createStudentCanvasViewport(): StudentCanvasViewport {
  return { zoom: 1, offsetX: 0, offsetY: 0 };
}

/** T25-A2-B intentional RED stubs — contracts not yet implemented. */
export function projectStudentCanvasPoint(
  camera: StudentCanvasViewport,
  point: CanvasPoint
): CanvasPoint {
  void camera; void point;
  throw new Error("T25-A2-B RED: camera projection not implemented");
}

export function unprojectStudentCanvasPoint(
  camera: StudentCanvasViewport,
  point: CanvasPoint
): CanvasPoint {
  void camera; void point;
  throw new Error("T25-A2-B RED: camera inverse not implemented");
}

export function clientPointToStudentScene(
  clientX: number,
  clientY: number,
  bounds: CanvasBounds,
  width: number,
  height: number,
  camera: StudentCanvasViewport
): CanvasPoint {
  void clientX; void clientY; void bounds;
  void width; void height; void camera;
  throw new Error("T25-A2-B RED: CSS pointer and camera mapping not implemented");
}

export function zoomStudentCanvasViewport(
  camera: StudentCanvasViewport,
  factor: number,
  width: number,
  height: number,
  anchor?: CanvasPoint
): StudentCanvasViewport {
  void camera; void factor; void width; void height; void anchor;
  throw new Error("T25-A2-B RED: anchored zoom not implemented");
}

export function panStudentCanvasViewport(
  camera: StudentCanvasViewport,
  dx: number,
  dy: number
): StudentCanvasViewport {
  void camera; void dx; void dy;
  throw new Error("T25-A2-B RED: camera pan not implemented");
}

export function frameStudentCanvasObject(
  camera: StudentCanvasViewport,
  normalizedPosition: ObjectPosition,
  width: number,
  height: number
): StudentCanvasViewport {
  void camera; void normalizedPosition; void width; void height;
  throw new Error("T25-A2-B RED: frame selected object not implemented");
}

export function resetStudentCanvasViewport(): StudentCanvasViewport {
  return createStudentCanvasViewport();
}
