import { applyEasing, type EasingType } from "@/lib/easing";
import { createMultiObjectScene, type MultiObjectScene, type SceneDotGroup } from "@/lib/multiObjectScenes";
import type { EditableScene } from "@/lib/sceneEditor";
import {
  createVisualObjectTargets,
  updateVisualObject,
  type ObjectPosition,
  type VisualObject,
} from "@/lib/visualObjects";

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

const EASINGS: readonly EasingType[] = [
  "linear", "ease-in", "ease-out", "ease-in-out",
];

function assertDuration(durationMs: number): void {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError("Timeline duration must be finite and positive");
  }
}

function assertTime(timeMs: number, durationMs: number): void {
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs) ||
      timeMs < 0 || timeMs > durationMs) {
    throw new RangeError("Keyframe time must fit the timeline duration");
  }
}

function assertEasing(easing: EasingType): void {
  if (!EASINGS.includes(easing)) {
    throw new RangeError("Unsupported keyframe easing type");
  }
}

/** Validate a keyframe before it can influence a sampled scene or timeline. */
function validateKeyframe(frame: SceneKeyframe, durationMs: number): void {
  if (!frame || typeof frame !== "object" || Array.isArray(frame)) {
    throw new RangeError("A keyframe must be a valid object");
  }
  assertTime(frame.timeMs, durationMs);
  assertEasing(frame.easing);
  if (!frame.position || typeof frame.position !== "object" ||
      typeof frame.position.x !== "number" || !Number.isFinite(frame.position.x) ||
      typeof frame.position.y !== "number" || !Number.isFinite(frame.position.y) ||
      typeof frame.scale !== "number" || !Number.isFinite(frame.scale) ||
      frame.scale <= 0 ||
      typeof frame.rotation !== "number" || !Number.isFinite(frame.rotation)) {
    throw new RangeError("Invalid keyframe position, scale or rotation");
  }
}

/**
 * Reject malformed or stale tracks before computing any object or particle
 * state. The optional scene check makes missing object IDs fail atomically.
 */
function validateTimeline(
  timeline: SceneTimeline,
  scene?: MultiObjectScene
): void {
  if (!timeline || typeof timeline !== "object") {
    throw new RangeError("Timeline must be an object");
  }
  assertDuration(timeline.durationMs);
  if (!Array.isArray(timeline.tracks)) {
    throw new RangeError("Timeline tracks must be an array");
  }

  const ids = scene
    ? new Set(createMultiObjectScene(scene).objects.map((object) => object.id))
    : null;
  const seen = new Set<string>();

  for (const track of timeline.tracks) {
    if (!track || typeof track !== "object" ||
        typeof track.objectId !== "string" || track.objectId.trim() === "" ||
        seen.has(track.objectId) || (ids !== null && !ids.has(track.objectId)) ||
        !Array.isArray(track.keyframes) || track.keyframes.length === 0) {
      throw new RangeError("Invalid, duplicate or orphaned animation track");
    }
    seen.add(track.objectId);

    let previousTime = -Infinity;
    for (const frame of track.keyframes) {
      validateKeyframe(frame, timeline.durationMs);
      if (frame.timeMs <= previousTime) {
        throw new RangeError("Keyframes must have strictly increasing timestamps");
      }
      previousTime = frame.timeMs;
    }
  }
}

function poseAt(
  frames: readonly SceneKeyframe[],
  timeMs: number
): Pick<VisualObject, "position" | "scale" | "rotation"> {
  const first = frames[0];
  const last = frames[frames.length - 1];
  if (timeMs <= first.timeMs) return first;
  if (timeMs >= last.timeMs) return last;

  // A track's timestamp order is validated before reaching this function.
  for (let index = 1; index < frames.length; index++) {
    const end = frames[index];
    if (timeMs > end.timeMs) continue;
    const start = frames[index - 1];
    const progress = (timeMs - start.timeMs) / (end.timeMs - start.timeMs);
    const eased = applyEasing(progress, start.easing);
    const lerp = (a: number, b: number) => a + (b - a) * eased;
    return {
      position: {
        x: lerp(start.position.x, end.position.x),
        y: lerp(start.position.y, end.position.y),
      },
      scale: lerp(start.scale, end.scale),
      // The signed difference is intentional; 0→4π must make two turns.
      rotation: lerp(start.rotation, end.rotation),
    };
  }
  return last;
}

/** Construct an empty, validated fixed-duration timeline. */
export function createSceneTimeline(durationMs: number): SceneTimeline {
  assertDuration(durationMs);
  return { durationMs, tracks: [] };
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
  validateTimeline(timeline, editor.scene);
  assertTime(timeMs, timeline.durationMs);
  assertEasing(easing);
  const object = editor.scene.objects.find((item) => item.id === objectId);
  if (!object) {
    throw new RangeError("Cannot record a keyframe for a missing object");
  }

  const frame: SceneKeyframe = {
    timeMs,
    position: { x: object.position.x, y: object.position.y },
    scale: object.scale,
    rotation: object.rotation,
    easing,
  };
  validateKeyframe(frame, timeline.durationMs);

  const current = timeline.tracks.find((track) => track.objectId === objectId);
  if (!current) {
    return {
      durationMs: timeline.durationMs,
      tracks: [...timeline.tracks, { objectId, keyframes: [frame] }],
    };
  }

  const keyframes = [
    ...current.keyframes.filter((key) => key.timeMs !== timeMs),
    frame,
  ].sort((left, right) => left.timeMs - right.timeMs);
  return {
    durationMs: timeline.durationMs,
    tracks: timeline.tracks.map((track) => track.objectId === objectId
      ? { objectId, keyframes }
      : track),
  };
}

/** Remove one keyframe, dropping its track if it becomes empty. */
export function removeSceneKeyframe(
  timeline: SceneTimeline,
  objectId: string,
  timeMs: number
): SceneTimeline {
  validateTimeline(timeline);
  assertTime(timeMs, timeline.durationMs);
  const target = timeline.tracks.find((track) => track.objectId === objectId);
  if (!target || !target.keyframes.some((frame) => frame.timeMs === timeMs)) {
    throw new RangeError("Cannot remove a keyframe that does not exist");
  }

  const remaining = target.keyframes.filter((frame) => frame.timeMs !== timeMs);
  return {
    durationMs: timeline.durationMs,
    tracks: timeline.tracks.flatMap((track) => {
      if (track.objectId !== objectId) return [track];
      return remaining.length > 0 ? [{ objectId, keyframes: remaining }] : [];
    }),
  };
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
  validateTimeline(timeline, scene);
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs)) {
    throw new RangeError("Timeline sample time must be finite");
  }
  const clamped = Math.max(0, Math.min(timeMs, timeline.durationMs));
  if (timeline.tracks.length === 0) {
    // Even an empty timeline validates the semantic scene.
    return createMultiObjectScene(scene);
  }

  const tracks = new Map(timeline.tracks.map((track) => [track.objectId, track]));
  return createMultiObjectScene({
    id: scene.id,
    name: scene.name,
    objects: scene.objects.map((object) => {
      const track = tracks.get(object.id);
      return track
        ? updateVisualObject(object, poseAt(track.keyframes, clamped))
        : object;
    }),
  });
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
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Timeline canvas dimensions must be finite and positive");
  }

  // Sample and validate every track before allocating or changing any particle.
  const scene = sampleSceneTimeline(timeline, editor.scene, timeMs);
  if (!Array.isArray(editor.groups) ||
      editor.groups.length !== scene.objects.length) {
    throw new RangeError("Every animated object needs one particle group");
  }

  const groupMap = new Map<string, SceneDotGroup>();
  const dotIds = new Set<number>();
  for (const group of editor.groups) {
    if (!group || typeof group.objectId !== "string" ||
        groupMap.has(group.objectId) || !Array.isArray(group.dots)) {
      throw new RangeError("Invalid or duplicate timeline particle group");
    }
    groupMap.set(group.objectId, group);
    for (const dot of group.dots) {
      if (!dot || !Number.isSafeInteger(dot.id) || dot.id < 0 ||
          dotIds.has(dot.id) || dot.id >= editor.nextDotId ||
          !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
          !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
          !Number.isFinite(dot.radius) || dot.radius < 0 ||
          !Number.isFinite(dot.opacity) || dot.opacity < 0 || dot.opacity > 1) {
        throw new RangeError("Invalid or duplicated timeline particle");
      }
      dotIds.add(dot.id);
    }
  }

  const animatedIds = new Set(timeline.tracks.map((track) => track.objectId));
  const groups = scene.objects.map((object) => {
    const original = groupMap.get(object.id);
    if (!original) {
      throw new RangeError("Missing particle group for timeline object");
    }
    if (!animatedIds.has(object.id)) return original;

    const targets = createVisualObjectTargets(
      object, original.dots.length, width, height
    );
    return {
      objectId: object.id,
      dots: original.dots.map((dot, index) => ({
        ...dot,
        x: targets[index].x,
        y: targets[index].y,
        targetX: targets[index].x,
        targetY: targets[index].y,
      })),
    };
  });

  return {
    scene,
    groups,
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
  };
}
