import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { SolarSystemPreview } from "@/lib/solarSystemPreview";
import type { VisualObject } from "@/lib/visualObjects";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { StudentExploreLessonState } from "@/lib/studentExploreLearning";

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

/** Intentionally RED: this is not yet a validated educational scene. */
export function createExploreLesson(lesson: ExploreLessonV1): ExploreLessonV1 {
  void lesson;
  throw new RangeError("E1-A RED — lesson contract is not implemented");
}

/** Intentionally RED: scene-to-DOT-particle mapping is not implemented. */
export function createExploreLessonPreview(
  lesson: ExploreLessonV1, width: number, height: number
): SolarSystemPreview {
  void lesson; void width; void height;
  throw new RangeError("E1-A RED — lesson preview is not implemented");
}

/** Intentionally RED: authored teaching must not be guessed or fabricated. */
export function createExploreLessonTeachingState(
  lesson: ExploreLessonV1,
  sceneObjects: readonly VisualObject[],
  selectedId: string | null,
  liveProperties: PreviewObjectProperties | null
): StudentExploreLessonState {
  void lesson; void sceneObjects; void selectedId; void liveProperties;
  throw new RangeError("E1-A RED — teaching projection is not implemented");
}
