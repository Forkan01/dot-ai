import type { EditableScene } from "@/lib/sceneEditor";
import {
  deserializeEditableScene,
  serializeEditableScene,
  type DotSceneDocumentV1,
} from "@/lib/sceneSerialization";
import type {
  SceneAnimationTrack,
  SceneKeyframe,
  SceneTimeline,
} from "@/lib/sceneTimeline";
import {
  createSceneTimeline,
} from "@/lib/sceneTimeline";
import {
  DOT_SCENE_STORAGE_KEY,
  type SceneStorage,
} from "@/lib/sceneLocalStorage";

/**
 * T17 project snapshot combines a complete T16 scene document with an
 * immutable timeline. Both must validate before touching live state.
 */
export interface SceneProject {
  readonly editor: EditableScene;
  readonly timeline: SceneTimeline;
  readonly legacy: boolean;
}

export interface DotProjectDocumentV1 {
  readonly format: typeof DOT_PROJECT_FORMAT;
  readonly version: typeof DOT_PROJECT_VERSION;
  readonly scene: DotSceneDocumentV1;
  readonly timeline: SceneTimeline;
}

export const DOT_PROJECT_FORMAT = "dot-project";
export const DOT_PROJECT_VERSION = 1;
export const DEFAULT_PROJECT_TIMELINE_MS = 4000;

// Keep the project and legacy scene formats within the same browser file limit.
const MAX_PROJECT_LENGTH = 2_000_000;
const MAX_ANIMATION_TRACKS = 512;
const MAX_FRAMES_PER_TRACK = 1024;
const MAX_ANIMATION_KEYFRAMES = 20_000;
const EASINGS = new Set(["linear", "ease-in", "ease-out", "ease-in-out"]);

function recordOf(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new RangeError(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function strictKeys(
  record: Record<string, unknown>,
  required: readonly string[]
): void {
  const allowed = new Set(required);
  for (const key of Object.keys(record)) {
    if (!allowed.has(key)) {
      throw new RangeError(`Unexpected project field: ${key}`);
    }
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) {
      throw new RangeError(`Missing project field: ${key}`);
    }
  }
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number`);
  }
  return value;
}

function validateTimelineDocument(
  value: unknown,
  objectIds: readonly string[]
): SceneTimeline {
  const timeline = recordOf(value, "Timeline");
  strictKeys(timeline, ["durationMs", "tracks"]);
  const durationMs = finiteNumber(timeline.durationMs, "Timeline duration");
  if (durationMs <= 0) {
    throw new RangeError("Timeline duration must be positive");
  }
  if (!Array.isArray(timeline.tracks) ||
      timeline.tracks.length > MAX_ANIMATION_TRACKS ||
      timeline.tracks.length > objectIds.length) {
    throw new RangeError("Invalid number of timeline tracks");
  }

  const allowedObjectIds = new Set(objectIds);
  const seenObjectIds = new Set<string>();
  let totalFrames = 0;

  const tracks: SceneAnimationTrack[] = timeline.tracks.map((value: unknown) => {
    const track = recordOf(value, "Animation track");
    strictKeys(track, ["objectId", "keyframes"]);
    const objectId = track.objectId;
    if (typeof objectId !== "string" || !allowedObjectIds.has(objectId) ||
        seenObjectIds.has(objectId)) {
      throw new RangeError("Animation track refers to a missing or duplicated object");
    }
    seenObjectIds.add(objectId);
    if (!Array.isArray(track.keyframes) || track.keyframes.length === 0 ||
        track.keyframes.length > MAX_FRAMES_PER_TRACK) {
      throw new RangeError("Animation track has invalid or excessive keyframes");
    }
    totalFrames += track.keyframes.length;
    if (totalFrames > MAX_ANIMATION_KEYFRAMES) {
      throw new RangeError("Project has too many animation keyframes");
    }

    let previousTime = -Infinity;
    const keyframes: SceneKeyframe[] = track.keyframes.map((value: unknown) => {
      const frame = recordOf(value, "Keyframe");
      strictKeys(frame, ["timeMs", "position", "scale", "rotation", "easing"]);
      const timeMs = finiteNumber(frame.timeMs, "Keyframe time");
      if (timeMs < 0 || timeMs > durationMs || timeMs <= previousTime) {
        throw new RangeError("Keyframe timestamps must increase within timeline duration");
      }
      previousTime = timeMs;
      const position = recordOf(frame.position, "Keyframe position");
      strictKeys(position, ["x", "y"]);
      const x = finiteNumber(position.x, "Keyframe X");
      const y = finiteNumber(position.y, "Keyframe Y");
      const scale = finiteNumber(frame.scale, "Keyframe scale");
      const rotation = finiteNumber(frame.rotation, "Keyframe rotation");
      if (scale <= 0 || typeof frame.easing !== "string" ||
          !EASINGS.has(frame.easing)) {
        throw new RangeError("Invalid keyframe scale or easing");
      }
      return {
        timeMs,
        position: { x, y },
        scale,
        rotation,
        easing: frame.easing as SceneKeyframe["easing"],
      };
    });

    return { objectId, keyframes };
  });

  return { durationMs, tracks };
}

function parseBoundedJSON(json: string): Record<string, unknown> {
  if (typeof json !== "string" || json.trim().length === 0 ||
      json.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("Project JSON is empty or exceeds 2 MB");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new RangeError("Invalid project JSON");
  }
  return recordOf(parsed, "DOT project");
}

/** Export the scene and its animation tracks in a portable project document. */
export function serializeSceneProject(
  editor: EditableScene,
  timeline: SceneTimeline,
  width: number,
  height: number
): string {
  // T16 provides the existing strict, canonical scene validation.
  const sceneJson = serializeEditableScene(editor, width, height);
  const scene = JSON.parse(sceneJson) as DotSceneDocumentV1;
  // Validate untrusted non-finite numbers before JSON.stringify can turn
  // NaN/Infinity into null, which would silently change the animation.
  const validatedTimeline = validateTimelineDocument(
    timeline, scene.scene.objects.map((object) => object.id)
  );
  const document: DotProjectDocumentV1 = {
    format: DOT_PROJECT_FORMAT,
    version: DOT_PROJECT_VERSION,
    scene,
    timeline: validatedTimeline,
  };
  const json = JSON.stringify(document);
  if (json.length > MAX_PROJECT_LENGTH) {
    throw new RangeError("Project exceeds the 2 MB export limit");
  }
  return json;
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
  const document = parseBoundedJSON(json);
  if (document.format === "dot-scene") {
    return {
      editor: deserializeEditableScene(json, width, height),
      timeline: createSceneTimeline(DEFAULT_PROJECT_TIMELINE_MS),
      legacy: true,
    };
  }

  strictKeys(document, ["format", "version", "scene", "timeline"]);
  if (document.format !== DOT_PROJECT_FORMAT ||
      document.version !== DOT_PROJECT_VERSION) {
    throw new RangeError("Unsupported DOT project format or version");
  }

  // Validate both independent document sections before returning either;
  // an invalid timeline never allows partially opening a new scene.
  const editor = deserializeEditableScene(
    JSON.stringify(document.scene), width, height
  );
  const timeline = validateTimelineDocument(
    document.timeline, editor.scene.objects.map((object) => object.id)
  );
  return { editor, timeline, legacy: false };
}

/** Explicit local save; invalid project input must never overwrite a good save. */
export function saveSceneProjectToLocalStorage(
  storage: SceneStorage,
  json: string,
  width: number,
  height: number
): void {
  deserializeSceneProject(json, width, height);
  // Reuse the T16 storage key so existing browser snapshots stay discoverable.
  storage.setItem(DOT_SCENE_STORAGE_KEY, json);
}

/** Read an earlier or current locally saved project; never mutate storage. */
export function loadSceneProjectFromLocalStorage(
  storage: Pick<SceneStorage, "getItem">,
  width: number,
  height: number
): SceneProject | null {
  const json = storage.getItem(DOT_SCENE_STORAGE_KEY);
  return json === null ? null : deserializeSceneProject(json, width, height);
}
