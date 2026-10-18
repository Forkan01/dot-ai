import { DOT_RADIUS } from "@/config/dot";
import type { Dot } from "@/lib/dotEngine";
import { createMultiObjectScene, type MultiObjectScene, type SceneDotGroup } from "@/lib/multiObjectScenes";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets, type VisualObject } from "@/lib/visualObjects";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import {
  createStudentExploreLessonState,
  type StudentExploreLessonState,
} from "@/lib/studentExploreLearning";

export interface ExploreLessonTeachingV1 {
  readonly objectId: string;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}
export interface ExploreLessonDotCountV1 {
  readonly objectId: string;
  readonly count: number;
}
export type ExploreLessonRelationKindV1 =
  | "relative-to" | "connects-to" | "controls";
export interface ExploreLessonRelationV1 {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: ExploreLessonRelationKindV1;
  readonly description: string;
}
export interface ExploreLessonV1 {
  readonly format: "dot-explore-lesson";
  readonly version: 1;
  readonly id: string;
  readonly title: string;
  readonly scene: MultiObjectScene;
  readonly dotCounts: readonly ExploreLessonDotCountV1[];
  readonly teaching: readonly ExploreLessonTeachingV1[];
  readonly relations: readonly ExploreLessonRelationV1[];
}

const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const MARKUP = /<[^>]*>/;
const RELATION_KINDS: readonly ExploreLessonRelationKindV1[] = [
  "relative-to", "connects-to", "controls",
];

function record(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError(label + " must be an object");
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>, keys: readonly string[], label: string
): void {
  if (Object.keys(value).length !== keys.length ||
      Object.keys(value).some((key) => !keys.includes(key))) {
    throw new RangeError(label + " contains missing or unsupported properties");
  }
}

function identifier(value: unknown, label: string): string {
  if (typeof value !== "string" || !SAFE_ID.test(value)) {
    throw new RangeError(label + " must use a safe unique identifier");
  }
  return value;
}

function plainText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() ||
      value.length > maxLength || CONTROL.test(value) || MARKUP.test(value)) {
    throw new RangeError(label + " must be bounded, nonblank plain text");
  }
  return value;
}

function boundedCount(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) ||
      value < min || value > max) {
    throw new RangeError(label + " must be a bounded integer");
  }
  return value;
}

/**
 * Validate and detach a semantic educational scene. All teaching/relations
 * refer to existing object identities, not independent particle-render owners.
 */
export function createExploreLesson(lesson: ExploreLessonV1): ExploreLessonV1 {
  const source = record(lesson, "Explore lesson");
  exactKeys(source, [
    "format", "version", "id", "title", "scene",
    "dotCounts", "teaching", "relations",
  ], "Explore lesson");

  if (source.format !== "dot-explore-lesson" || source.version !== 1) {
    throw new RangeError("Unsupported Explore lesson format/version");
  }
  const id = identifier(source.id, "Lesson ID");
  const title = plainText(source.title, "Lesson title", 120);

  const sceneInput = record(source.scene, "Lesson scene");
  exactKeys(sceneInput, ["id", "name", "objects"], "Lesson scene");
  identifier(sceneInput.id, "Scene ID");
  plainText(sceneInput.name, "Scene name", 120);

  if (!Array.isArray(sceneInput.objects) ||
      sceneInput.objects.length < 2 || sceneInput.objects.length > 12) {
    throw new RangeError("Explore lessons need 2–12 semantic objects");
  }

  for (const rawObject of sceneInput.objects) {
    const input = record(rawObject, "Explore scene object");
    const keys = ["id", "shape", "position", "scale", "rotation"];
    if (input.label !== undefined) keys.push("label");
    exactKeys(input, keys, "Explore scene object");
    identifier(input.id, "Visual object ID");
    plainText(input.label, "Visual object label", 120);
    const position = record(input.position, "Object position");
    exactKeys(position, ["x", "y"], "Object position");
    if (typeof position.x !== "number" ||
        typeof position.y !== "number" ||
        !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
        position.x < 0 || position.x > 1 ||
        position.y < 0 || position.y > 1) {
      throw new RangeError("Lesson object position must be normalized 0–1");
    }
  }

  const scene = createMultiObjectScene(source.scene as MultiObjectScene);
  const objectIds = new Set(scene.objects.map((object) => object.id));
  const labels = scene.objects.map((object) => object.label);
  if (new Set(labels).size !== labels.length) {
    throw new RangeError("Explore object labels must be unique");
  }

  if (!Array.isArray(source.dotCounts) ||
      source.dotCounts.length !== scene.objects.length) {
    throw new RangeError("Exactly one dot budget required per scene object");
  }
  const seenBudgets = new Set<string>();
  let totalDots = 0;
  const dotCounts = source.dotCounts.map((item: unknown) => {
    const value = record(item, "Dot-count entry");
    exactKeys(value, ["objectId", "count"], "Dot-count entry");
    const objectId = identifier(value.objectId, "Dot owner");
    const count = boundedCount(value.count, "Dot count", 1, 128);
    const object = scene.objects.find((entry) => entry.id === objectId);
    if (!object || seenBudgets.has(objectId) ||
        (object.shape === "dot" && count !== 1)) {
      throw new RangeError("Invalid, duplicate or incompatible dot owner");
    }
    seenBudgets.add(objectId);
    totalDots += count;
    return { objectId, count };
  });
  if (totalDots > 384 || seenBudgets.size !== objectIds.size) {
    throw new RangeError("Explore scene exceeds particle budget");
  }

  if (!Array.isArray(source.teaching) ||
      source.teaching.length !== scene.objects.length) {
    throw new RangeError("Exactly one teaching entry required per scene object");
  }
  const seenTeaching = new Set<string>();
  const teaching = source.teaching.map((item: unknown) => {
    const value = record(item, "Teaching entry");
    exactKeys(value, ["objectId", "role", "explanation", "question"], "Teaching entry");
    const objectId = identifier(value.objectId, "Teaching object");
    if (!objectIds.has(objectId) || seenTeaching.has(objectId)) {
      throw new RangeError("Unknown or repeated teaching reference");
    }
    seenTeaching.add(objectId);
    return {
      objectId,
      role: plainText(value.role, "Teaching role", 80),
      explanation: plainText(value.explanation, "Teaching explanation", 500),
      question: plainText(value.question, "Teaching question", 200),
    };
  });
  if (seenTeaching.size !== objectIds.size) {
    throw new RangeError("Teaching records must cover every object");
  }

  if (!Array.isArray(source.relations) ||
      source.relations.length < 1 || source.relations.length > 16) {
    throw new RangeError("Explore lessons need 1–16 semantic relations");
  }
  const seenRelations = new Set<string>();
  const relations = source.relations.map((item: unknown) => {
    const value = record(item, "Relation");
    exactKeys(value, ["id", "from", "to", "kind", "description"], "Relation");
    const relationId = identifier(value.id, "Relation ID");
    const from = identifier(value.from, "Relation source");
    const to = identifier(value.to, "Relation target");
    if (seenRelations.has(relationId) || from === to ||
        !objectIds.has(from) || !objectIds.has(to) ||
        !RELATION_KINDS.includes(value.kind as ExploreLessonRelationKindV1)) {
      throw new RangeError("Relation must identify two distinct real objects");
    }
    seenRelations.add(relationId);
    return {
      id: relationId, from, to,
      kind: value.kind as ExploreLessonRelationKindV1,
      description: plainText(value.description, "Relation explanation", 200),
    };
  });

  return {
    format: "dot-explore-lesson",
    version: 1,
    id, title, scene,
    dotCounts, teaching, relations,
  };
}

/** Create actual DOT geometry and independent initial particle owners. */
export function createExploreLessonPreview(
  lesson: ExploreLessonV1, width: number, height: number
): SolarSystemPreview {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Explore viewport must be positive and finite");
  }
  const validated = createExploreLesson(lesson);
  let nextId = 0;
  const counts = new Map(
    validated.dotCounts.map((entry) => [entry.objectId, entry.count] as const)
  );
  const groups: SceneDotGroup[] = validated.scene.objects.map((object) => {
    const count = counts.get(object.id);
    if (count === undefined) {
      throw new RangeError("Missing particle budget for Explore object");
    }
    const targets = createVisualObjectTargets(object, count, width, height);
    const dots: Dot[] = targets.map((point) => ({
      id: nextId++,
      x: point.x, y: point.y,
      targetX: point.x, targetY: point.y,
      radius: DOT_RADIUS, opacity: 1,
    }));
    return { objectId: object.id, dots };
  });
  return { scene: validated.scene, groups };
}

/**
 * Teach from authored semantic copy while remaining grounded in the actual
 * selected live scene. Scene positions may change after legitimate edits.
 */
export function createExploreLessonTeachingState(
  lesson: ExploreLessonV1,
  sceneObjects: readonly VisualObject[],
  selectedId: string | null,
  liveProperties: PreviewObjectProperties | null
): StudentExploreLessonState {
  const validated = createExploreLesson(lesson);
  if (!Array.isArray(sceneObjects) ||
      sceneObjects.length !== validated.scene.objects.length) {
    throw new RangeError("Explore live scene no longer matches the lesson");
  }

  for (let i = 0; i < sceneObjects.length; i++) {
    const source = validated.scene.objects[i];
    const current = sceneObjects[i];
    if (!current || current.id !== source.id ||
        current.shape !== source.shape ||
        current.label !== source.label ||
        !current.position || !Number.isFinite(current.position.x) ||
        !Number.isFinite(current.position.y) ||
        current.position.x < 0 || current.position.x > 1 ||
        current.position.y < 0 || current.position.y > 1 ||
        !Number.isFinite(current.scale) || current.scale <= 0 ||
        !Number.isFinite(current.rotation)) {
      throw new RangeError("Explore live object identity is stale or mismatched");
    }
  }

  if (selectedId !== null && !sceneObjects.some((object) => object.id === selectedId)) {
    throw new RangeError("Cannot teach from an unknown selected object");
  }

  if (liveProperties !== null) {
    const selected = sceneObjects.find((object) => object.id === selectedId);
    if (!selected || liveProperties.id !== selected.id ||
        liveProperties.label !== (selected.label ?? selected.id) ||
        liveProperties.x !== selected.position.x ||
        liveProperties.y !== selected.position.y ||
        liveProperties.scale !== selected.scale ||
        Math.abs(liveProperties.rotationDegrees -
          selected.rotation * (180 / Math.PI)) > 1e-10) {
      throw new RangeError("Explore selected properties disagree with real scene");
    }
  }

  const baseline = createStudentExploreLessonState(
    sceneObjects, selectedId, liveProperties
  );
  const authored = new Map(
    validated.teaching.map((entry) => [entry.objectId, entry] as const)
  );
  const objects = baseline.objects.map((object) => {
    const copy = authored.get(object.id);
    if (!copy) throw new RangeError("Missing authored Explore teaching metadata");
    return {
      ...object,
      role: copy.role,
      explanation: copy.explanation,
      question: copy.question,
    };
  });
  const selected = objects.find((object) => object.selected) ?? null;
  return { objects, selected, properties: baseline.properties, heading: baseline.heading };
}
