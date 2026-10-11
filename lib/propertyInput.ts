import type { PreviewObjectPropertyChanges } from "@/lib/objectProperties";

export type EditablePropertyField =
  | "x"
  | "y"
  | "scale"
  | "rotationDegrees";

/**
 * Parse one Properties panel input into a validated patch for the scene.
 * Invalid, incomplete, or non-finite values must return null so they never
 * reach the animation engine.
 */
export function parsePropertyInput(
  field: EditablePropertyField,
  raw: string
): PreviewObjectPropertyChanges | null {
  void field;
  void raw;
  throw new Error("T14 properties input parsing pending");
}
