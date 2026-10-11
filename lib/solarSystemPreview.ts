import type { ObjectPosition } from "@/lib/visualObjects";
import type { MultiObjectScene, SceneDotGroup } from "@/lib/multiObjectScenes";

/**
 * T12's small demonstrator scene: distinct Sun and Earth particle groups.
 * The editor and legacy Shape Morph Demo remain independent.
 */
export interface SolarSystemPreview {
  readonly scene: MultiObjectScene;
  readonly groups: readonly SceneDotGroup[];
}

/**
 * Create a visible Sun/Earth composition with 100 dots and stable, unique IDs.
 * Each dot begins at its object's target instead of appearing as random noise.
 */
export function createSolarSystemPreview(
  width: number,
  height: number
): SolarSystemPreview {
  void width;
  void height;
  throw new Error("T12 preview integration implementation pending");
}

/**
 * Retarget Earth's group and return an updated scene.
 * Sun must never be retargeted to Earth's geometry, and the currently visible
 * dot positions must not jump during a transition.
 */
export function movePreviewEarth(
  preview: SolarSystemPreview,
  position: ObjectPosition,
  width: number,
  height: number
): SolarSystemPreview {
  void preview;
  void position;
  void width;
  void height;
  throw new Error("T12 preview integration implementation pending");
}

/** Recalculate both groups' targets for a resized canvas without teleporting. */
export function resizeSolarSystemPreview(
  preview: SolarSystemPreview,
  width: number,
  height: number
): void {
  void preview;
  void width;
  void height;
  throw new Error("T12 preview integration implementation pending");
}
