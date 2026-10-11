import type { Dot } from "@/lib/dotEngine";
import {
  createMultiObjectScene,
  type MultiObjectScene,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import type { EditableScene } from "@/lib/sceneEditor";
import {
  createVisualObjectTargets,
  type VisualObject,
} from "@/lib/visualObjects";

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

// Keep untrusted file parsing bounded; a future version can support larger
// scenes through a streaming or chunked reader.
const MAX_DOCUMENT_LENGTH = 2_000_000;
const MAX_OBJECTS = 512;
const MAX_DOTS_PER_GROUP = 256;
const MAX_TOTAL_DOTS = 20_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function recordOf(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new RangeError(`${label} must be an object`);
  }
  return value;
}

function assertKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = []
): void {
  const allowed = new Set([...required, ...optional]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new RangeError(`Unexpected saved field: ${key}`);
    }
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      throw new RangeError(`Missing saved field: ${key}`);
    }
  }
}

function positiveViewport(width: unknown, height: unknown): void {
  if (
    typeof width !== "number" || !Number.isFinite(width) || width <= 0 ||
    typeof height !== "number" || !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Scene viewport must be positive and finite");
  }
}

function safeId(value: unknown, lowerBound: number, label: string): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < lowerBound
  ) {
    throw new RangeError(`${label} must be a safe integer >= ${lowerBound}`);
  }
  return value;
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number`);
  }
  return value;
}

function cleanVisualObject(value: unknown): VisualObject {
  const input = recordOf(value, "Scene object");
  assertKeys(
    input,
    ["id", "shape", "position", "scale", "rotation"],
    ["label"]
  );
  const position = recordOf(input.position, "Object position");
  assertKeys(position, ["x", "y"]);
  finiteNumber(position.x, "Object X");
  finiteNumber(position.y, "Object Y");
  finiteNumber(input.scale, "Object scale");
  finiteNumber(input.rotation, "Object rotation");

  // createMultiObjectScene delegates to the existing T10 shape, label,
  // and transform validation; preserve any optional label exactly.
  const validated = createMultiObjectScene({
    id: "validate-object",
    name: "Validate",
    objects: [input as unknown as VisualObject],
  });
  return validated.objects[0];
}

function cleanScene(value: unknown): MultiObjectScene {
  const data = recordOf(value, "Scene");
  assertKeys(data, ["id", "name", "objects"]);
  if (!Array.isArray(data.objects) || data.objects.length > MAX_OBJECTS) {
    throw new RangeError("Scene has too many objects");
  }

  const objects = data.objects.map(cleanVisualObject);
  return createMultiObjectScene({
    id: data.id as string,
    name: data.name as string,
    objects,
  });
}

function cleanDot(value: unknown): Dot {
  const record = recordOf(value, "Particle");
  assertKeys(record, [
    "id", "x", "y", "targetX", "targetY", "radius", "opacity",
  ]);
  const id = safeId(record.id, 0, "Particle ID");
  const x = finiteNumber(record.x, "Particle X");
  const y = finiteNumber(record.y, "Particle Y");
  const targetX = finiteNumber(record.targetX, "Particle target X");
  const targetY = finiteNumber(record.targetY, "Particle target Y");
  const radius = finiteNumber(record.radius, "Particle radius");
  const opacity = finiteNumber(record.opacity, "Particle opacity");
  if (radius < 0 || opacity < 0 || opacity > 1) {
    throw new RangeError("Particle radius or opacity is invalid");
  }

  return { id, x, y, targetX, targetY, radius, opacity };
}

function cleanGroups(
  input: unknown,
  scene: MultiObjectScene,
  nextDotId: number
): SceneDotGroup[] {
  if (!Array.isArray(input) || input.length !== scene.objects.length) {
    throw new RangeError("Every scene object must have one particle group");
  }

  const seenDotIds = new Set<number>();
  let totalDots = 0;
  return input.map((value, index) => {
    const group = recordOf(value, "Particle group");
    assertKeys(group, ["objectId", "dots"]);
    const object = scene.objects[index];
    if (group.objectId !== object.id || !Array.isArray(group.dots)) {
      throw new RangeError("Particle groups must match scene layer order");
    }
    if (group.dots.length > MAX_DOTS_PER_GROUP) {
      throw new RangeError("Particle group is too large");
    }
    if (object.shape === "dot" && group.dots.length !== 1) {
      throw new RangeError("A Dot primitive must own exactly one particle");
    }
    totalDots += group.dots.length;
    if (totalDots > MAX_TOTAL_DOTS) {
      throw new RangeError("Scene contains too many particles");
    }

    const dots = group.dots.map((rawDot) => {
      const dot = cleanDot(rawDot);
      if (dot.id >= nextDotId || seenDotIds.has(dot.id)) {
        throw new RangeError("Duplicate or reused particle ID");
      }
      seenDotIds.add(dot.id);
      return dot;
    });
    return { objectId: object.id, dots };
  });
}

function assertSerial(
  scene: MultiObjectScene,
  nextObjectSerial: number
): void {
  for (const object of scene.objects) {
    // Generated object IDs include a suffix (e.g. triangle-12).
    // A later import must never allocate that suffix again.
    const match = /-(\d+)$/.exec(object.id);
    if (!match) continue;
    const prior = Number(match[1]);
    if (!Number.isSafeInteger(prior) || nextObjectSerial <= prior) {
      throw new RangeError("Object serial would reuse an existing identity");
    }
  }
}

function validateDocument(input: unknown): DotSceneDocumentV1 {
  const data = recordOf(input, "DOT scene document");
  assertKeys(data, [
    "format", "version", "viewport", "scene", "groups",
    "nextObjectSerial", "nextDotId",
  ]);
  if (data.format !== "dot-scene" || data.version !== 1) {
    throw new RangeError("Unsupported DOT scene format or version");
  }
  const viewport = recordOf(data.viewport, "Saved viewport");
  assertKeys(viewport, ["width", "height"]);
  positiveViewport(viewport.width, viewport.height);

  const scene = cleanScene(data.scene);
  const nextDotId = safeId(data.nextDotId, 0, "Next particle ID");
  const nextObjectSerial = safeId(
    data.nextObjectSerial, 1, "Next object serial"
  );
  assertSerial(scene, nextObjectSerial);
  const groups = cleanGroups(data.groups, scene, nextDotId);

  return {
    format: "dot-scene",
    version: 1,
    viewport: {
      width: viewport.width as number,
      height: viewport.height as number,
    },
    scene,
    groups,
    nextObjectSerial,
    nextDotId,
  };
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
  positiveViewport(width, height);
  const source = recordOf(editor, "Editable scene");

  // Build a canonical document before validation, without copying through
  // JSON.stringify (which silently changes NaN/Infinity to null).
  const doc = validateDocument({
    format: "dot-scene",
    version: 1,
    viewport: { width, height },
    scene: source.scene,
    groups: source.groups,
    nextObjectSerial: source.nextObjectSerial,
    nextDotId: source.nextDotId,
  });
  const json = JSON.stringify(doc);
  if (json.length > MAX_DOCUMENT_LENGTH) {
    throw new RangeError("Scene exceeds the maximum export size");
  }
  return json;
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
  positiveViewport(width, height);
  if (
    typeof json !== "string" || json.trim().length === 0 ||
    json.length > MAX_DOCUMENT_LENGTH
  ) {
    throw new RangeError("Scene JSON is missing or too large");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new RangeError("Scene JSON is not valid");
  }

  const doc = validateDocument(parsed);
  const scene: EditableScene = {
    scene: doc.scene,
    groups: doc.groups.map(({ objectId, dots }) => ({
      objectId,
      dots: dots.map((dot) => ({ ...dot })),
    })),
    nextObjectSerial: doc.nextObjectSerial,
    nextDotId: doc.nextDotId,
  };

  if (
    doc.viewport.width !== width ||
    doc.viewport.height !== height
  ) {
    // On a new viewport, reset to the new responsive geometry and keep
    // every particle's numeric ID and group ownership. Live/target pixels
    // are preserved without re-matching only at the exact saved viewport.
    scene.scene.objects.forEach((object, index) => {
      const group = scene.groups[index];
      const targets = createVisualObjectTargets(
        object, group.dots.length, width, height
      );
      group.dots.forEach((dot, i) => {
        const target = targets[i];
        dot.x = target.x;
        dot.y = target.y;
        dot.targetX = target.x;
        dot.targetY = target.y;
      });
    });
  }

  return scene;
}
