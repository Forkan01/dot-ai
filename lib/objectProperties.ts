import type { SolarSystemPreview } from "@/lib/solarSystemPreview";

/**
 * The editable fields exposed by T14's Properties panel.
 * X and Y are normalized object centers (0–1). Rotation is displayed in
 * degrees, while the scene engine stores it in radians.
 */
export interface PreviewObjectProperties {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotationDegrees: number;
}

export type PreviewObjectPropertyChanges = Partial<
  Pick<PreviewObjectProperties, "x" | "y" | "scale" | "rotationDegrees">
>;

/** Read live object properties directly from the scene, never from UI defaults. */
export function getPreviewObjectProperties(
  preview: SolarSystemPreview,
  objectId: string
): PreviewObjectProperties {
  void preview;
  void objectId;
  throw new Error("T14 object properties implementation pending");
}

/**
 * Apply validated property edits to one selected visual object.
 *
 * Return a new immutable scene description and preserve every particle's
 * ID, owning group, and current x/y position. Only the selected group's
 * target coordinates should change. The animation loop will interpolate
 * those dots to their new targets.
 *
 * Reject invalid edits before mutating a target or changing a scene object.
 */
export function setPreviewObjectProperties(
  preview: SolarSystemPreview,
  objectId: string,
  changes: PreviewObjectPropertyChanges,
  width: number,
  height: number
): SolarSystemPreview {
  void preview;
  void objectId;
  void changes;
  void width;
  void height;
  throw new Error("T14 object properties implementation pending");
}
