import type { Dot } from "@/lib/dotEngine";
import type {
  VisualObject,
  VisualObjectChanges,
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
  void input;
  throw new Error("T11 multi-object scene implementation pending");
}

/** Immutably modify one object's properties while keeping its ID stable. */
export function updateMultiObjectSceneObject(
  scene: MultiObjectScene,
  objectId: string,
  changes: VisualObjectChanges
): MultiObjectScene {
  void scene;
  void objectId;
  void changes;
  throw new Error("T11 multi-object scene implementation pending");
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
  void scene;
  void groups;
  void width;
  void height;
  throw new Error("T11 multi-object scene implementation pending");
}
