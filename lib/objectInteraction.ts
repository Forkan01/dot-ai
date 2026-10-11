import {
  createMultiObjectScene,
  updateMultiObjectSceneObject,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import {
  getDotPrimitiveRadius,
  type ObjectPosition,
  type VisualObject,
} from "@/lib/visualObjects";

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

function validatePointer(point: CanvasPoint): void {
  if (
    point === null || typeof point !== "object" ||
    !Number.isFinite(point.x) || !Number.isFinite(point.y)
  ) {
    throw new RangeError("Pointer coordinates must be finite");
  }
}

function validateViewport(width: number, height: number): void {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

function normalizePointer(
  point: CanvasPoint,
  width: number,
  height: number
): ObjectPosition {
  validateViewport(width, height);
  validatePointer(point);
  return { x: point.x / width, y: point.y / height };
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Squared distance from point to a finite segment. */
function distanceToSegmentSquared(
  point: Point,
  a: Point,
  b: Point
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const fraction = lengthSquared === 0
    ? 0
    : clampUnit(
        ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared
      );

  const nearestX = a.x + fraction * dx;
  const nearestY = a.y + fraction * dy;
  return (point.x - nearestX) ** 2 + (point.y - nearestY) ** 2;
}

/**
 * An object's primitive geometry is defined on the original 800x600 canvas
 * and scaled uniformly by T08/T10; inverse rotation keeps hit tests aligned
 * with rendered dots, circles, squares, lines, and triangles.
 */
function hitsObject(
  object: VisualObject,
  pointer: CanvasPoint,
  width: number,
  height: number,
  tolerance: number
): boolean {
  const dx = pointer.x - object.position.x * width;
  const dy = pointer.y - object.position.y * height;
  const cos = Math.cos(object.rotation);
  const sin = Math.sin(object.rotation);
  const point = {
    x: dx * cos + dy * sin,
    y: -dx * sin + dy * cos,
  };

  const scale = Math.min(width / 800, height / 600) * object.scale;
  const toleranceSquared = tolerance * tolerance;

  switch (object.shape) {
    case "dot":
      // A Dot's only geometry is its centered circular glyph. Respect its
      // rendered radius plus the existing accessible pointer tolerance.
      return Math.hypot(dx, dy) <=
        getDotPrimitiveRadius(object.scale, width, height) + tolerance;

    case "circle": {
      const radius = 150 * scale;
      return Math.hypot(point.x, point.y) <= radius + tolerance;
    }

    case "square": {
      const half = 150 * scale;
      return Math.abs(point.x) <= half + tolerance &&
        Math.abs(point.y) <= half + tolerance;
    }

    case "line": {
      const half = 240 * scale;
      return distanceToSegmentSquared(
        point,
        { x: -half, y: 0 },
        { x: half, y: 0 }
      ) <= toleranceSquared;
    }

    case "triangle": {
      const heightPx = 300 * scale * Math.sqrt(3) / 2;
      const vertices = [
        { x: 0, y: -(2 / 3) * heightPx },
        { x: -150 * scale, y: heightPx / 3 },
        { x: 150 * scale, y: heightPx / 3 },
      ];

      // A convex triangle is hit when a point lies on the same side
      // of all its edges, or within tolerance of a triangle edge.
      const signed = vertices.map((start, i) => {
        const end = vertices[(i + 1) % vertices.length];
        return (
          (end.x - start.x) * (point.y - start.y) -
          (end.y - start.y) * (point.x - start.x)
        );
      });

      if (
        signed.every((value) => value >= 0) ||
        signed.every((value) => value <= 0)
      ) {
        return true;
      }

      return tolerance > 0 && vertices.some((start, i) =>
        distanceToSegmentSquared(
          point,
          start,
          vertices[(i + 1) % vertices.length]
        ) <= toleranceSquared
      );
    }
  }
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
  validateViewport(width, height);
  validatePointer(point);
  if (!Number.isFinite(tolerancePx) || tolerancePx < 0) {
    throw new RangeError("Hit-test tolerance must be finite and non-negative");
  }

  const validated = createMultiObjectScene(scene);
  for (let i = validated.objects.length - 1; i >= 0; i--) {
    const object = validated.objects[i];
    if (hitsObject(object, point, width, height, tolerancePx)) {
      return object.id;
    }
  }

  return null;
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
  const startPointer = normalizePointer(point, width, height);
  const validated = createMultiObjectScene(scene);
  const object = validated.objects.find((entry) => entry.id === objectId);

  if (!object) {
    throw new RangeError("Cannot drag an object that is not in the scene");
  }

  return {
    objectId: object.id,
    startPointer,
    startPosition: { ...object.position },
  };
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
  const pointer = normalizePointer(point, width, height);

  if (
    session === null || typeof session !== "object" ||
    typeof session.objectId !== "string" ||
    session.startPointer === null ||
    session.startPosition === null ||
    !session.startPointer || !session.startPosition ||
    !Number.isFinite(session.startPointer.x) ||
    !Number.isFinite(session.startPointer.y) ||
    !Number.isFinite(session.startPosition.x) ||
    !Number.isFinite(session.startPosition.y)
  ) {
    throw new RangeError("Invalid drag session");
  }

  // Subtract the normalized pointers before adding the object position.
  // With no pointer motion, this produces an exact zero displacement rather
  // than introducing floating-point drift (e.g. 0.5 -> 0.4999999999999999).
  const position: ObjectPosition = {
    x: clampUnit(session.startPosition.x +
      (pointer.x - session.startPointer.x)),
    y: clampUnit(session.startPosition.y +
      (pointer.y - session.startPointer.y)),
  };

  return updateMultiObjectSceneObject(
    scene,
    session.objectId,
    { position }
  );
}
