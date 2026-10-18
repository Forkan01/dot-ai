import {
  createExploreLesson,
  createExploreLessonTeachingState,
  type ExploreLessonV1,
} from "@/lib/exploreLessonContract";
import {
  createStudentCanvasViewport,
  frameStudentCanvasObject,
  STUDENT_VIEWPORT_MAX_ZOOM,
  type StudentCanvasViewport,
} from "@/lib/studentCanvasViewport";
import type { VisualObject } from "@/lib/visualObjects";

export type ExploreViewpointKindV1 = "overview" | "focus";

export interface ExploreViewpointV1 {
  readonly id: string;
  readonly kind: ExploreViewpointKindV1;
  readonly title: string;
  readonly description: string;
  readonly focusObjectId: string | null;
  readonly zoom: number;
}

export interface ExploreViewpointSetV1 {
  readonly format: "dot-explore-viewpoints";
  readonly version: 1;
  readonly lessonId: string;
  readonly views: readonly ExploreViewpointV1[];
}

export interface ExploreViewpointPreview {
  readonly viewpointId: string;
  readonly kind: ExploreViewpointKindV1;
  readonly title: string;
  readonly description: string;
  readonly focusObjectId: string | null;
  readonly camera: StudentCanvasViewport;
}

const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const MARKUP = /<[^>]*>/;
const SET_KEYS = ["format", "version", "lessonId", "views"] as const;
const VIEW_KEYS = [
  "id", "kind", "title", "description", "focusObjectId", "zoom",
] as const;

function record(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError(label + " must be a plain object");
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>, keys: readonly string[], label: string
): void {
  if (Object.keys(value).length !== keys.length ||
      Object.keys(value).some((key) => !keys.includes(key))) {
    throw new RangeError(label + " contains missing or unsupported fields");
  }
}

function identifier(value: unknown, label: string): string {
  if (typeof value !== "string" || !SAFE_ID.test(value)) {
    throw new RangeError(label + " must be a safe identifier");
  }
  return value;
}

function plainText(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || !value.trim() ||
      value.length > maximum || CONTROL.test(value) || MARKUP.test(value)) {
    throw new RangeError(label + " must be bounded plain text");
  }
  return value;
}

/**
 * E2-A: validate independently authored 2D camera viewpoints.
 *
 * Existing E1-A ExploreLessonV1 remains unchanged; all refs point only to
 * objects in the trusted canonical lesson. Return a detached validated copy.
 * No scene, selection, particle, renderer or browser mutation is performed.
 */
export function createExploreViewpointSet(
  value: ExploreViewpointSetV1,
  lesson: ExploreLessonV1
): ExploreViewpointSetV1 {
  const validatedLesson = createExploreLesson(lesson);
  const input = record(value, "Explore viewpoint set");
  exactKeys(input, SET_KEYS, "Explore viewpoint set");
  if (input.format !== "dot-explore-viewpoints" || input.version !== 1) {
    throw new RangeError("Unsupported Explore viewpoints format/version");
  }
  if (identifier(input.lessonId, "Viewpoint lesson ID") !== validatedLesson.id) {
    throw new RangeError("Viewpoints must belong to the selected Explore lesson");
  }
  if (!Array.isArray(input.views) ||
      input.views.length < 2 || input.views.length > 8) {
    throw new RangeError("Explore viewpoint sets need 2–8 ordered views");
  }

  const allowedObjects = new Set(
    validatedLesson.scene.objects.map((object) => object.id)
  );
  const ids = new Set<string>();
  const views: ExploreViewpointV1[] = input.views.map((raw, index) => {
    const item = record(raw, "Explore viewpoint");
    exactKeys(item, VIEW_KEYS, "Explore viewpoint");
    const id = identifier(item.id, "Viewpoint ID");
    if (ids.has(id)) {
      throw new RangeError("Duplicate Explore viewpoint ID");
    }
    ids.add(id);
    const title = plainText(item.title, "Viewpoint title", 120);
    const description = plainText(
      item.description, "Viewpoint description", 300
    );

    if (typeof item.zoom !== "number" || !Number.isFinite(item.zoom)) {
      throw new RangeError("Viewpoint zoom must be finite");
    }
    if (index === 0) {
      if (item.kind !== "overview" || item.focusObjectId !== null ||
          item.zoom !== 1) {
        throw new RangeError("The first view must be the identity overview");
      }
      return {
        id, kind: "overview", title, description, focusObjectId: null, zoom: 1,
      };
    }
    if (item.kind !== "focus" ||
        typeof item.focusObjectId !== "string" ||
        !SAFE_ID.test(item.focusObjectId) ||
        !allowedObjects.has(item.focusObjectId) ||
        item.zoom <= 1 || item.zoom > STUDENT_VIEWPORT_MAX_ZOOM) {
      throw new RangeError("Focus viewpoints require a real object and 1 < zoom <= 3");
    }
    return {
      id, kind: "focus", title, description,
      focusObjectId: item.focusObjectId, zoom: item.zoom,
    };
  });

  return {
    format: "dot-explore-viewpoints",
    version: 1,
    lessonId: validatedLesson.id,
    views,
  };
}

/**
 * Plan camera-only navigation against the *current* live object position.
 * It neither selects an object nor schedules a scene or particle change.
 */
export function createExploreViewpointPreview(
  value: ExploreViewpointSetV1,
  lesson: ExploreLessonV1,
  liveObjects: readonly VisualObject[],
  viewpointId: string,
  width: number,
  height: number
): ExploreViewpointPreview {
  const validated = createExploreViewpointSet(value, lesson);
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Viewpoint viewport dimensions must be finite and positive");
  }
  const target = validated.views.find((view) => view.id === viewpointId);
  if (!target) {
    throw new RangeError("Unknown Explore viewpoint ID");
  }

  // Reuse accepted E1-A exact scene-ID/order/shape/label and geometry checks,
  // even for overview plans. Legitimate moves and rotations remain supported.
  createExploreLessonTeachingState(lesson, liveObjects, null, null);

  let camera: StudentCanvasViewport;
  if (target.kind === "overview") {
    camera = createStudentCanvasViewport();
  } else {
    const object = liveObjects.find(
      (candidate) => candidate.id === target.focusObjectId
    );
    if (!object) {
      throw new RangeError("Focus viewpoint references an absent live object");
    }
    camera = frameStudentCanvasObject(
      { zoom: target.zoom, offsetX: 0, offsetY: 0 },
      object.position,
      width,
      height
    );
  }
  return {
    viewpointId: target.id,
    kind: target.kind,
    title: target.title,
    description: target.description,
    focusObjectId: target.focusObjectId,
    camera,
  };
}
