import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";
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

/** E2-A deliberately RED: validate and detach an authored view set in GREEN. */
export function createExploreViewpointSet(
  value: ExploreViewpointSetV1,
  lesson: ExploreLessonV1
): ExploreViewpointSetV1 {
  void value;
  void lesson;
  return { format: "dot-explore-viewpoints", version: 1, lessonId: "", views: [] };
}

/** E2-A deliberately RED: no camera/scene transition is implemented yet. */
export function createExploreViewpointPreview(
  value: ExploreViewpointSetV1,
  lesson: ExploreLessonV1,
  liveObjects: readonly VisualObject[],
  viewpointId: string,
  width: number,
  height: number
): ExploreViewpointPreview {
  void value;
  void lesson;
  void liveObjects;
  void viewpointId;
  void width;
  void height;
  return {
    viewpointId: "",
    kind: "overview",
    title: "",
    description: "",
    focusObjectId: null,
    camera: { zoom: 1, offsetX: 0, offsetY: 0 },
  };
}
