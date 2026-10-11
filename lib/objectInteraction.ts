import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { ObjectPosition } from "@/lib/visualObjects";

/** Pointer coordinates in canvas pixels (not normalized scene coordinates). */
export interface CanvasPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * A drag stores the initial pointer and object positions in normalized
 * coordinates to avoid a jump when grabbing an object off-center.
 */
export interface ObjectDragSession {
  readonly objectId: string;
  readonly startPointer: ObjectPosition;
  readonly startPosition: ObjectPosition;
}

/**
 * Hit-test the scene's visual objects in reverse display order (top first).
 * Return the selected object's ID or null when the point hits empty canvas.
 * The positive tolerance in pixels helps with selecting thin primitives.
 */
export function pickSceneObject(
  scene: MultiObjectScene,
  point: CanvasPoint,
  width: number,
  height: number,
  tolerancePx = 10
): string | null {
  void scene;
  void point;
  void width;
  void height;
  void tolerancePx;
  throw new Error("T13 object interaction implementation pending");
}

/**
 * Start an explicit drag for one known object.
 * Selecting and dragging are separate operations so missed clicks never
 * accidentally begin moving anything.
 */
export function beginObjectDrag(
  scene: MultiObjectScene,
  objectId: string,
  point: CanvasPoint,
  width: number,
  height: number
): ObjectDragSession {
  void scene;
  void objectId;
  void point;
  void width;
  void height;
  throw new Error("T13 object interaction implementation pending");
}

/**
 * Produce a new scene with only the dragged object's position changed.
 * Preserve the initial grabbing offset and clamp the center to the viewport.
 * Calling this must not mutate the supplied scene or drag session.
 */
export function moveObjectDrag(
  scene: MultiObjectScene,
  session: ObjectDragSession,
  point: CanvasPoint,
  width: number,
  height: number
): MultiObjectScene {
  void scene;
  void session;
  void point;
  void width;
  void height;
  throw new Error("T13 object interaction implementation pending");
}
