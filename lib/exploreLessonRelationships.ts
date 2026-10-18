import type {
  ExploreLessonRelationKindV1,
  ExploreLessonV1,
} from "@/lib/exploreLessonContract";
import type { VisualObject } from "@/lib/visualObjects";

export interface ExploreRelatedObject {
  readonly id: string;
  readonly kind: ExploreLessonRelationKindV1;
  readonly direction: "outgoing" | "incoming";
  readonly relatedObjectId: string;
  readonly relatedObjectLabel: string;
  readonly description: string;
}

export interface ExploreRelationshipView {
  readonly selectedObjectId: string | null;
  readonly selectedObjectLabel: string | null;
  readonly items: readonly ExploreRelatedObject[];
}

/** E1-C intentionally RED — relationship projector is not implemented yet. */
export function createExploreRelationshipView(
  lesson: ExploreLessonV1,
  liveSceneObjects: readonly VisualObject[],
  selectedId: string | null
): ExploreRelationshipView {
  void lesson;
  void liveSceneObjects;
  void selectedId;
  return { selectedObjectId: null, selectedObjectLabel: null, items: [] };
}
