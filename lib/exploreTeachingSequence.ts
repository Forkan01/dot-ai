import {
  createExploreLesson,
  type ExploreLessonV1,
} from "@/lib/exploreLessonContract";
import {
  createExploreViewpointSet,
  createExploreViewpointPreview,
  type ExploreViewpointSetV1,
} from "@/lib/exploreViewpointContract";
import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";
import type { VisualObject } from "@/lib/visualObjects";

/** E2-C2: detached, offline-authored teaching over existing E1/E2 data. */
export interface ExploreTeachingStepV1 {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
}

export interface ExploreTeachingSequenceV1 {
  readonly format: "dot-explore-teaching-sequence";
  readonly version: 1;
  readonly lessonId: string;
  readonly steps: readonly ExploreTeachingStepV1[];
}

export interface ExploreTeachingStepPreview {
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
  readonly role: string | null;
  readonly explanation: string | null;
  readonly question: string | null;
  readonly camera: StudentCanvasViewport;
}

const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const MARKUP = /<[^>]*>/;
const SEQUENCE_KEYS = ["format", "version", "lessonId", "steps"] as const;
const STEP_KEYS = ["id", "title", "summary", "viewpointId", "objectId"] as const;

function record(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError(label + " must be a plain object");
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>, expected: readonly string[], label: string
): void {
  if (Object.keys(value).length !== expected.length ||
      Object.keys(value).some((key) => !expected.includes(key))) {
    throw new RangeError(label + " contains missing or unsupported fields");
  }
}

function identifier(input: unknown, label: string): string {
  if (typeof input !== "string" || !SAFE_ID.test(input)) {
    throw new RangeError(label + " must be a safe identifier");
  }
  return input;
}

function plainText(input: unknown, label: string, maxLength: number): string {
  if (typeof input !== "string" || !input.trim() ||
      input.length > maxLength || CONTROL.test(input) || MARKUP.test(input)) {
    throw new RangeError(label + " must be bounded, nonblank plain text");
  }
  return input;
}

/** Validate the separate sequence without changing an accepted Explore lesson. */
export function createExploreTeachingSequence(
  value: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1
): ExploreTeachingSequenceV1 {
  const validatedLesson = createExploreLesson(lesson);
  const validatedViews = createExploreViewpointSet(viewpoints, validatedLesson);
  const source = record(value, "Explore teaching sequence");
  exactKeys(source, SEQUENCE_KEYS, "Explore teaching sequence");
  if (source.format !== "dot-explore-teaching-sequence" || source.version !== 1) {
    throw new RangeError("Unsupported Explore teaching sequence format/version");
  }
  const lessonId = identifier(source.lessonId, "Teaching lesson ID");
  if (lessonId !== validatedLesson.id || lessonId !== validatedViews.lessonId) {
    throw new RangeError("Teaching sequence belongs to another Explore lesson");
  }
  if (!Array.isArray(source.steps) ||
      source.steps.length < 2 || source.steps.length > 8) {
    throw new RangeError("Teaching sequence requires 2–8 ordered steps");
  }

  const viewById = new Map(validatedViews.views.map((view) => [view.id, view]));
  const teachingIds = new Set(validatedLesson.teaching.map((item) => item.objectId));
  const seen = new Set<string>();
  const steps: ExploreTeachingStepV1[] = source.steps.map((raw: unknown, index) => {
    const item = record(raw, "Teaching step");
    exactKeys(item, STEP_KEYS, "Teaching step");
    const id = identifier(item.id, "Teaching step ID");
    if (seen.has(id)) {
      throw new RangeError("Duplicate teaching step ID");
    }
    seen.add(id);
    const title = plainText(item.title, "Teaching step title", 120);
    const summary = plainText(item.summary, "Teaching step summary", 300);
    const viewpointId = identifier(item.viewpointId, "Teaching viewpoint ID");
    const view = viewById.get(viewpointId);
    if (!view) {
      throw new RangeError("Teaching step requires a known viewpoint");
    }

    let objectId: string | null = null;
    if (index === 0) {
      if (item.objectId !== null || view.kind !== "overview" ||
          view.focusObjectId !== null || view.zoom !== 1) {
        throw new RangeError("First teaching step must be a scene overview");
      }
    } else {
      objectId = identifier(item.objectId, "Teaching object ID");
      if (!teachingIds.has(objectId) ||
          (view.kind === "focus" && view.focusObjectId !== objectId)) {
        throw new RangeError("Teaching step must refer to a real aligned object");
      }
    }
    return { id, title, summary, viewpointId, objectId };
  });
  return {
    format: "dot-explore-teaching-sequence",
    version: 1,
    lessonId,
    steps,
  };
}

/**
 * Pure teaching preview. The E2-A validated viewpoint computes the camera
 * from *live* object coordinates; this function never schedules frames,
 * selects an object or edits DOT particles/geometry/Undo state.
 */
export function createExploreTeachingStepPreview(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreTeachingStepPreview {
  const validated = createExploreTeachingSequence(sequence, lesson, viewpoints);
  if (typeof stepIndex !== "number" || !Number.isSafeInteger(stepIndex) ||
      stepIndex < 0 || stepIndex >= validated.steps.length) {
    throw new RangeError("Teaching step index is out of bounds");
  }
  const step = validated.steps[stepIndex];
  const cameraPreview = createExploreViewpointPreview(
    viewpoints, lesson, liveObjects, step.viewpointId, width, height
  );
  const metadata = step.objectId === null
    ? null
    : lesson.teaching.find((entry) => entry.objectId === step.objectId) ?? null;
  if (step.objectId !== null && metadata === null) {
    throw new RangeError("Teaching metadata unavailable for selected step");
  }
  return {
    stepIndex,
    stepCount: validated.steps.length,
    id: step.id,
    title: step.title,
    summary: step.summary,
    viewpointId: step.viewpointId,
    objectId: step.objectId,
    role: metadata?.role ?? null,
    explanation: metadata?.explanation ?? null,
    question: metadata?.question ?? null,
    camera: cameraPreview.camera,
  };
}
