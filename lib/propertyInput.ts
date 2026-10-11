import type { PreviewObjectPropertyChanges } from "@/lib/objectProperties";

export type EditablePropertyField =
  | "x"
  | "y"
  | "scale"
  | "rotationDegrees";

/**
 * Parse a complete numeric field into a validated scene-property patch.
 *
 * A numeric input can temporarily contain incomplete text, such as "-".
 * Such input is not an edit. Avoid JavaScript's Number("") === 0 behavior
 * so blank fields never unexpectedly reposition or rotate objects.
 */
export function parsePropertyInput(
  field: EditablePropertyField,
  raw: string
): PreviewObjectPropertyChanges | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (
    !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(trimmed)
  ) {
    return null;
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) return null;

  switch (field) {
    case "x":
      if (value < 0 || value > 1) return null;
      return { x: value };
    case "y":
      if (value < 0 || value > 1) return null;
      return { y: value };
    case "scale":
      if (value <= 0) return null;
      return { scale: value };
    case "rotationDegrees":
      return { rotationDegrees: value };
    default:
      return null;
  }
}
