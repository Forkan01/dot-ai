import type { ShapeType } from "@/lib/dotEngine";

/**
 * Normalized canvas position. (0, 0) is top-left and (1, 1) is bottom-right.
 * Finite positions outside this range can support off-canvas motion later.
 */
export interface ObjectPosition {
  readonly x: number;
  readonly y: number;
}

/**
 * Identifiable, canvas-independent visual object.
 * Rotation is in radians, with positive angles rotating clockwise on canvas.
 */
export interface VisualObject {
  readonly id: string;
  readonly shape: ShapeType;
  readonly label?: string;
  readonly position: ObjectPosition;
  readonly scale: number;
  readonly rotation: number;
}

export interface VisualObjectInput {
  readonly id: string;
  readonly shape: ShapeType;
  readonly label?: string;
  readonly position?: ObjectPosition;
  readonly scale?: number;
  readonly rotation?: number;
}

export type VisualObjectChanges = Partial<
  Pick<VisualObject, "label" | "position" | "scale" | "rotation">
>;

/** Construct and validate an independently identifiable visual object. */
export function createVisualObject(input: VisualObjectInput): VisualObject {
  void input;
  throw new Error("T10 visual object implementation pending");
}

/** Return an updated object while preserving its stable ID and shape. */
export function updateVisualObject(
  object: VisualObject,
  changes: VisualObjectChanges
): VisualObject {
  void object;
  void changes;
  throw new Error("T10 visual object implementation pending");
}

/** Generate dot targets for this object's position, size and rotation. */
export function createVisualObjectTargets(
  object: VisualObject,
  count: number,
  width: number,
  height: number
): { x: number; y: number }[] {
  void object;
  void count;
  void width;
  void height;
  throw new Error("T10 visual object implementation pending");
}
