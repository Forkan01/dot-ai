import type { EditableScene } from "@/lib/sceneEditor";
import type { MultiObjectScene, SceneDotGroup } from "@/lib/multiObjectScenes";

/** Public on-disk scene document format for DOT AI T16. */
export interface DotSceneDocumentV1 {
  readonly format: "dot-scene";
  readonly version: 1;
  /** Dimensions used when saving particle pixel coordinates. */
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly scene: MultiObjectScene;
  readonly groups: readonly SceneDotGroup[];
  /** Persistent monotonic counters prevent reusing deleted object/dot IDs. */
  readonly nextObjectSerial: number;
  readonly nextDotId: number;
}

/**
 * Serialize a complete editable scene into a stable, versioned JSON string.
 * This function must not modify any input object or dot.
 */
export function serializeEditableScene(
  editor: EditableScene,
  width: number,
  height: number
): string {
  void editor;
  void width;
  void height;
  throw new Error("T16 serialization implementation pending");
}

/**
 * Parse, validate and restore an entire independent editable scene.
 * Exact pixels are restored at the original viewport; other viewports
 * regenerate responsive target geometry without changing particle IDs.
 */
export function deserializeEditableScene(
  json: string,
  width: number,
  height: number
): EditableScene {
  void json;
  void width;
  void height;
  throw new Error("T16 deserialization implementation pending");
}
