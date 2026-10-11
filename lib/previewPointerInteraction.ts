import type { CanvasPoint, ObjectDragSession } from "@/lib/objectInteraction";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";

/** Browser canvas bounding box in CSS pixels, without a DOM dependency. */
export interface CanvasBounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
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
  void clientX;
  void clientY;
  void bounds;
  void width;
  void height;
  throw new Error("T13 canvas pointer integration pending");
}

/** Select the topmost hit object and capture its initial drag offset. */
export function beginPreviewDrag(
  preview: SolarSystemPreview,
  point: CanvasPoint,
  width: number,
  height: number
): ObjectDragSession | null {
  void preview;
  void point;
  void width;
  void height;
  throw new Error("T13 canvas pointer integration pending");
}

/**
 * Translate only the selected group's live dots and targets by the object's
 * positional delta; preserve its dot identities and every other group.
 * Return updated scene data without mutating the old scene definition.
 */
export function updatePreviewDrag(
  preview: SolarSystemPreview,
  session: ObjectDragSession,
  point: CanvasPoint,
  width: number,
  height: number
): SolarSystemPreview {
  void preview;
  void session;
  void point;
  void width;
  void height;
  throw new Error("T13 canvas pointer integration pending");
}
