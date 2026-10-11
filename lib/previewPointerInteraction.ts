import {
  beginObjectDrag,
  moveObjectDrag,
  pickSceneObject,
  type CanvasPoint,
  type ObjectDragSession,
} from "@/lib/objectInteraction";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";

/** Browser canvas bounding box in CSS pixels, without a DOM dependency. */
export interface CanvasBounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function assertCanvasSize(width: number, height: number): void {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

/**
 * Translate mouse, pen, or touch PointerEvent.clientX/Y into the canvas's
 * intrinsic pixel coordinates. Preserve coordinates outside the canvas for
 * pointer-captured dragging; movement is clamped by the interaction engine.
 */
export function clientPointToCanvas(
  clientX: number,
  clientY: number,
  bounds: CanvasBounds,
  width: number,
  height: number
): CanvasPoint {
  assertCanvasSize(width, height);
  if (
    !Number.isFinite(clientX) || !Number.isFinite(clientY) ||
    bounds === null || typeof bounds !== "object" ||
    !Number.isFinite(bounds.left) || !Number.isFinite(bounds.top) ||
    !Number.isFinite(bounds.width) || bounds.width <= 0 ||
    !Number.isFinite(bounds.height) || bounds.height <= 0
  ) {
    throw new RangeError("Pointer and canvas bounds must be finite and valid");
  }

  const x = ((clientX - bounds.left) / bounds.width) * width;
  const y = ((clientY - bounds.top) / bounds.height) * height;
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RangeError("Transformed pointer coordinates must be finite");
  }

  return { x, y };
}

/** Select the topmost hit object and capture its initial drag offset. */
export function beginPreviewDrag(
  preview: SolarSystemPreview,
  point: CanvasPoint,
  width: number,
  height: number
): ObjectDragSession | null {
  const objectId = pickSceneObject(preview.scene, point, width, height);
  if (objectId === null) {
    return null;
  }

  return beginObjectDrag(preview.scene, objectId, point, width, height);
}

/**
 * Translate only the selected group's live dots and targets by the object's
 * positional delta; preserve its dot identities and every other group.
 * Return updated scene data without mutating the old scene definition.
 *
 * The T13 object-interaction engine validates and constructs a new scene.
 * Stage every dot translation before making mutations to avoid partial moves.
 */
export function updatePreviewDrag(
  preview: SolarSystemPreview,
  session: ObjectDragSession,
  point: CanvasPoint,
  width: number,
  height: number
): SolarSystemPreview {
  // Validation and immutable scene update happen before any dot modification.
  const scene = moveObjectDrag(preview.scene, session, point, width, height);
  const previousObject = preview.scene.objects.find(
    (object) => object.id === session.objectId
  );
  const nextObject = scene.objects.find(
    (object) => object.id === session.objectId
  );
  const selectedGroups = preview.groups.filter(
    (group) => group.objectId === session.objectId
  );

  if (!previousObject || !nextObject || selectedGroups.length !== 1) {
    throw new RangeError("Selected object must own exactly one dot group");
  }

  const deltaX = (nextObject.position.x - previousObject.position.x) * width;
  const deltaY = (nextObject.position.y - previousObject.position.y) * height;

  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
    throw new RangeError("Dragged object displacement must be finite");
  }

  // Keep exact values unchanged when the pointer has not moved.
  if (deltaX === 0 && deltaY === 0) {
    return { scene, groups: preview.groups };
  }

  const dots = selectedGroups[0].dots;
  const staged = dots.map((dot) => {
    const x = dot.x + deltaX;
    const y = dot.y + deltaY;
    const targetX = dot.targetX + deltaX;
    const targetY = dot.targetY + deltaY;

    if (![x, y, targetX, targetY].every(Number.isFinite)) {
      throw new RangeError("Dragged particle positions must be finite");
    }

    return { dot, x, y, targetX, targetY };
  });

  for (const { dot, x, y, targetX, targetY } of staged) {
    dot.x = x;
    dot.y = y;
    dot.targetX = targetX;
    dot.targetY = targetY;
  }

  return { scene, groups: preview.groups };
}
