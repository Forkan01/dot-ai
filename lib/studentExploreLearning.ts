import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { ShapeType } from "@/lib/dotEngine";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";

/** A learner-facing view over real, stable DOT scene object IDs. */
export interface StudentExploreLessonObject {
  readonly id: string;
  readonly label: string;
  readonly shape: ShapeType;
  readonly selected: boolean;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}

export interface StudentExploreLessonState {
  readonly objects: readonly StudentExploreLessonObject[];
  readonly selected: StudentExploreLessonObject | null;
  readonly properties: PreviewObjectProperties | null;
  readonly heading: string;
}

interface LessonCopy {
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}

/** Authored text is restricted to the specific built-in T12 demonstration. */
const builtInCopy: Readonly<Record<"sun" | "earth", LessonCopy>> = {
  sun: {
    role: "Star • reference point",
    explanation:
      "The Sun is a star. In this simplified DOT scene it provides the reference point for comparing Earth's position and movement.",
    question: "How does Earth's position change relative to the Sun?",
  },
  earth: {
    role: "Planet • moving object",
    explanation:
      "Earth is a planet. Select or move Earth to see how its dot-based shape changes position in this authored illustration.",
    question: "What happens to Earth's position when you choose Move Earth?",
  },
};

function assertLiveProperties(
  properties: PreviewObjectProperties,
  selectedId: string
): PreviewObjectProperties {
  if (!properties || typeof properties !== "object" || Array.isArray(properties) ||
      properties.id !== selectedId ||
      typeof properties.label !== "string" || !properties.label.trim() ||
      typeof properties.x !== "number" || !Number.isFinite(properties.x) ||
      properties.x < 0 || properties.x > 1 ||
      typeof properties.y !== "number" || !Number.isFinite(properties.y) ||
      properties.y < 0 || properties.y > 1 ||
      typeof properties.scale !== "number" ||
      !Number.isFinite(properties.scale) || properties.scale <= 0 ||
      typeof properties.rotationDegrees !== "number" ||
      !Number.isFinite(properties.rotationDegrees)) {
    throw new RangeError("Invalid or mismatched live object properties");
  }
  return {
    id: properties.id,
    label: properties.label,
    x: properties.x,
    y: properties.y,
    scale: properties.scale,
    rotationDegrees: properties.rotationDegrees,
  };
}

function objectTeachingCopy(object: VisualObject): LessonCopy {
  const known = object.id === "sun" || object.id === "earth"
    ? builtInCopy[object.id] : null;
  if (known && object.shape === "circle") return known;

  const label = object.label ?? object.id;
  return {
    role: `DOT ${object.shape} object`,
    explanation:
      `${label} is a ${object.shape} shape in this DOT scene. Its position and scale are editable visual properties, not physical measurements.`,
    question: `What changes when you move or select ${label}?`,
  };
}

/**
 * Validate and project current scene truth into a read-only teaching model.
 *
 * Never infer numeric values from authored defaults: properties appear only
 * after the existing live canvas publishes its selected-object snapshot.
 * No mutations, provider requests, browser globals or persistence.
 */
export function createStudentExploreLessonState(
  objects: readonly VisualObject[],
  selectedId: string | null,
  selectedProperties: PreviewObjectProperties | null
): StudentExploreLessonState {
  if (!Array.isArray(objects)) {
    throw new RangeError("Explore scene objects must be an array");
  }
  if (selectedId !== null &&
      (typeof selectedId !== "string" || selectedId.trim().length === 0)) {
    throw new RangeError("Selected scene object ID must be a non-empty string or null");
  }

  const seen = new Set<string>();
  const validated = objects.map((object) => {
    if (!object || typeof object !== "object" || Array.isArray(object)) {
      throw new RangeError("Invalid Explore scene object");
    }
    // Reuse the DOT object's canonical schema validation.
    const copied = createVisualObject(object);
    if (seen.has(copied.id)) {
      throw new RangeError("Duplicate Explore scene object ID");
    }
    seen.add(copied.id);
    return copied;
  });

  const currentId = selectedId !== null && seen.has(selectedId)
    ? selectedId : null;
  if (selectedProperties !== null && currentId === null) {
    throw new RangeError("Cannot show live properties without a selected object");
  }
  const properties = selectedProperties === null ? null
    : assertLiveProperties(selectedProperties, currentId!);

  const studentObjects: StudentExploreLessonObject[] = validated.map((object) => ({
    id: object.id,
    label: object.label ?? object.id,
    shape: object.shape,
    selected: object.id === currentId,
    ...objectTeachingCopy(object),
  }));
  const selected = studentObjects.find((object) => object.selected) ?? null;
  return {
    objects: studentObjects,
    selected,
    properties,
    heading: selected?.label ?? "Explore the scene",
  };
}
