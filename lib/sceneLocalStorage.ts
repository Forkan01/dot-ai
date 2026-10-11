import type { EditableScene } from "@/lib/sceneEditor";

/** Private, origin-scoped browser storage. Never accessed automatically. */
export const DOT_SCENE_STORAGE_KEY = "dot-ai:scene:v1";

export interface SceneStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Validate the entire document before writing. A failed save must never
 * overwrite a prior good snapshot.
 */
export function saveSceneToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  void storage;
  void json;
  void width;
  void height;
  throw new Error("T16 local save implementation pending");
}

/** Safely load a complete scene, or null if none was saved. */
export function loadSceneFromLocalStorage(
  storage: SceneStorage,
  width: number,
  height: number
): EditableScene | null {
  void storage;
  void width;
  void height;
  throw new Error("T16 local open implementation pending");
}

/** Used only to enable/disable the explicit Open Scene action. */
export function hasLocalScene(storage: Pick<SceneStorage, "getItem">): boolean {
  void storage;
  throw new Error("T16 saved-scene discovery implementation pending");
}
