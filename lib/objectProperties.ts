import type { Dot } from "@/lib/dotEngine";
import {
  updateMultiObjectSceneObject,
} from "@/lib/multiObjectScenes";
import { matchDotsToTargets } from "@/lib/particleMatching";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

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

function assertValidViewport(width: number, height: number): void {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

function assertValidChanges(changes: PreviewObjectPropertyChanges): void {
  if (changes === null || typeof changes !== "object" || Array.isArray(changes)) {
    throw new RangeError("Object property changes must be an object");
  }

  const permitted = ["x", "y", "scale", "rotationDegrees"] as const;
  for (const key of Object.keys(changes)) {
    if (!permitted.some((allowed) => allowed === key)) {
      throw new RangeError("Unsupported object property: " + key);
    }
  }

  const { x, y, scale, rotationDegrees } = changes;
  for (const coordinate of [x, y]) {
    if (
      coordinate !== undefined &&
      (!Number.isFinite(coordinate) || coordinate < 0 || coordinate > 1)
    ) {
      throw new RangeError("Object position must be between 0 and 1");
    }
  }
  if (scale !== undefined && (!Number.isFinite(scale) || scale <= 0)) {
    throw new RangeError("Object scale must be finite and positive");
  }
  if (
    rotationDegrees !== undefined && !Number.isFinite(rotationDegrees)
  ) {
    throw new RangeError("Object rotation must be finite");
  }
}

/** Read live object properties directly from the scene, never from UI defaults. */
export function getPreviewObjectProperties(
  preview: SolarSystemPreview,
  objectId: string
): PreviewObjectProperties {
  const object = preview.scene.objects.find((item) => item.id === objectId);
  if (!object) {
    throw new RangeError("No selected object has the requested ID");
  }

  return {
    id: object.id,
    label: object.label ?? object.id,
    x: object.position.x,
    y: object.position.y,
    scale: object.scale,
    rotationDegrees: object.rotation * (180 / Math.PI),
  };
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
  assertValidViewport(width, height);
  assertValidChanges(changes);

  const current = preview.scene.objects.find((item) => item.id === objectId);
  if (!current) {
    throw new RangeError("No selected object has the requested ID");
  }

  // Do not allow ambiguous or missing particle ownership.
  if (
    !Array.isArray(preview.groups) ||
    preview.groups.length !== preview.scene.objects.length ||
    preview.groups.some((group) =>
      preview.scene.objects.filter((object) => object.id === group.objectId)
        .length !== 1 ||
      preview.groups.filter((candidate) => candidate.objectId === group.objectId)
        .length !== 1
    )
  ) {
    throw new RangeError("Exactly one particle group is required per object");
  }

  const group = preview.groups.find((item) => item.objectId === objectId);
  if (!group || !Array.isArray(group.dots)) {
    throw new RangeError("Selected object must own a valid particle group");
  }

  const nextX = changes.x ?? current.position.x;
  const nextY = changes.y ?? current.position.y;
  const nextScale = changes.scale ?? current.scale;
  const nextRotation = changes.rotationDegrees === undefined
    ? current.rotation
    : changes.rotationDegrees * (Math.PI / 180);

  if (!Number.isFinite(nextRotation)) {
    throw new RangeError("Object rotation in radians must be finite");
  }

  // An unchanged field must not rematch particles or restart a transition.
  if (
    nextX === current.position.x &&
    nextY === current.position.y &&
    nextScale === current.scale &&
    nextRotation === current.rotation
  ) {
    return preview;
  }

  // Construct and validate the next scene before touching any particles.
  const scene = updateMultiObjectSceneObject(preview.scene, objectId, {
    position: { x: nextX, y: nextY },
    scale: nextScale,
    rotation: nextRotation,
  });
  const updatedObject = scene.objects.find((object) => object.id === objectId);
  if (!updatedObject) {
    throw new RangeError("Updated object was not found");
  }

  const targets = createVisualObjectTargets(
    updatedObject,
    group.dots.length,
    width,
    height
  );

  // Optimal matching preserves each dot's identity and avoids excess motion.
  // All assignments are computed before writing a single destination.
  const assignments = matchDotsToTargets(group.dots, targets);
  group.dots.forEach((dot: Dot, index: number) => {
    dot.targetX = assignments[index].x;
    dot.targetY = assignments[index].y;
  });

  return { scene, groups: preview.groups };
}
