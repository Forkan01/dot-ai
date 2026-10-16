import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { VisualObject } from "@/lib/visualObjects";
import type { StudentExploreLessonObject } from "@/lib/studentExploreLearning";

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

/** T25-B1 RED-only stub. No scene or selected properties are yet projected. */
export function createStudentSceneFollowUpContext(
  objects: readonly VisualObject[],
  selectedId: string | null,
  properties: PreviewObjectProperties | null
): StudentSceneFollowUpContext {
  void objects; void selectedId; void properties;
  return {
    contextKey: "",
    sceneObjectIds: [],
    selected: null,
    properties: null,
  };
}

/** T25-B1 RED-only stub. Real offline supported answers are not ready. */
export function answerStudentSceneFollowUp(
  context: StudentSceneFollowUpContext,
  rawQuestion: string
): StudentSceneFollowUpResult {
  void context; void rawQuestion;
  return {
    status: "unsupported",
    question: "",
    answer: "Offline follow-up not yet implemented.",
    selectedObjectId: null,
    contextKey: "",
  };
}

/** T25-B1 RED-only stub. Stale context validation is not implemented. */
export function isStudentSceneFollowUpCurrent(
  result: StudentSceneFollowUpResult,
  current: StudentSceneFollowUpContext
): boolean {
  void result; void current;
  return true;
}
