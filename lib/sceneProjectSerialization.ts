import type { EditableScene } from "@/lib/sceneEditor";
import type { SceneTimeline } from "@/lib/sceneTimeline";
import type { SceneStorage } from "@/lib/sceneLocalStorage";

/**
 * T17 project snapshot combines a complete T16 scene document with an
 * immutable timeline. Both must validate before touching live state.
 */
export interface SceneProject {
  readonly editor: EditableScene;
  readonly timeline: SceneTimeline;
  readonly legacy: boolean;
}

export const DOT_PROJECT_FORMAT = "dot-project";
export const DOT_PROJECT_VERSION = 1;
export const DEFAULT_PROJECT_TIMELINE_MS = 4000;

/** Export the scene and its animation tracks in a portable project document. */
export function serializeSceneProject(
  editor: EditableScene,
  timeline: SceneTimeline,
  width: number,
  height: number
): string {
  void editor;
  void timeline;
  void width;
  void height;
  throw new Error("T17 project export pending");
}

/**
 * Read T17 projects or legacy T16 'dot-scene' v1 documents.
 * Legacy documents restore an empty timeline rather than fabricated keys.
 */
export function deserializeSceneProject(
  json: string,
  width: number,
  height: number
): SceneProject {
  void json;
  void width;
  void height;
  throw new Error("T17 project import pending");
}

/** Explicit local save; invalid project input must never overwrite a good save. */
export function saveSceneProjectToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  void storage;
  void json;
  void width;
  void height;
  throw new Error("T17 project local save pending");
}

/** Read an earlier or current locally saved project; never mutate storage. */
export function loadSceneProjectFromLocalStorage(
  storage: Pick<SceneStorage, "getItem">,
  width: number,
  height: number
): SceneProject | null {
  void storage;
  void width;
  void height;
  throw new Error("T17 project local open pending");
}
