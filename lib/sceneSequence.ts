import type { EditableScene } from "@/lib/sceneEditor";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { SceneTimeline } from "@/lib/sceneTimeline";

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

/** Create an empty ordered sequence with a finite, positive duration. */
export function createSceneSequence(durationMs: number): SceneSequence {
  void durationMs;
  throw new Error("T18 sequence creation implementation pending");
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
  void sequence;
  void timeline;
  void scene;
  void clip;
  throw new Error("T18 sequence clip addition implementation pending");
}

/** Change a named clip atomically; never alter its permanent ID. */
export function updateSequenceClip(
  sequence: SceneSequence,
  timeline: SceneTimeline,
  scene: MultiObjectScene,
  clipId: string,
  changes: Partial<Omit<SequenceClip, "id">>
): SceneSequence {
  void sequence;
  void timeline;
  void scene;
  void clipId;
  void changes;
  throw new Error("T18 sequence clip update implementation pending");
}

/** Remove exactly one clip; other clips keep their order and original data. */
export function removeSequenceClip(
  sequence: SceneSequence,
  clipId: string
): SceneSequence {
  void sequence;
  void clipId;
  throw new Error("T18 sequence clip removal implementation pending");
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
  void sequence;
  void timeline;
  void baseline;
  void timeMs;
  throw new Error("T18 sequence sampling implementation pending");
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
  void editor;
  void baseline;
  void sequence;
  void timeline;
  void timeMs;
  void width;
  void height;
  throw new Error("T18 sequence seeking implementation pending");
}
