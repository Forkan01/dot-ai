import type { EditableScene } from "@/lib/sceneEditor";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import {
  createSceneTimeline,
  sampleSceneTimeline,
  seekSceneTimeline,
  setSceneKeyframe,
  type SceneTimeline,
} from "@/lib/sceneTimeline";

/**
 * T18 composes immutable, named clips from T17 timeline ranges.
 *
 * A clip remaps one source interval onto one output interval, animating only
 * its explicitly listed object IDs. Clips on separate objects may overlap;
 * clips sharing an object must not overlap. A gap holds the previous pose.
 *
 * Scene objects, draw order, particle ownership and dot IDs never change.
 */
export interface SequenceClip {
  readonly id: string;
  readonly label: string;
  /** Absolute position on the sequence playhead, in milliseconds. */
  readonly startMs: number;
  /** Output duration; the sequence re-times source frames into this window. */
  readonly durationMs: number;
  /** Offset into the existing T17 scene timeline, in milliseconds. */
  readonly sourceStartMs: number;
  /** Number of source milliseconds consumed by this clip. */
  readonly sourceDurationMs: number;
  /** Must be present as animated tracks in the source timeline. */
  readonly objectIds: readonly string[];
}

export interface SceneSequence {
  readonly durationMs: number;
  /** Chronological by startMs; stable insertion order for same-time clips. */
  readonly clips: readonly SequenceClip[];
}

const MAX_SEQUENCE_CLIPS = 512;

function assertPositiveFinite(value: number, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} must be finite and positive`);
  }
}

function assertNonnegativeFinite(value: number, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and nonnegative`);
  }
}

function assertName(value: string, label: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new RangeError(`${label} must be a non-empty string`);
  }
}

/** Ensure the top-level structure is safe even for operations without a scene. */
function assertStructure(sequence: SceneSequence): void {
  if (sequence === null || typeof sequence !== "object" ||
      Array.isArray(sequence)) {
    throw new RangeError("Scene sequence must be an object");
  }
  assertPositiveFinite(sequence.durationMs, "Sequence duration");
  if (!Array.isArray(sequence.clips) ||
      sequence.clips.length > MAX_SEQUENCE_CLIPS) {
    throw new RangeError("Invalid sequence clip collection");
  }
}

function copyClip(clip: SequenceClip): SequenceClip {
  return {
    id: clip.id,
    label: clip.label,
    startMs: clip.startMs,
    durationMs: clip.durationMs,
    sourceStartMs: clip.sourceStartMs,
    sourceDurationMs: clip.sourceDurationMs,
    objectIds: [...clip.objectIds],
  };
}

/** A shared validator for adds, updates, samples and seeks. No side effects. */
function validateSequence(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  scene: MultiObjectScene
): void {
  assertStructure(sequence);

  // Delegate validation of source track timestamps, poses, IDs and easing to
  // T17. Corrupt source timelines must not produce partially sampled scenes.
  const source = sampleSceneTimeline(timeline, scene, 0);
  const objectIds = new Set(source.objects.map((object) => object.id));
  const animatedIds = new Set(timeline.tracks.map((track) => track.objectId));
  const clipIds = new Set<string>();
  const occupied = new Map<string, number>();
  let previousStart = -Infinity;

  for (const clip of sequence.clips) {
    if (clip === null || typeof clip !== "object" || Array.isArray(clip)) {
      throw new RangeError("Sequence clip must be an object");
    }
    assertName(clip.id, "Clip ID");
    assertName(clip.label, "Clip label");
    if (clipIds.has(clip.id)) {
      throw new RangeError("Sequence clip IDs must be unique");
    }
    clipIds.add(clip.id);

    assertNonnegativeFinite(clip.startMs, "Clip start");
    assertPositiveFinite(clip.durationMs, "Clip duration");
    assertNonnegativeFinite(clip.sourceStartMs, "Clip source start");
    assertPositiveFinite(clip.sourceDurationMs, "Clip source duration");

    if (clip.startMs < previousStart) {
      throw new RangeError("Sequence clips must be ordered by start time");
    }
    previousStart = clip.startMs;

    // Subtractions avoid creating an overflowing sum on extreme finite input.
    if (clip.startMs > sequence.durationMs ||
        clip.durationMs > sequence.durationMs - clip.startMs ||
        clip.sourceStartMs > timeline.durationMs ||
        clip.sourceDurationMs > timeline.durationMs - clip.sourceStartMs) {
      throw new RangeError("Clip interval exceeds sequence or source timeline");
    }

    if (!Array.isArray(clip.objectIds) || clip.objectIds.length === 0) {
      throw new RangeError("A clip must animate at least one object");
    }
    const ownObjects = new Set<string>();
    for (const id of clip.objectIds) {
      if (typeof id !== "string" || !objectIds.has(id) ||
          !animatedIds.has(id) || ownObjects.has(id)) {
        throw new RangeError("Clip refers to a missing, duplicate or unanimated object");
      }
      ownObjects.add(id);

      const occupiedUntil = occupied.get(id);
      if (occupiedUntil !== undefined && clip.startMs < occupiedUntil) {
        throw new RangeError("Clips animating the same object cannot overlap");
      }
      occupied.set(id, clip.startMs + clip.durationMs);
    }
  }
}

function validatedSortedClips(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  scene: MultiObjectScene,
  clips: readonly SequenceClip[]
): SceneSequence {
  // Array.prototype.sort is stable, retaining order of simultaneous clips.
  const candidate: SceneSequence = {
    durationMs: sequence.durationMs,
    clips: [...clips].sort((left, right) => left.startMs - right.startMs),
  };
  validateSequence(candidate, timeline, scene);
  return candidate;
}

/** Create an empty ordered sequence with a finite, positive duration. */
export function createSceneSequence(durationMs: number): SceneSequence {
  assertPositiveFinite(durationMs, "Sequence duration");
  return { durationMs, clips: [] };
}

/**
 * Validate clip ownership, object references, timing and non-overlap before
 * appending. Existing sequence and source timeline remain unchanged.
 */
export function addSequenceClip(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  scene: MultiObjectScene,
  clip: SequenceClip
): SceneSequence {
  validateSequence(sequence, timeline, scene);
  if (!clip || typeof clip !== "object" || Array.isArray(clip) ||
      !Array.isArray(clip.objectIds)) {
    throw new RangeError("Cannot add an invalid sequence clip");
  }
  return validatedSortedClips(
    sequence,
    timeline,
    scene,
    [...sequence.clips, copyClip(clip)]
  );
}

/** Change a named clip atomically; never alter its permanent ID. */
export function updateSequenceClip(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  scene: MultiObjectScene,
  clipId: string,
  changes: Partial<Omit<SequenceClip, "id">>
): SceneSequence {
  validateSequence(sequence, timeline, scene);
  assertName(clipId, "Clip ID");
  const found = sequence.clips.some((clip) => clip.id === clipId);
  if (!found) {
    throw new RangeError("Cannot update an unknown sequence clip");
  }
  if (changes === null || typeof changes !== "object" ||
      Array.isArray(changes)) {
    throw new RangeError("Invalid sequence clip changes");
  }

  // Even a runtime-cast replacement of the original ID is forbidden.
  const allowed = new Set([
    "label", "startMs", "durationMs", "sourceStartMs",
    "sourceDurationMs", "objectIds",
  ]);
  for (const field of Object.keys(changes)) {
    if (!allowed.has(field)) {
      throw new RangeError("Cannot change a clip ID or add unknown clip fields");
    }
  }

  const updated = sequence.clips.map((clip) => {
    if (clip.id !== clipId) return clip;
    return {
      ...clip,
      ...changes,
      id: clip.id,
      objectIds: changes.objectIds ?? [...clip.objectIds],
    };
  });
  return validatedSortedClips(sequence, timeline, scene, updated);
}

/** Remove exactly one clip; other clips keep their order and original data. */
export function removeSequenceClip(
  sequence: SceneSequence,
  clipId: string
): SceneSequence {
  assertStructure(sequence);
  assertName(clipId, "Clip ID");
  if (!sequence.clips.some((clip) => clip && clip.id === clipId)) {
    throw new RangeError("Cannot remove an unknown sequence clip");
  }
  return {
    durationMs: sequence.durationMs,
    clips: sequence.clips
      .filter((clip) => clip.id !== clipId)
      .map(copyClip),
  };
}

/**
 * Sample an absolute sequence timestamp (not a frame delta).
 *
 * Each object uses its most recent clip: before that object's first clip it
 * retains the baseline pose, during a clip it uses the re-timed T17 source
 * pose, and after a clip it holds the source interval's endpoint pose.
 * A clip starting exactly when another ends takes precedence.
 */
export function sampleSceneSequence(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  baseline: MultiObjectScene,
  timeMs: number
): MultiObjectScene {
  validateSequence(sequence, timeline, baseline);
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs)) {
    throw new RangeError("Sequence sampling time must be finite");
  }

  const instant = Math.max(0, Math.min(timeMs, sequence.durationMs));
  // One clip is authoritative for each object at this instant. The most
  // recently starting one wins; prior endpoints hold through deliberate gaps.
  const selected = new Map<string, SequenceClip>();
  for (const clip of sequence.clips) {
    if (clip.startMs > instant) break;
    for (const objectId of clip.objectIds) {
      selected.set(objectId, clip);
    }
  }

  const sampledByClip = new Map<string, MultiObjectScene>();
  const objects = baseline.objects.map((object) => {
    const clip = selected.get(object.id);
    if (!clip) return object;

    let source = sampledByClip.get(clip.id);
    if (!source) {
      const completedMs = Math.min(
        Math.max(instant - clip.startMs, 0),
        clip.durationMs
      );
      const sourceTime = clip.sourceStartMs +
        (completedMs / clip.durationMs) * clip.sourceDurationMs;
      source = sampleSceneTimeline(timeline, baseline, sourceTime);
      sampledByClip.set(clip.id, source);
    }
    return source.objects.find((sampled) => sampled.id === object.id)!;
  });

  return createMultiObjectScene({
    id: baseline.id,
    name: baseline.name,
    objects,
  });
}

/**
 * Seek from an explicitly supplied immutable baseline. The editor may be
 * showing any previous playhead pose; reverse scrubbing must not drift.
 * Animated dot identities and non-animated particle groups are preserved.
 */
export function seekSceneSequence(
  editor: EditableScene,
  baseline: MultiObjectScene,
  sequence: SceneSequence,
  timeline: SceneTimeline,
  timeMs: number,
  width: number,
  height: number
): EditableScene {
  if (typeof width !== "number" || !Number.isFinite(width) || width <= 0 ||
      typeof height !== "number" || !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Sequence viewport must be finite and positive");
  }

  // The input editor is only the current particle state. The baseline is the
  // immutable semantic scene: sampling never accumulates transforms.
  const sampled = sampleSceneSequence(sequence, timeline, baseline, timeMs);
  if (!editor || !editor.scene ||
      editor.scene.objects.length !== sampled.objects.length ||
      editor.scene.objects.some((object, index) =>
        object.id !== sampled.objects[index].id ||
        object.shape !== sampled.objects[index].shape
      )) {
    throw new RangeError("The baseline scene must match the editable scene");
  }

  // Reuse T17's exhaustively validated particle-safe seeker. A one-frame
  // pose track for every ever-animated object moves the current particles to
  // the absolute sampled state, including reverse seeks before a first clip.
  const animatedIds = new Set(
    sequence.clips.flatMap((clip) => clip.objectIds)
  );
  let poseTimeline = createSceneTimeline(1);
  const poseEditor: EditableScene = { ...editor, scene: sampled };
  for (const object of sampled.objects) {
    if (!animatedIds.has(object.id)) continue;
    poseTimeline = setSceneKeyframe(
      poseTimeline, poseEditor, object.id, 0
    );
  }
  return seekSceneTimeline(
    editor, poseTimeline, 0, width, height
  );
}
