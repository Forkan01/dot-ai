import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { ShapeType } from "@/lib/dotEngine";
import type { VisualObject } from "@/lib/visualObjects";

/** A learner-facing view over real, stable DOT scene object IDs. */
export interface StudentExploreLessonObject {
  readonly id: string;
  readonly label: string;
  readonly shape: ShapeType;
  readonly selected: boolean;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}

export interface StudentExploreLessonState {
  readonly objects: readonly StudentExploreLessonObject[];
  readonly selected: StudentExploreLessonObject | null;
  readonly properties: PreviewObjectProperties | null;
  readonly heading: string;
}

/**
 * T25-A2-A RED placeholder: don't infer scene identities, coordinates
 * or educational meaning without implementation and local verification.
 */
export function createStudentExploreLessonState(
  objects: readonly VisualObject[],
  selectedId: string | null,
  selectedProperties: PreviewObjectProperties | null
): StudentExploreLessonState {
  void objects;
  void selectedId;
  void selectedProperties;
  return {
    objects: [],
    selected: null,
    properties: null,
    heading: "Explore the scene",
  };
}
