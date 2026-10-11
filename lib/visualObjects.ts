import { createShapeTargets, type ShapeType } from "@/lib/dotEngine";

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

const supportedShapes: readonly ShapeType[] = [
  "dot",
  "circle",
  "square",
  "line",
  "triangle",
];

/**
 * Effective pixel radius of a true one-particle Dot, shared by the
 * renderer, pointer hit-testing and selection highlight.
 */
export function getDotPrimitiveRadius(
  scale: number,
  width: number,
  height: number,
  baseRadius = 3
): number {
  if (
    !Number.isFinite(scale) || scale <= 0 ||
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0 ||
    !Number.isFinite(baseRadius) || baseRadius <= 0
  ) {
    throw new RangeError("Dot scale, viewport and radius must be positive and finite");
  }

  // Use the existing 800×600 design coordinate system so that the
  // single-particle glyph scales like the other scene primitives.
  // Four times the standard 3px particle makes a Dot visible without
  // turning it into a circle of independently moving particles.
  const radius =
    baseRadius * 4 * scale * Math.min(width / 800, height / 600);
  if (!Number.isFinite(radius) || radius <= 0) {
    throw new RangeError("Computed Dot radius must be finite and positive");
  }
  return radius;
}

/** Construct and validate an independently identifiable visual object. */
export function createVisualObject(input: VisualObjectInput): VisualObject {
  if (typeof input.id !== "string" || input.id.trim().length === 0) {
    throw new RangeError("Visual object ID must be a non-empty string");
  }

  if (!supportedShapes.includes(input.shape)) {
    throw new RangeError("Unsupported visual object shape");
  }

  if (
    input.label !== undefined &&
    (typeof input.label !== "string" || input.label.trim().length === 0)
  ) {
    throw new RangeError("Visual object label must be a non-empty string");
  }

  const position = input.position ?? { x: 0.5, y: 0.5 };
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) {
    throw new RangeError("Visual object position must be finite");
  }

  const scale = input.scale ?? 1;
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError("Visual object scale must be finite and positive");
  }

  const rotation = input.rotation ?? 0;
  if (!Number.isFinite(rotation)) {
    throw new RangeError("Visual object rotation must be finite");
  }

  return {
    id: input.id,
    shape: input.shape,
    ...(input.label !== undefined ? { label: input.label } : {}),
    position: { x: position.x, y: position.y },
    scale,
    rotation,
  };
}

/** Return an updated object while preserving its stable ID and shape. */
export function updateVisualObject(
  object: VisualObject,
  changes: VisualObjectChanges
): VisualObject {
  return createVisualObject({
    id: object.id,
    shape: object.shape,
    label: Object.prototype.hasOwnProperty.call(changes, "label")
      ? changes.label
      : object.label,
    position: changes.position ?? object.position,
    scale: changes.scale ?? object.scale,
    rotation: changes.rotation ?? object.rotation,
  });
}

/**
 * Generate dot targets for this object's position, size and rotation.
 * Start from the existing responsive shape geometry, then apply the object's
 * transform around its normalized canvas-space center.
 */
export function createVisualObjectTargets(
  object: VisualObject,
  count: number,
  width: number,
  height: number
): { x: number; y: number }[] {
  const points = createShapeTargets(object.shape, count, width, height);
  const centerX = object.position.x * width;
  const centerY = object.position.y * height;
  const referenceX = width / 2;
  const referenceY = height / 2;
  const cos = Math.cos(object.rotation);
  const sin = Math.sin(object.rotation);

  return points.map((point) => {
    const localX = point.x - referenceX;
    const localY = point.y - referenceY;

    return {
      x: centerX + object.scale * (localX * cos - localY * sin),
      y: centerY + object.scale * (localX * sin + localY * cos),
    };
  });
}
