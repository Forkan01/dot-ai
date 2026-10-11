import type { EditableScene } from "@/lib/sceneEditor";
import { deserializeEditableScene } from "@/lib/sceneSerialization";

/** Private, origin-scoped browser storage. Never accessed automatically. */
export const DOT_SCENE_STORAGE_KEY = "dot-ai:scene:v1";

export interface SceneStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Validate the entire document before writing. A failed save must never
 * overwrite a prior good snapshot. The caller initiates this explicitly.
 */
export function saveSceneToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  deserializeEditableScene(json, width, height);
  storage.setItem(DOT_SCENE_STORAGE_KEY, json);
}

/** Safely load a complete scene, or null if none was saved. */
export function loadSceneFromLocalStorage(
  storage: SceneStorage,
  width: number,
  height: number
): EditableScene | null {
  const json = storage.getItem(DOT_SCENE_STORAGE_KEY);
  if (json === null) return null;
  return deserializeEditableScene(json, width, height);
}

/** Read-only discovery for enabling or disabling the explicit Open action. */
export function hasLocalScene(storage: Pick<SceneStorage, "getItem">): boolean {
  return storage.getItem(DOT_SCENE_STORAGE_KEY) !== null;
}
