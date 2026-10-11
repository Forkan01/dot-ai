import { DOT_RADIUS } from "@/config/dot";
import type { Dot, ShapeType } from "@/lib/dotEngine";
import {
  createMultiObjectScene,
  type MultiObjectScene,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";
import {
  createVisualObject,
  createVisualObjectTargets,
  type ObjectPosition,
  type VisualObject,
} from "@/lib/visualObjects";

/**
 * Editable scenes share their scene + groups contract with SolarSystemPreview.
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

const DEFAULT_DOT_COUNT = 48;
const MAX_DOT_COUNT = 256;

function assertViewport(width: number, height: number): void {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

/**
 * Check that each object has exactly one independent dot group.
 * No validation step mutates the passed scene, groups, or their particles.
 */
function validateSceneOwnership(preview: SolarSystemPreview): void {
  const scene = createMultiObjectScene(preview.scene);
  const groups = preview.groups;

  if (!Array.isArray(groups) || groups.length !== scene.objects.length) {
    throw new RangeError("Exactly one group is required per scene object");
  }

  const objectIds = new Set(scene.objects.map((object) => object.id));
  const groupIds = new Set<string>();
  const dotIds = new Set<number>();
  const dotReferences = new Set<Dot>();

  for (const group of groups) {
    if (
      !group || typeof group !== "object" ||
      typeof group.objectId !== "string" ||
      !objectIds.has(group.objectId) ||
      groupIds.has(group.objectId) ||
      !Array.isArray(group.dots)
    ) {
      throw new RangeError("Invalid, duplicate, or unowned particle group");
    }
    groupIds.add(group.objectId);

    for (const dot of group.dots) {
      if (
        !dot || typeof dot !== "object" ||
        !Number.isSafeInteger(dot.id) || dot.id < 0 ||
        dotIds.has(dot.id) || dotReferences.has(dot) ||
        !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
        !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
        !Number.isFinite(dot.radius) || dot.radius < 0 ||
        !Number.isFinite(dot.opacity) ||
        dot.opacity < 0 || dot.opacity > 1
      ) {
        throw new RangeError("Invalid, shared, or duplicated scene particle");
      }

      dotIds.add(dot.id);
      dotReferences.add(dot);
    }
  }
}

/** Validate counters before any operation uses them to allocate new identities. */
function validateEditor(editor: EditableScene): void {
  validateSceneOwnership(editor);

  if (
    !Number.isSafeInteger(editor.nextObjectSerial) ||
    editor.nextObjectSerial < 1 ||
    !Number.isSafeInteger(editor.nextDotId) ||
    editor.nextDotId < 0
  ) {
    throw new RangeError("Invalid scene identity counters");
  }

  for (const group of editor.groups) {
    for (const dot of group.dots) {
      if (dot.id >= editor.nextDotId) {
        throw new RangeError("Next particle ID must exceed all existing IDs");
      }
    }
  }
}

/** Retain the ID counter even if an imported scene has generated object IDs. */
function nextSerialAfter(objects: readonly VisualObject[]): number {
  let next = 1;
  for (const object of objects) {
    const match = /-(\d+)$/.exec(object.id);
    if (!match) continue;
    const previous = Number(match[1]);
    if (!Number.isSafeInteger(previous) || previous >= Number.MAX_SAFE_INTEGER) {
      throw new RangeError("Existing object serial is too large");
    }
    next = Math.max(next, previous + 1);
  }
  return next;
}

function makeSceneWithObjects(
  scene: MultiObjectScene,
  objects: readonly VisualObject[]
): MultiObjectScene {
  return createMultiObjectScene({
    id: scene.id,
    name: scene.name,
    objects,
  });
}

/** An empty editor scene containing no objects or particle groups. */
export function createEmptyEditableScene(): EditableScene {
  return {
    scene: createMultiObjectScene({
      id: "dot-editable-scene",
      name: "DOT Scene",
      objects: [],
    }),
    groups: [],
    nextObjectSerial: 1,
    nextDotId: 0,
  };
}

/** Adapt the existing Sun/Earth preview without breaking its objects/dots. */
export function createEditableSceneFromPreview(
  preview: SolarSystemPreview
): EditableScene {
  validateSceneOwnership(preview);

  const nextDotId = preview.groups.reduce(
    (greatest, group) => group.dots.reduce(
      (max, dot) => Math.max(max, dot.id + 1),
      greatest
    ),
    0
  );

  if (!Number.isSafeInteger(nextDotId)) {
    throw new RangeError("Imported scene contains an exhausted dot ID");
  }

  return {
    scene: preview.scene,
    groups: preview.groups,
    nextObjectSerial: nextSerialAfter(preview.scene.objects),
    nextDotId,
  };
}

/** Create a semantic object and one independent, stable particle group. */
export function addEditableObject(
  editor: EditableScene,
  input: NewSceneObject,
  width: number,
  height: number
): EditableScene {
  assertViewport(width, height);
  validateEditor(editor);

  if (!input || typeof input !== "object") {
    throw new RangeError("A new scene object must be specified");
  }

  const dotCount = input.dotCount ??
    (input.shape === "dot" ? 1 : DEFAULT_DOT_COUNT);
  if (
    !Number.isSafeInteger(dotCount) ||
    dotCount < 1 || dotCount > MAX_DOT_COUNT ||
    (input.shape === "dot" && dotCount !== 1)
  ) {
    throw new RangeError(
      "New objects require 1–256 particles; Dot requires exactly one"
    );
  }
  if (
    editor.nextObjectSerial >= Number.MAX_SAFE_INTEGER ||
    editor.nextDotId > Number.MAX_SAFE_INTEGER - dotCount
  ) {
    throw new RangeError("Scene identity counter has been exhausted");
  }

  const position = input.position ?? { x: 0.5, y: 0.5 };
  if (
    !position || !Number.isFinite(position.x) ||
    !Number.isFinite(position.y) ||
    position.x < 0 || position.x > 1 ||
    position.y < 0 || position.y > 1
  ) {
    throw new RangeError("New object center must be between 0 and 1");
  }

  const labelPrefix: Record<ShapeType, string> = {
    dot: "Dot",
    circle: "Circle",
    square: "Square",
    line: "Line",
    triangle: "Triangle",
  };

  // Ensure unsupported runtime strings fail with the same RangeError
  // contract as createVisualObject rather than producing a malformed ID.
  if (!Object.prototype.hasOwnProperty.call(labelPrefix, input.shape)) {
    throw new RangeError("Unsupported shape for a new scene object");
  }

  const serial = editor.nextObjectSerial;
  const object = createVisualObject({
    id: `${input.shape}-${serial}`,
    shape: input.shape,
    label: input.label ?? `${labelPrefix[input.shape]} ${serial}`,
    position,
    scale: input.scale ?? 0.35,
    rotation: input.rotation ?? 0,
  });

  // Stage geometry and the complete replacement scene before any return.
  const targets = createVisualObjectTargets(object, dotCount, width, height);
  const dots: Dot[] = targets.map((target, index) => ({
    id: editor.nextDotId + index,
    x: target.x,
    y: target.y,
    targetX: target.x,
    targetY: target.y,
    radius: DOT_RADIUS,
    opacity: 1,
  }));
  const group: SceneDotGroup = { objectId: object.id, dots };
  const scene = makeSceneWithObjects(editor.scene, [
    ...editor.scene.objects,
    object,
  ]);

  return {
    scene,
    groups: [...editor.groups, group],
    nextObjectSerial: serial + 1,
    nextDotId: editor.nextDotId + dotCount,
  };
}

/** Remove only the requested object and its associated particle group. */
export function removeEditableObject(
  editor: EditableScene,
  objectId: string
): EditableScene {
  validateEditor(editor);
  if (!editor.scene.objects.some((object) => object.id === objectId)) {
    throw new RangeError("Cannot remove a scene object that does not exist");
  }

  const scene = makeSceneWithObjects(
    editor.scene,
    editor.scene.objects.filter((object) => object.id !== objectId)
  );
  const groups = editor.groups.filter((group) => group.objectId !== objectId);

  return {
    scene,
    groups,
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
  };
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
  validateEditor(editor);

  const originalIndex = editor.scene.objects.findIndex(
    (object) => object.id === objectId
  );
  if (originalIndex < 0) {
    throw new RangeError("Cannot reorder a scene object that does not exist");
  }
  if (
    !Number.isSafeInteger(targetIndex) ||
    targetIndex < 0 || targetIndex >= editor.scene.objects.length
  ) {
    throw new RangeError("Target display index is outside the scene");
  }
  if (originalIndex === targetIndex) return editor;

  const objects = [...editor.scene.objects];
  const [moving] = objects.splice(originalIndex, 1);
  objects.splice(targetIndex, 0, moving);

  // Keep group order synchronized with scene order without recreating any
  // dot, dot array, or scene-group object.
  const groupsById = new Map(editor.groups.map((group) => [
    group.objectId, group,
  ] as const));
  const groups = objects.map((object) => groupsById.get(object.id)!);

  return {
    scene: makeSceneWithObjects(editor.scene, objects),
    groups,
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
  };
}
