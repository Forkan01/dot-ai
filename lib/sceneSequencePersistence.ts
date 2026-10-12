import type { EditableScene } from "@/lib/sceneEditor";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { SceneSequence } from "@/lib/sceneSequence";
import type { SceneTimeline } from "@/lib/sceneTimeline";
import type { DotSceneDocumentV1 } from "@/lib/sceneSerialization";
import type { SceneStorage } from "@/lib/sceneLocalStorage";

/**
 * T18 v2 project format. A baseline is mandatory because a saved editor
 * might currently show an arbitrary scrubbed sequence pose.
 */
export const DOT_SEQUENCE_PROJECT_VERSION = 2;

export interface DotSequenceProjectDocumentV2 {
  readonly format: "dot-project";
  readonly version: typeof DOT_SEQUENCE_PROJECT_VERSION;
  readonly scene: DotSceneDocumentV1;
  readonly timeline: SceneTimeline;
  readonly baseline: MultiObjectScene;
  readonly sequence: SceneSequence;
}

export interface LoadedSequenceProject {
  readonly editor: EditableScene;
  readonly timeline: SceneTimeline;
  readonly baseline: MultiObjectScene;
  readonly sequence: SceneSequence;
  /** T16 scenes, T17 project v1, or T18 project v2. */
  readonly sourceVersion: "t16" | "t17" | "t18";
}

/** Export current scene, keyframes, baseline and clips together. */
export function serializeSequenceProject(
  editor: EditableScene,
  timeline: SceneTimeline,
  baseline: MultiObjectScene,
  sequence: SceneSequence,
  width: number,
  height: number
): string {
  void editor;
  void timeline;
  void baseline;
  void sequence;
  void width;
  void height;
  throw new Error("T18 sequence project export pending");
}

/** Validate every section before exposing any live replacement state. */
export function deserializeSequenceProject(
  json: string,
  width: number,
  height: number
): LoadedSequenceProject {
  void json;
  void width;
  void height;
  throw new Error("T18 sequence project import pending");
}

/** Never overwrite a valid browser save with invalid or oversized JSON. */
export function saveSequenceProjectToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  void storage;
  void json;
  void width;
  void height;
  throw new Error("T18 sequence project save pending");
}

/** Reuse the existing T16/T17 local key without mutating stored data. */
export function loadSequenceProjectFromLocalStorage(
  storage: Pick<SceneStorage, "getItem">,
  width: number,
  height: number
): LoadedSequenceProject | null {
  void storage;
  void width;
  void height;
  throw new Error("T18 sequence project load pending");
}
