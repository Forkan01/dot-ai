import type { ShapeType } from "@/lib/dotEngine";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * Editable scenes have the same scene+groups contract as SolarSystemPreview.
 * Monotonic counters prevent reusing IDs when objects are deleted.
 */
export interface EditableScene extends SolarSystemPreview {
  readonly nextObjectSerial: number;
  readonly nextDotId: number;
}

export interface NewSceneObject {
  readonly shape: ShapeType;
  readonly label?: string;
  readonly position?: ObjectPosition;
  readonly scale?: number;
  readonly rotation?: number;
  /** Number of particles to assign to the new object (1..256). */
  readonly dotCount?: number;
}

/** An empty editor scene containing no objects or particle groups. */
export function createEmptyEditableScene(): EditableScene {
  throw new Error("T15 empty scene implementation pending");
}

/** Adapt the existing Sun/Earth preview without breaking its objects/dots. */
export function createEditableSceneFromPreview(
  preview: SolarSystemPreview
): EditableScene {
  void preview;
  throw new Error("T15 scene adapter implementation pending");
}

/** Create a semantic object and one independent, stable particle group. */
export function addEditableObject(
  editor: EditableScene,
  input: NewSceneObject,
  width: number,
  height: number
): EditableScene {
  void editor;
  void input;
  void width;
  void height;
  throw new Error("T15 object creation implementation pending");
}

/** Remove only the requested object and its associated particle group. */
export function removeEditableObject(
  editor: EditableScene,
  objectId: string
): EditableScene {
  void editor;
  void objectId;
  throw new Error("T15 object removal implementation pending");
}

/**
 * Move an object to a given zero-based display index.
 * Display order controls which overlapping object is picked first.
 */
export function moveEditableObjectToIndex(
  editor: EditableScene,
  objectId: string,
  targetIndex: number
): EditableScene {
  void editor;
  void objectId;
  void targetIndex;
  throw new Error("T15 object ordering implementation pending");
}
