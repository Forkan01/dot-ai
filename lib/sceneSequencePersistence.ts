import type { EditableScene } from "@/lib/sceneEditor";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import {
  sampleSceneSequence,
  type SceneSequence,
  type SequenceClip,
} from "@/lib/sceneSequence";
import type { SceneTimeline } from "@/lib/sceneTimeline";
import type { DotSceneDocumentV1 } from "@/lib/sceneSerialization";
import {
  deserializeSceneProject,
  serializeSceneProject,
} from "@/lib/sceneProjectSerialization";
import {
  DOT_SCENE_STORAGE_KEY,
  type SceneStorage,
} from "@/lib/sceneLocalStorage";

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

const MAX_PROJECT_LENGTH = 2_000_000;
const MAX_SEQUENCE_CLIPS = 512;

function recordOf(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new RangeError(`${name} must be an object`);
  }
  return value as Record<string, unknown>;
}

function strictKeys(
  value: Record<string, unknown>,
  fields: readonly string[],
  optional: readonly string[] = []
): void {
  const allowed = new Set([...fields, ...optional]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new RangeError(`Unexpected sequence project field: ${key}`);
    }
  }
  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      throw new RangeError(`Missing sequence project field: ${field}`);
    }
  }
}

function numeric(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number`);
  }
  return value;
}

function parseJSON(json: string): Record<string, unknown> {
  if (typeof json !== "string" || json.trim().length === 0 ||
      json.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("DOT project JSON is missing or exceeds 2 MB");
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(json) as unknown;
  } catch {
    throw new RangeError("Invalid DOT project JSON");
  }
  return recordOf(decoded, "DOT project");
}

/**
 * Reconstruct and strictly validate a baseline without trusting arbitrary
 * properties, then check its object identities against the saved scene.
 */
function cleanBaseline(
  value: unknown,
  scene: MultiObjectScene
): MultiObjectScene {
  const baseline = recordOf(value, "Sequence baseline");
  strictKeys(baseline, ["id", "name", "objects"]);
  if (!Array.isArray(baseline.objects)) {
    throw new RangeError("Sequence baseline objects must be an array");
  }

  const objects = baseline.objects.map((value: unknown) => {
    const object = recordOf(value, "Baseline object");
    strictKeys(
      object,
      ["id", "shape", "position", "scale", "rotation"],
      ["label"]
    );
    const position = recordOf(object.position, "Baseline position");
    strictKeys(position, ["x", "y"]);
    numeric(position.x, "Baseline X");
    numeric(position.y, "Baseline Y");
    numeric(object.scale, "Baseline scale");
    numeric(object.rotation, "Baseline rotation");
    return object as unknown as MultiObjectScene["objects"][number];
  });
  const validated = createMultiObjectScene({
    id: baseline.id as string,
    name: baseline.name as string,
    objects,
  });
  if (validated.id !== scene.id || validated.name !== scene.name ||
      validated.objects.length !== scene.objects.length ||
      validated.objects.some((object, i) =>
        object.id !== scene.objects[i].id ||
        object.shape !== scene.objects[i].shape ||
        object.label !== scene.objects[i].label
      )) {
    throw new RangeError("Sequence baseline objects must match the scene");
  }
  return validated;
}

/** Strictly validate clip payloads before invoking the T18 choreography engine. */
function cleanSequence(
  value: unknown,
  timeline: SceneTimeline,
  baseline: MultiObjectScene
): SceneSequence {
  const input = recordOf(value, "Scene sequence");
  strictKeys(input, ["durationMs", "clips"]);
  const durationMs = numeric(input.durationMs, "Sequence duration");
  if (durationMs <= 0 || !Array.isArray(input.clips) ||
      input.clips.length > MAX_SEQUENCE_CLIPS) {
    throw new RangeError("Invalid sequence duration or clip collection");
  }

  const clips: SequenceClip[] = input.clips.map((item: unknown) => {
    const clip = recordOf(item, "Sequence clip");
    strictKeys(clip, [
      "id", "label", "startMs", "durationMs",
      "sourceStartMs", "sourceDurationMs", "objectIds",
    ]);
    if (typeof clip.id !== "string" || clip.id.trim().length === 0 ||
        typeof clip.label !== "string" || clip.label.trim().length === 0 ||
        !Array.isArray(clip.objectIds) || clip.objectIds.length === 0 ||
        clip.objectIds.some((id) => typeof id !== "string")) {
      throw new RangeError("Invalid sequence clip ID, label or participants");
    }

    return {
      id: clip.id,
      label: clip.label,
      startMs: numeric(clip.startMs, "Clip start"),
      durationMs: numeric(clip.durationMs, "Clip duration"),
      sourceStartMs: numeric(clip.sourceStartMs, "Source start"),
      sourceDurationMs: numeric(clip.sourceDurationMs, "Source duration"),
      objectIds: [...clip.objectIds] as string[],
    };
  });
  const sequence: SceneSequence = { durationMs, clips };

  // The T18 engine enforces sorted, unique clips, no overlapping ownership,
  // valid source windows, existing objects and valid keyframe tracks.
  sampleSceneSequence(sequence, timeline, baseline, 0);
  return sequence;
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
  // Delegate complete scene and T17 keyframe validation to the established
  // v1 serializer; do not change that public format or its existing tests.
  const previous = JSON.parse(
    serializeSceneProject(editor, timeline, width, height)
  ) as { scene: DotSceneDocumentV1; timeline: SceneTimeline };

  const validatedBaseline = cleanBaseline(
    baseline, previous.scene.scene
  );
  const validatedSequence = cleanSequence(
    sequence, previous.timeline, validatedBaseline
  );

  const document: DotSequenceProjectDocumentV2 = {
    format: "dot-project",
    version: DOT_SEQUENCE_PROJECT_VERSION,
    scene: previous.scene,
    timeline: previous.timeline,
    baseline: validatedBaseline,
    sequence: validatedSequence,
  };
  const json = JSON.stringify(document);
  if (json.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("Sequence project exceeds the 2 MB export limit");
  }
  return json;
}

/** Validate every section before exposing any live replacement state. */
export function deserializeSequenceProject(
  json: string,
  width: number,
  height: number
): LoadedSequenceProject {
  const document = parseJSON(json);
  if (document.format === "dot-scene" ||
      (document.format === "dot-project" && document.version === 1)) {
    const restored = deserializeSceneProject(json, width, height);
    return {
      editor: restored.editor,
      timeline: restored.timeline,
      baseline: restored.editor.scene,
      sequence: {
        durationMs: restored.timeline.durationMs,
        clips: [],
      },
      sourceVersion: restored.legacy ? "t16" : "t17",
    };
  }

  strictKeys(document, [
    "format", "version", "scene", "timeline", "baseline", "sequence",
  ]);
  if (document.format !== "dot-project" ||
      document.version !== DOT_SEQUENCE_PROJECT_VERSION) {
    throw new RangeError("Unsupported DOT project format or version");
  }

  // Reuse the established strict T16/T17 validation, including preservation
  // of dot IDs and responsive remapping to the current canvas viewport.
  const restored = deserializeSceneProject(JSON.stringify({
    format: "dot-project",
    version: 1,
    scene: document.scene,
    timeline: document.timeline,
  }), width, height);

  const baseline = cleanBaseline(
    document.baseline, restored.editor.scene
  );
  const sequence = cleanSequence(
    document.sequence, restored.timeline, baseline
  );
  return {
    editor: restored.editor,
    timeline: restored.timeline,
    baseline,
    sequence,
    sourceVersion: "t18",
  };
}

/** Never overwrite a valid browser save with invalid or oversized JSON. */
export function saveSequenceProjectToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  deserializeSequenceProject(json, width, height);
  storage.setItem(DOT_SCENE_STORAGE_KEY, json);
}

/** Reuse the existing T16/T17 local key without mutating stored data. */
export function loadSequenceProjectFromLocalStorage(
  storage: Pick<SceneStorage, "getItem">,
  width: number,
  height: number
): LoadedSequenceProject | null {
  const json = storage.getItem(DOT_SCENE_STORAGE_KEY);
  return json === null ? null : deserializeSequenceProject(json, width, height);
}
