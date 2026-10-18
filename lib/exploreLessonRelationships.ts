import {
  createExploreLesson,
  createExploreLessonTeachingState,
  type ExploreLessonRelationKindV1,
  type ExploreLessonV1,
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

/**
 * Project validated authored relationships over the actual live scene.
 * This does not draw connections, apply a move or claim physical effects.
 * Only selection changes can be requested by the student UI.
 */
export function createExploreRelationshipView(
  lesson: ExploreLessonV1,
  liveSceneObjects: readonly VisualObject[],
  selectedId: string | null
): ExploreRelationshipView {
  // Canonicalize untrusted lesson data before using authored relation records.
  const validated = createExploreLesson(lesson);
  // Delegate live scene identity, order, labels and geometry checks to E1-A.
  // Live positions, scales and rotations may legitimately change after edits.
  const teaching = createExploreLessonTeachingState(
    validated, liveSceneObjects, selectedId, null
  );

  const selected = teaching.selected;
  if (!selected) {
    return { selectedObjectId: null, selectedObjectLabel: null, items: [] };
  }

  const realObjects = new Map(
    teaching.objects.map((object) => [object.id, object] as const)
  );

  // Keep authored order. Direction describes relation metadata, not motion.
  const items: ExploreRelatedObject[] = validated.relations
    .filter((relation) =>
      relation.from === selected.id || relation.to === selected.id
    )
    .map((relation): ExploreRelatedObject => {
      const outgoing = relation.from === selected.id;
      const relatedObjectId = outgoing ? relation.to : relation.from;
      const related = realObjects.get(relatedObjectId);
      if (!related) {
        throw new RangeError("Explore relationship references an unknown live object");
      }
      return {
        id: relation.id,
        kind: relation.kind,
        direction: outgoing ? "outgoing" : "incoming",
        relatedObjectId,
        relatedObjectLabel: related.label,
        description: relation.description,
      };
    });

  return {
    selectedObjectId: selected.id,
    selectedObjectLabel: selected.label,
    items,
  };
}
