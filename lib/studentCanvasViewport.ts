import { clientPointToCanvas, type CanvasBounds } from "@/lib/previewPointerInteraction";
import type { CanvasPoint } from "@/lib/objectInteraction";
import type { ObjectPosition } from "@/lib/visualObjects";

/** Intrinsic Canvas2D view camera, independent of scene and particle data. */
export interface StudentCanvasViewport {
  readonly zoom: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

export const STUDENT_VIEWPORT_MIN_ZOOM = 0.5;
export const STUDENT_VIEWPORT_MAX_ZOOM = 3;

function validCamera(camera: StudentCanvasViewport): void {
  if (!camera || typeof camera !== "object" || Array.isArray(camera) ||
      !Number.isFinite(camera.zoom) || camera.zoom <= 0 ||
      !Number.isFinite(camera.offsetX) || !Number.isFinite(camera.offsetY)) {
    throw new RangeError("Camera zoom and offsets must be finite; zoom must be positive");
  }
}

function validPoint(point: CanvasPoint): void {
  if (!point || typeof point !== "object" || Array.isArray(point) ||
      !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Canvas point must have finite coordinates");
  }
}

function validDimensions(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

function makeCamera(zoom: number, offsetX: number, offsetY: number): StudentCanvasViewport {
  const camera = { zoom, offsetX, offsetY };
  validCamera(camera);
  return camera;
}

function makePoint(x: number, y: number): CanvasPoint {
  const point = { x, y };
  validPoint(point);
  return point;
}

export function createStudentCanvasViewport(): StudentCanvasViewport {
  return { zoom: 1, offsetX: 0, offsetY: 0 };
}

/** Convert a scene-pixel point into the intrinsic viewport coordinate system. */
export function projectStudentCanvasPoint(
  camera: StudentCanvasViewport,
  point: CanvasPoint
): CanvasPoint {
  validCamera(camera);
  validPoint(point);
  return makePoint(
    point.x * camera.zoom + camera.offsetX,
    point.y * camera.zoom + camera.offsetY
  );
}

/** Convert an intrinsic display pixel back into unmodified scene pixels. */
export function unprojectStudentCanvasPoint(
  camera: StudentCanvasViewport,
  point: CanvasPoint
): CanvasPoint {
  validCamera(camera);
  validPoint(point);
  return makePoint(
    (point.x - camera.offsetX) / camera.zoom,
    (point.y - camera.offsetY) / camera.zoom
  );
}

/** CSS-scaled client point -> canvas display pixels -> inverse scene camera. */
export function clientPointToStudentScene(
  clientX: number,
  clientY: number,
  bounds: CanvasBounds,
  width: number,
  height: number,
  camera: StudentCanvasViewport
): CanvasPoint {
  validCamera(camera);
  return unprojectStudentCanvasPoint(
    camera,
    clientPointToCanvas(clientX, clientY, bounds, width, height)
  );
}

/** Clamp relative zoom and keep the pixel under the anchor visually fixed. */
export function zoomStudentCanvasViewport(
  camera: StudentCanvasViewport,
  factor: number,
  width: number,
  height: number,
  anchor?: CanvasPoint
): StudentCanvasViewport {
  validCamera(camera);
  validDimensions(width, height);
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new RangeError("Zoom factor must be finite and positive");
  }
  const center = anchor ?? { x: width / 2, y: height / 2 };
  validPoint(center);
  const requested = camera.zoom * factor;
  if (!Number.isFinite(requested)) {
    throw new RangeError("Zoom factor produced an invalid zoom");
  }
  const zoom = Math.max(STUDENT_VIEWPORT_MIN_ZOOM,
    Math.min(STUDENT_VIEWPORT_MAX_ZOOM, requested));
  if (zoom === camera.zoom) return makeCamera(camera.zoom, camera.offsetX, camera.offsetY);

  const fixedPoint = unprojectStudentCanvasPoint(camera, center);
  return makeCamera(
    zoom,
    center.x - fixedPoint.x * zoom,
    center.y - fixedPoint.y * zoom
  );
}

export function panStudentCanvasViewport(
  camera: StudentCanvasViewport,
  dx: number,
  dy: number
): StudentCanvasViewport {
  validCamera(camera);
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    throw new RangeError("Pan distance must be finite");
  }
  return makeCamera(camera.zoom, camera.offsetX + dx, camera.offsetY + dy);
}

/** Center an actual normalized object location without touching its geometry. */
export function frameStudentCanvasObject(
  camera: StudentCanvasViewport,
  normalizedPosition: ObjectPosition,
  width: number,
  height: number
): StudentCanvasViewport {
  validCamera(camera);
  validDimensions(width, height);
  if (!normalizedPosition || typeof normalizedPosition !== "object" ||
      !Number.isFinite(normalizedPosition.x) ||
      !Number.isFinite(normalizedPosition.y) ||
      normalizedPosition.x < 0 || normalizedPosition.x > 1 ||
      normalizedPosition.y < 0 || normalizedPosition.y > 1) {
    throw new RangeError("Object position must be normalized between zero and one");
  }
  return makeCamera(
    camera.zoom,
    width / 2 - normalizedPosition.x * width * camera.zoom,
    height / 2 - normalizedPosition.y * height * camera.zoom
  );
}

export function resetStudentCanvasViewport(): StudentCanvasViewport {
  return createStudentCanvasViewport();
}
