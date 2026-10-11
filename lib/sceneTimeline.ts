import type { EasingType } from "@/lib/easing";
import type { EditableScene } from "@/lib/sceneEditor";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * T17 transforms a fixed set of scene objects over time.
 * Individual dots are not created, deleted, or reassigned to other objects.
 * Shape changes and cross-object particle morphing are future milestones.
 */
export interface SceneKeyframe {
  readonly timeMs: number;
  readonly position: ObjectPosition;
  readonly scale: number;
  /** Rotation is in radians. Signed turns are preserved without wrapping. */
  readonly rotation: number;
  /** Easing of the outgoing segment, applied from this frame to the next. */
  readonly easing: EasingType;
}

export interface SceneAnimationTrack {
  readonly objectId: string;
  /** Sorted by time, unique per timestamp. */
  readonly keyframes: readonly SceneKeyframe[];
}

export interface SceneTimeline {
  readonly durationMs: number;
  readonly tracks: readonly SceneAnimationTrack[];
}

/** Construct an empty, validated fixed-duration timeline. */
export function createSceneTimeline(durationMs: number): SceneTimeline {
  void durationMs;
  throw new Error("T17 timeline creation implementation pending");
}

/**
 * Record the object's entire current pose at a timestamp.
 * Add or replace one keyframe without modifying the original scene/timeline.
 */
export function setSceneKeyframe(
  timeline: SceneTimeline,
  editor: EditableScene,
  objectId: string,
  timeMs: number,
  easing: EasingType = "linear"
): SceneTimeline {
  void timeline;
  void editor;
  void objectId;
  void timeMs;
  void easing;
  throw new Error("T17 keyframe recording implementation pending");
}

/** Remove one keyframe, dropping its track if it becomes empty. */
export function removeSceneKeyframe(
  timeline: SceneTimeline,
  objectId: string,
  timeMs: number
): SceneTimeline {
  void timeline;
  void objectId;
  void timeMs;
  throw new Error("T17 keyframe removal implementation pending");
}

/**
 * Deterministically sample a scene at an absolute timeline timestamp.
 * Between frames, interpolate position/scale/rotation using outgoing easing.
 * Before/after a track's keys, hold its first/last pose.
 */
export function sampleSceneTimeline(
  timeline: SceneTimeline,
  scene: MultiObjectScene,
  timeMs: number
): MultiObjectScene {
  void timeline;
  void scene;
  void timeMs;
  throw new Error("T17 timeline sampling implementation pending");
}

/**
 * Seek a live editable scene to the sampled geometry without reallocating
 * dot identities, changing ownership, or changing non-animated objects.
 * Both x/y and targetX/targetY land on the exact sampled geometry.
 */
export function seekSceneTimeline(
  editor: EditableScene,
  timeline: SceneTimeline,
  timeMs: number,
  width: number,
  height: number
): EditableScene {
  void editor;
  void timeline;
  void timeMs;
  void width;
  void height;
  throw new Error("T17 timeline seek implementation pending");
}
