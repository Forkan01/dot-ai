import type { Dot } from "@/lib/dotEngine";
import { matchDotsToTargets, type ParticleTarget } from "@/lib/particleMatching";
import {
  createVisualObject,
  createVisualObjectTargets,
  updateVisualObject,
  type VisualObject,
  type VisualObjectChanges,
} from "@/lib/visualObjects";

/**
 * A scene contains multiple distinct semantic objects in display order.
 * It is separate from the legacy ShapeType[] playback format.
 */
export interface MultiObjectScene {
  readonly id: string;
  readonly name: string;
  readonly objects: readonly VisualObject[];
}

export interface MultiObjectSceneInput {
  readonly id: string;
  readonly name: string;
  readonly objects: readonly VisualObject[];
}

/**
 * Each visual object owns a stable group of dots. The caller decides how
 * many dots to allocate per object; T11 never moves dots between groups.
 */
export interface SceneDotGroup {
  readonly objectId: string;
  readonly dots: Dot[];
}

/** Construct a validated scene with independent, uniquely named objects. */
export function createMultiObjectScene(
  input: MultiObjectSceneInput
): MultiObjectScene {
  if (typeof input.id !== "string" || input.id.trim().length === 0) {
    throw new RangeError("Scene ID must be a non-empty string");
  }

  if (typeof input.name !== "string" || input.name.trim().length === 0) {
    throw new RangeError("Scene name must be a non-empty string");
  }

  if (!Array.isArray(input.objects)) {
    throw new RangeError("Scene objects must be an array");
  }

  const seenIds = new Set<string>();
  const objects = input.objects.map((object) => {
    if (object === null || typeof object !== "object") {
      throw new RangeError("Every scene object must be a visual object");
    }

    // T10 validates each object and creates independent nested positions.
    const copied = createVisualObject(object);
    if (seenIds.has(copied.id)) {
      throw new RangeError("Object IDs must be unique within a scene");
    }

    seenIds.add(copied.id);
    return copied;
  });

  return { id: input.id, name: input.name, objects };
}

/** Immutably modify one object's properties while keeping its ID stable. */
export function updateMultiObjectSceneObject(
  scene: MultiObjectScene,
  objectId: string,
  changes: VisualObjectChanges
): MultiObjectScene {
  if (!scene.objects.some((object) => object.id === objectId)) {
    throw new RangeError("No scene object has the requested ID");
  }

  // Construct a replacement first so invalid changes never modify the scene.
  const objects = scene.objects.map((object) =>
    object.id === objectId
      ? updateVisualObject(object, changes)
      : object
  );

  return createMultiObjectScene({
    id: scene.id,
    name: scene.name,
    objects,
  });
}

/**
 * Assign targets to all object-owned dot groups using T10 object geometry and
 * T09 per-group optimal matching. Only targetX/targetY may be modified.
 *
 * Invalid input must fail without partially changing any group.
 */
export function applyMultiObjectScene(
  scene: MultiObjectScene,
  groups: readonly SceneDotGroup[],
  width: number,
  height: number
): void {
  // Validate viewport even if the scene or all dot groups are empty.
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }

  const validated = createMultiObjectScene(scene);
  if (!Array.isArray(groups) || groups.length !== validated.objects.length) {
    throw new RangeError("Exactly one dot group is required for each object");
  }

  const objectsById = new Map(
    validated.objects.map((object) => [object.id, object] as const)
  );

  const seenGroups = new Set<string>();
  const seenDots = new Set<Dot>();
  const seenDotIds = new Set<number>();

  for (const group of groups) {
    if (
      group === null || typeof group !== "object" ||
      !objectsById.has(group.objectId) || seenGroups.has(group.objectId) ||
      !Array.isArray(group.dots)
    ) {
      throw new RangeError("Dot groups must uniquely match scene object IDs");
    }

    seenGroups.add(group.objectId);

    for (const dot of group.dots) {
      if (
        dot === null || typeof dot !== "object" ||
        !Number.isSafeInteger(dot.id) ||
        seenDots.has(dot) || seenDotIds.has(dot.id)
      ) {
        throw new RangeError("Every dot must have a unique reference and ID");
      }

      seenDots.add(dot);
      seenDotIds.add(dot.id);
    }
  }

  // Stage all assignments before modifying even one group, so errors in a
  // later group (bad coordinates, geometry, or distance) cannot leak changes.
  const assignments: Array<{
    dots: Dot[];
    targets: ParticleTarget[];
  }> = groups.map((group) => {
    const object = objectsById.get(group.objectId)!;
    const targets = createVisualObjectTargets(
      object,
      group.dots.length,
      width,
      height
    );
    return {
      dots: group.dots,
      targets: matchDotsToTargets(group.dots, targets),
    };
  });

  for (const { dots, targets } of assignments) {
    for (let i = 0; i < dots.length; i++) {
      dots[i].targetX = targets[i].x;
      dots[i].targetY = targets[i].y;
    }
  }
}
