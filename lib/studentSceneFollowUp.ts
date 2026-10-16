import type { PreviewObjectProperties } from "@/lib/objectProperties";
import {
  createStudentExploreLessonState,
  type StudentExploreLessonObject,
} from "@/lib/studentExploreLearning";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";

export interface StudentSceneFollowUpContext {
  readonly contextKey: string;
  readonly sceneObjectIds: readonly string[];
  readonly selected: StudentExploreLessonObject | null;
  readonly properties: PreviewObjectProperties | null;
}

export type StudentSceneFollowUpStatus =
  | "answered"
  | "unsupported"
  | "selection-required"
  | "properties-unavailable";

export interface StudentSceneFollowUpResult {
  readonly status: StudentSceneFollowUpStatus;
  readonly question: string;
  readonly answer: string;
  readonly selectedObjectId: string | null;
  readonly contextKey: string;
}

const MAX_QUESTION_LENGTH = 200;
const MAX_CONTEXT_KEY_LENGTH = 100_000;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

type SupportedQuestion = "identity" | "location" | "observation";

const SUPPORTED_QUESTIONS: Readonly<Record<string, SupportedQuestion>> = {
  "what is this object": "identity",
  "what is selected": "identity",
  "what is the selected object": "identity",
  "where is it": "location",
  "where is this object": "location",
  "where is the selected object": "location",
  "what should i notice": "observation",
  "what should i look at": "observation",
  "what can i observe": "observation",
};

/**
 * Ground the scene fingerprint in validated canonical object snapshots, not
 * a camera position or DOM state. A moved object or newly published selected
 * property snapshot invalidates any earlier answer on the next React render.
 */
export function createStudentSceneFollowUpContext(
  objects: readonly VisualObject[],
  selectedId: string | null,
  properties: PreviewObjectProperties | null
): StudentSceneFollowUpContext {
  if (!Array.isArray(objects)) {
    throw new RangeError("A scene object array is required");
  }
  // Validate element types, IDs, duplicates and any published properties
  // before cloning canonical DOT geometry for the stable scene fingerprint.
  const lesson = createStudentExploreLessonState(
    objects, selectedId, properties
  );
  const validated = objects.map((object) => createVisualObject(object));
  const currentSelection = lesson.selected?.id ?? null;
  const live = lesson.properties;
  return {
    contextKey: JSON.stringify({
      objects: validated,
      selectedId: currentSelection,
      properties: live,
    }),
    sceneObjectIds: lesson.objects.map((object) => object.id),
    selected: lesson.selected ? { ...lesson.selected } : null,
    properties: live ? { ...live } : null,
  };
}

/** Defensively reject mismatched or altered context snapshots. */
function requireContext(
  context: StudentSceneFollowUpContext
): StudentSceneFollowUpContext {
  if (!context || typeof context !== "object" ||
      Array.isArray(context) ||
      typeof context.contextKey !== "string" ||
      !context.contextKey || context.contextKey.length > MAX_CONTEXT_KEY_LENGTH ||
      !Array.isArray(context.sceneObjectIds)) {
    throw new RangeError("Invalid contextual follow-up scene");
  }

  try {
    const snapshot: unknown = JSON.parse(context.contextKey);
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
      throw new RangeError("Invalid follow-up snapshot");
    }
    const input = snapshot as Record<string, unknown>;
    const rebuilt = createStudentSceneFollowUpContext(
      input.objects as VisualObject[],
      input.selectedId as string | null,
      input.properties as PreviewObjectProperties | null
    );
    if (rebuilt.contextKey !== context.contextKey ||
        JSON.stringify(rebuilt.sceneObjectIds) !== JSON.stringify(context.sceneObjectIds) ||
        JSON.stringify(rebuilt.selected) !== JSON.stringify(context.selected) ||
        JSON.stringify(rebuilt.properties) !== JSON.stringify(context.properties)) {
      throw new RangeError("Follow-up context no longer matches its scene");
    }
    return rebuilt;
  } catch {
    throw new RangeError("Invalid or inconsistent contextual follow-up scene");
  }
}

function normalizeQuestion(rawQuestion: string): {
  readonly question: string;
  readonly intent: SupportedQuestion | null;
} {
  if (typeof rawQuestion !== "string" ||
      rawQuestion.length > MAX_QUESTION_LENGTH ||
      CONTROL_CHARS.test(rawQuestion)) {
    throw new RangeError("Question must be plain text of at most 200 characters");
  }
  const question = rawQuestion.trim();
  if (!question) {
    throw new RangeError("Question cannot be blank");
  }
  const normalized = question.toLowerCase().replace(/[?!.]+$/g, "").trim();
  return {
    question,
    intent: SUPPORTED_QUESTIONS[normalized] ?? null,
  };
}

/**
 * This is deliberately not arbitrary AI Q&A. Supported questions are answered
 * from the selected object and its live (optional) published canvas properties.
 * Unsupported science topics decline explicitly. No fetch, generated scene
 * edits, default positions, timers or secrets are involved.
 */
export function answerStudentSceneFollowUp(
  context: StudentSceneFollowUpContext,
  rawQuestion: string
): StudentSceneFollowUpResult {
  const validated = requireContext(context);
  const { question, intent } = normalizeQuestion(rawQuestion);
  const selected = validated.selected;
  let status: StudentSceneFollowUpStatus;
  let answer: string;

  if (!intent) {
    status = "unsupported";
    answer = "This offline scene assistant supports only: What is this object?, Where is it?, or What should I notice? Please select an object for scene-specific answers.";
  } else if (!selected) {
    status = "selection-required";
    answer = "Select a DOT scene object, such as Sun or Earth, before asking about it.";
  } else if (intent === "identity") {
    status = "answered";
    answer = selected.label + " — " + selected.role + ". " + selected.explanation;
  } else if (intent === "location") {
    if (!validated.properties) {
      status = "properties-unavailable";
      answer = "Waiting for current DOT canvas coordinates for " + selected.label + ". Select the object on the live canvas to publish its properties.";
    } else {
      status = "answered";
      answer = selected.label + " has DOT canvas coordinates (normalized 0–1): X " +
        validated.properties.x.toFixed(3) + ", Y " +
        validated.properties.y.toFixed(3) +
        ". These are visual scene positions, not physical distances.";
    }
  } else {
    status = "answered";
    answer = "Notice this: " + selected.question +
      " This is an observation prompt about the DOT illustration, not a physics prediction.";
  }

  return {
    status, question, answer,
    selectedObjectId: selected?.id ?? null,
    contextKey: validated.contextKey,
  };
}

/**
 * Used during render to suppress prior answers after selection, geometry or
 * live coordinates change. Recomputing the deterministic answer also detects
 * altered response fields, instead of trusting a stored context key alone.
 */
export function isStudentSceneFollowUpCurrent(
  result: StudentSceneFollowUpResult,
  current: StudentSceneFollowUpContext
): boolean {
  if (!result || typeof result !== "object" || Array.isArray(result) ||
      typeof result.question !== "string" ||
      typeof result.answer !== "string") return false;
  try {
    const validated = requireContext(current);
    if (result.contextKey !== validated.contextKey ||
        result.selectedObjectId !== (validated.selected?.id ?? null)) {
      return false;
    }
    const answer = answerStudentSceneFollowUp(validated, result.question);
    return result.status === answer.status &&
      result.answer === answer.answer &&
      result.question === answer.question;
  } catch {
    return false;
  }
}
