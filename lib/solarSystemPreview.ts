import { DOT_RADIUS } from "@/config/dot";
import type { Dot } from "@/lib/dotEngine";
import {
  applyMultiObjectScene,
  createMultiObjectScene,
  updateMultiObjectSceneObject,
  type MultiObjectScene,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import { matchDotsToTargets } from "@/lib/particleMatching";
import {
  createVisualObject,
  createVisualObjectTargets,
  type ObjectPosition,
  type VisualObject,
} from "@/lib/visualObjects";

/**
 * T12's small demonstrator scene: distinct Sun and Earth particle groups.
 * The editor and legacy Shape Morph Demo remain independent.
 */
export interface SolarSystemPreview {
  readonly scene: MultiObjectScene;
  readonly groups: readonly SceneDotGroup[];
}

const SUN_DOT_COUNT = 64;
const EARTH_DOT_COUNT = 36;

function assertValidViewport(width: number, height: number): void {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }
}

/**
 * Create one independently owned group starting exactly on its geometry.
 * The ID offset makes every particle unique across all preview objects.
 */
function createPreviewGroup(
  object: VisualObject,
  count: number,
  idOffset: number,
  width: number,
  height: number
): SceneDotGroup {
  const targets = createVisualObjectTargets(object, count, width, height);
  const dots: Dot[] = targets.map(({ x, y }, index) => ({
    id: idOffset + index,
    x,
    y,
    targetX: x,
    targetY: y,
    radius: DOT_RADIUS,
    opacity: 1,
  }));

  return { objectId: object.id, dots };
}

/**
 * Create a visible Sun/Earth composition with 100 dots and stable, unique IDs.
 * Each dot begins at its object's target instead of appearing as random noise.
 */
export function createSolarSystemPreview(
  width: number,
  height: number
): SolarSystemPreview {
  assertValidViewport(width, height);

  const scene = createMultiObjectScene({
    id: "solar-system-preview",
    name: "Sun and Earth",
    objects: [
      createVisualObject({
        id: "sun",
        label: "Sun",
        shape: "circle",
        position: { x: 0.28, y: 0.47 },
        scale: 0.55,
      }),
      createVisualObject({
        id: "earth",
        label: "Earth",
        shape: "circle",
        position: { x: 0.72, y: 0.53 },
        scale: 0.30,
      }),
    ],
  });

  return {
    scene,
    groups: [
      createPreviewGroup(scene.objects[0], SUN_DOT_COUNT, 0, width, height),
      createPreviewGroup(
        scene.objects[1],
        EARTH_DOT_COUNT,
        SUN_DOT_COUNT,
        width,
        height
      ),
    ],
  };
}

/**
 * Retarget only Earth and return a new scene. Both groups retain their dot
 * array identities; no dot's current x/y position is changed. Animated motion
 * remains the responsibility of beginDotTransition/updateDotTransition.
 */
export function movePreviewEarth(
  preview: SolarSystemPreview,
  position: ObjectPosition,
  width: number,
  height: number
): SolarSystemPreview {
  assertValidViewport(width, height);

  // Validate and construct the new scene before changing any dot targets.
  const scene = updateMultiObjectSceneObject(
    preview.scene,
    "earth",
    { position }
  );
  const earthObject = scene.objects.find((object) => object.id === "earth");
  const earthGroup = preview.groups.find((group) => group.objectId === "earth");

  if (!earthObject || !earthGroup) {
    throw new RangeError("The preview must contain Earth's object and dots");
  }

  const targets = createVisualObjectTargets(
    earthObject,
    earthGroup.dots.length,
    width,
    height
  );
  const assignments = matchDotsToTargets(earthGroup.dots, targets);

  // Assignment has succeeded; only Earth's destinations change.
  earthGroup.dots.forEach((dot, index) => {
    dot.targetX = assignments[index].x;
    dot.targetY = assignments[index].y;
  });

  return { scene, groups: preview.groups };
}

/** Recalculate both groups' targets for a resized canvas without teleporting. */
export function resizeSolarSystemPreview(
  preview: SolarSystemPreview,
  width: number,
  height: number
): void {
  // T11 stages every group assignment before committing any target changes.
  applyMultiObjectScene(preview.scene, preview.groups, width, height);
}
