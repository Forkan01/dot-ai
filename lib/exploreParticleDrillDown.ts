import type { CanvasPoint } from "@/lib/objectInteraction";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { SceneDotGroup } from "@/lib/multiObjectScenes";
import type { VisualObject } from "@/lib/visualObjects";

/** E3-D RED placeholder. Canonical particles remain untouched. */
export interface ExploreParticleDrillDownCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly tolerancePx: 12;
  readonly maxDots: 8192;
}

export interface ExploreParticleSnapshotV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dotId: number;
  readonly x: number;
  readonly y: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly radius: number;
  readonly opacity: number;
  readonly groupDotCount: number;
}

/** Pure authored cue. Intentionally inert until locally verified RED. */
export function createExploreParticleDrillDownCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreParticleDrillDownCueV1 | null {
  void sequence;
  void lesson;
  void viewpoints;
  void liveObjects;
  void stepIndex;
  void width;
  void height;
  throw new RangeError("E3-D RED placeholder: guided drill-down cue not implemented");
}

/** Pure pointer picker. Intentionally inert until locally verified RED. */
export function pickExploreLiveParticle(
  cue: ExploreParticleDrillDownCueV1,
  object: VisualObject,
  group: SceneDotGroup,
  point: CanvasPoint,
  width: number,
  height: number,
  cameraZoom: number
): ExploreParticleSnapshotV1 | null {
  void cue;
  void object;
  void group;
  void point;
  void width;
  void height;
  void cameraZoom;
  throw new RangeError("E3-D RED placeholder: real live DOT picking not implemented");
}
