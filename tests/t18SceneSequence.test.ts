import { describe, expect, it } from "vitest";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  type EditableScene,
} from "@/lib/sceneEditor";
import { setPreviewObjectProperties } from "@/lib/objectProperties";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";
import { createSceneTimeline, setSceneKeyframe, type SceneTimeline } from "@/lib/sceneTimeline";
import {
  addSequenceClip,
  createSceneSequence,
  removeSequenceClip,
  sampleSceneSequence,
  seekSceneSequence,
  updateSequenceClip,
  type SceneSequence,
  type SequenceClip,
} from "@/lib/sceneSequence";

const W = 800;
const H = 600;

function fixture(): EditableScene {
  let editor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
  editor = addEditableObject(editor, {
    shape: "dot", position: { x: 0.5, y: 0.5 },
  }, W, H);
  return editor;
}

function changePose(
  original: EditableScene,
  objectId: string,
  changes: { x?: number; y?: number; scale?: number; rotationDegrees?: number }
): EditableScene {
  const updated = setPreviewObjectProperties(
    original, objectId, changes, W, H
  );
  return { ...original, scene: updated.scene, groups: updated.groups };
}

function sourceTimeline(editor: EditableScene = fixture()): SceneTimeline {
  let timeline = createSceneTimeline(4000);
  for (const [timeMs, x, scale] of [
    [0, 0.28, 0.55],
    [1000, 0.48, 0.65],
    [2000, 0.68, 0.75],
    [4000, 0.88, 0.95],
  ]) {
    timeline = setSceneKeyframe(
      timeline, changePose(editor, "sun", { x, scale }), "sun", timeMs
    );
  }
  for (const [timeMs, x] of [
    [0, 0.72], [1000, 0.62], [2000, 0.42], [4000, 0.22],
  ]) {
    timeline = setSceneKeyframe(
      timeline, changePose(editor, "earth", { x }), "earth", timeMs
    );
  }
  for (const [timeMs, x] of [
    [0, 0.5], [2000, 0.7], [4000, 0.9],
  ]) {
    timeline = setSceneKeyframe(
      timeline, changePose(editor, "dot-1", { x }), "dot-1", timeMs
    );
  }
  return timeline;
}

const sunIntro: SequenceClip = {
  id: "sun-intro", label: "Introduce the Sun", startMs: 0,
  durationMs: 1000, sourceStartMs: 0, sourceDurationMs: 1000,
  objectIds: ["sun"],
};
const sunOutro: SequenceClip = {
  id: "sun-outro", label: "Move the Sun again", startMs: 1500,
  durationMs: 500, sourceStartMs: 1000, sourceDurationMs: 1000,
  objectIds: ["sun"],
};
const earthIntro: SequenceClip = {
  id: "earth-intro", label: "Move the Earth", startMs: 0,
  durationMs: 1000, sourceStartMs: 0, sourceDurationMs: 2000,
  objectIds: ["earth"],
};
const dotIntro: SequenceClip = {
  id: "dot-intro", label: "Reveal a Dot", startMs: 500,
  durationMs: 1000, sourceStartMs: 0, sourceDurationMs: 2000,
  objectIds: ["dot-1"],
};

function sequenceWith(
  ...clips: SequenceClip[]
): { editor: EditableScene; timeline: SceneTimeline; sequence: SceneSequence } {
  const editor = fixture();
  const timeline = sourceTimeline(editor);
  let sequence = createSceneSequence(4000);
  for (const clip of clips) {
    sequence = addSequenceClip(sequence, timeline, editor.scene, clip);
  }
  return { editor, timeline, sequence };
}

function poseX(
  setup: ReturnType<typeof sequenceWith>,
  timeMs: number,
  objectId: string
): number {
  const sampled = sampleSceneSequence(
    setup.sequence, setup.timeline, setup.editor.scene, timeMs
  );
  return sampled.objects.find((object) => object.id === objectId)!.position.x;
}

describe("T18 named choreography clips and immutable sequence editing", () => {
  it("creates an empty sequence with explicit duration and no clips", () => {
    expect(createSceneSequence(6000)).toEqual({ durationMs: 6000, clips: [] });
  });

  it("rejects invalid durations including zero, NaN, Infinity and strings", () => {
    for (const value of [0, -1, NaN, Infinity, "3000"]) {
      expect(() => createSceneSequence(value as number)).toThrow(RangeError);
    }
  });

  it("adds a named clip with its time mapping and object subset intact", () => {
    const { sequence } = sequenceWith(sunIntro);
    expect(sequence).toEqual({ durationMs: 4000, clips: [sunIntro] });
    expect(sequence.clips[0].objectIds).toEqual(["sun"]);
  });

  it("orders clips by start time despite being inserted in reverse order", () => {
    const { sequence } = sequenceWith(sunOutro, dotIntro, sunIntro);
    expect(sequence.clips.map((clip) => clip.id))
      .toEqual(["sun-intro", "dot-intro", "sun-outro"]);
  });

  it("keeps insertion order stable for simultaneous clips on distinct objects", () => {
    const { sequence } = sequenceWith(earthIntro, sunIntro);
    expect(sequence.clips.map((clip) => clip.id))
      .toEqual(["earth-intro", "sun-intro"]);
  });

  it("deep-copies clip metadata and object ID arrays without mutating input", () => {
    const original = fixture();
    const timeline = sourceTimeline(original);
    const sequence = createSceneSequence(4000);
    const existing = JSON.stringify(sequence);
    const clipBefore = JSON.stringify(sunIntro);
    const added = addSequenceClip(sequence, timeline, original.scene, sunIntro);
    expect(JSON.stringify(sequence)).toBe(existing);
    expect(JSON.stringify(sunIntro)).toBe(clipBefore);
    expect(added.clips[0]).not.toBe(sunIntro);
    expect(added.clips[0].objectIds).not.toBe(sunIntro.objectIds);
  });

  it("rejects duplicate clip IDs and preserves the previous sequence", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const before = JSON.stringify(sequence);
    expect(() => addSequenceClip(sequence, timeline, editor.scene, {
      ...earthIntro, id: sunIntro.id,
    })).toThrow(RangeError);
    expect(JSON.stringify(sequence)).toBe(before);
  });

  it("rejects empty clip labels, IDs and object sets", () => {
    const { editor, timeline, sequence } = sequenceWith();
    for (const changes of [
      { id: "" }, { label: "   " }, { objectIds: [] },
    ]) {
      expect(() => addSequenceClip(
        sequence, timeline, editor.scene, { ...sunIntro, ...changes }
      )).toThrow(RangeError);
    }
  });

  it("rejects nonexistent, repeated or unanimated object references", () => {
    const { editor, timeline, sequence } = sequenceWith();
    for (const ids of [
      ["missing"], ["sun", "sun"], ["sun", "missing"],
    ]) {
      expect(() => addSequenceClip(
        sequence, timeline, editor.scene, { ...sunIntro, objectIds: ids }
      )).toThrow(RangeError);
    }
    expect(() => addSequenceClip(
      sequence, createSceneTimeline(4000), editor.scene, sunIntro
    )).toThrow(RangeError);
  });

  it("rejects negative, non-finite, zero and out-of-range output timings", () => {
    const { editor, timeline, sequence } = sequenceWith();
    for (const changes of [
      { startMs: -1 }, { durationMs: 0 }, { startMs: 3999, durationMs: 2 },
      { durationMs: Infinity }, { startMs: NaN },
    ]) {
      expect(() => addSequenceClip(
        sequence, timeline, editor.scene, { ...sunIntro, ...changes }
      )).toThrow(RangeError);
    }
  });

  it("rejects source windows outside T17 timeline and zero-length windows", () => {
    const { editor, timeline, sequence } = sequenceWith();
    for (const changes of [
      { sourceStartMs: -1 }, { sourceDurationMs: 0 },
      { sourceStartMs: 3500, sourceDurationMs: 1000 },
      { sourceDurationMs: NaN },
    ]) {
      expect(() => addSequenceClip(
        sequence, timeline, editor.scene, { ...sunIntro, ...changes }
      )).toThrow(RangeError);
    }
  });

  it("rejects overlapping clips that animate the same object", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    expect(() => addSequenceClip(
      sequence, timeline, editor.scene, {
        ...sunOutro, startMs: 500, durationMs: 1000,
      }
    )).toThrow(RangeError);
  });

  it("allows simultaneous clips on disjoint object sets", () => {
    const { sequence } = sequenceWith(sunIntro, earthIntro, dotIntro);
    expect(sequence.clips).toHaveLength(3);
    expect(sequence.clips.map((clip) => clip.id))
      .toEqual(["sun-intro", "earth-intro", "dot-intro"]);
  });

  it("allows back-to-back same-object clips with a shared boundary", () => {
    const clip: SequenceClip = {
      ...sunOutro, startMs: sunIntro.startMs + sunIntro.durationMs,
    };
    const { sequence } = sequenceWith(sunIntro, clip);
    expect(sequence.clips.map((value) => value.startMs)).toEqual([0, 1000]);
  });

  it("rejects overlaps when multi-object clips share even one object", () => {
    const together: SequenceClip = {
      ...sunIntro, objectIds: ["sun", "earth"],
    };
    const { editor, timeline, sequence } = sequenceWith(together);
    expect(() => addSequenceClip(
      sequence, timeline, editor.scene, earthIntro
    )).toThrow(RangeError);
  });

  it("updates a clip's label, timing, source range and object ownership", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const updated = updateSequenceClip(
      sequence, timeline, editor.scene, sunIntro.id, {
        label: "Second explanation", startMs: 2000,
        durationMs: 500, sourceStartMs: 1000,
        sourceDurationMs: 500, objectIds: ["earth"],
      }
    );
    expect(updated.clips[0]).toMatchObject({
      id: sunIntro.id, label: "Second explanation", startMs: 2000,
      durationMs: 500, sourceStartMs: 1000,
      sourceDurationMs: 500, objectIds: ["earth"],
    });
    expect(sequence.clips[0]).toEqual(sunIntro);
  });

  it("re-sorts a changed clip and rejects edits that introduce overlap", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, sunOutro);
    const reordered = updateSequenceClip(
      sequence, timeline, editor.scene, sunOutro.id, {
        startMs: 3000,
      }
    );
    expect(reordered.clips.map((clip) => clip.id))
      .toEqual(["sun-intro", "sun-outro"]);
    expect(() => updateSequenceClip(
      sequence, timeline, editor.scene, sunOutro.id, {
        startMs: 500, durationMs: 1000,
      }
    )).toThrow(RangeError);
  });

  it("rejects an attempt to change a permanent clip ID at runtime", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    expect(() => updateSequenceClip(
      sequence, timeline, editor.scene, "sun-intro",
      { id: "replaced" } as Partial<Omit<SequenceClip, "id">>
    )).toThrow(RangeError);
  });

  it("removes just the requested clip, retaining everything else", () => {
    const { sequence } = sequenceWith(sunIntro, earthIntro);
    const updated = removeSequenceClip(sequence, "sun-intro");
    expect(updated.clips.map((clip) => clip.id)).toEqual(["earth-intro"]);
    expect(sequence.clips).toHaveLength(2);
  });

  it("refuses to remove an unknown clip and does not mutate an empty sequence", () => {
    const sequence = createSceneSequence(4000);
    expect(() => removeSequenceClip(sequence, "missing")).toThrow(RangeError);
    expect(sequence.clips).toEqual([]);
  });
});

describe("T18 global sequencing, parallel choreography and deterministic sampling", () => {
  it("leaves the baseline scene unchanged without clips", () => {
    const { editor, timeline, sequence } = sequenceWith();
    const sampled = sampleSceneSequence(sequence, timeline, editor.scene, 2000);
    expect(sampled).toEqual(editor.scene);
    expect(sampled).not.toBe(editor.scene);
  });

  it("retains baseline poses before an object's first clip", () => {
    const { editor, timeline, sequence } = sequenceWith(sunOutro);
    const pose = sampleSceneSequence(sequence, timeline, editor.scene, 1000);
    expect(pose.objects[0]).toEqual(editor.scene.objects[0]);
  });

  it("interpolates a clip at the correct absolute timestamp", () => {
    const setup = sequenceWith(sunIntro);
    expect(poseX(setup, 0, "sun")).toBeCloseTo(0.28);
    expect(poseX(setup, 500, "sun")).toBeCloseTo(0.38);
    expect(poseX(setup, 1000, "sun")).toBeCloseTo(0.48);
  });

  it("retimes its source interval over a different output duration", () => {
    const clip: SequenceClip = {
      ...sunIntro, durationMs: 2000, sourceDurationMs: 1000,
    };
    const setup = sequenceWith(clip);
    expect(poseX(setup, 1000, "sun")).toBeCloseTo(0.38);
    expect(poseX(setup, 2000, "sun")).toBeCloseTo(0.48);
  });

  it("plays parallel Sun/Earth clips from different source windows", () => {
    const setup = sequenceWith(sunIntro, earthIntro);
    expect(poseX(setup, 500, "sun")).toBeCloseTo(0.38);
    expect(poseX(setup, 500, "earth")).toBeCloseTo(0.57);
    expect(poseX(setup, 500, "dot-1")).toBeCloseTo(0.5);
  });

  it("plays a Dot later without changing Sun and Earth animation", () => {
    const setup = sequenceWith(sunIntro, earthIntro, dotIntro);
    expect(poseX(setup, 250, "dot-1")).toBeCloseTo(0.5);
    expect(poseX(setup, 1000, "dot-1")).toBeCloseTo(0.6);
    expect(poseX(setup, 1000, "sun")).toBeCloseTo(0.48);
    expect(poseX(setup, 1000, "earth")).toBeCloseTo(0.42);
  });

  it("holds a completed object's endpoint across a deliberate gap", () => {
    const setup = sequenceWith(sunIntro, sunOutro);
    expect(poseX(setup, 1200, "sun")).toBeCloseTo(0.48);
    expect(poseX(setup, 1499, "sun")).toBeCloseTo(0.48);
    expect(poseX(setup, 1750, "sun")).toBeCloseTo(0.58);
    expect(poseX(setup, 2100, "sun")).toBeCloseTo(0.68);
  });

  it("resolves shared clip boundaries to the newly starting clip", () => {
    const second: SequenceClip = {
      ...sunOutro, startMs: 1000, sourceStartMs: 2000,
      sourceDurationMs: 1000,
    };
    const setup = sequenceWith(sunIntro, second);
    // The new source begins at x=.68, not the previous clip end x=.48.
    expect(poseX(setup, 1000, "sun")).toBeCloseTo(0.68);
  });

  it("clamps finite out-of-range timestamps to 0 and sequence duration", () => {
    const setup = sequenceWith(sunIntro);
    expect(poseX(setup, -100, "sun")).toBeCloseTo(0.28);
    expect(poseX(setup, 99999, "sun")).toBeCloseTo(0.48);
  });

  it("rejects NaN and Infinity sequence sampling times", () => {
    const { sequence, timeline, editor } = sequenceWith(sunIntro);
    for (const time of [NaN, Infinity, -Infinity]) {
      expect(() => sampleSceneSequence(
        sequence, timeline, editor.scene, time
      )).toThrow(RangeError);
    }
  });

  it("preserves object ID, label, scene name and display order", () => {
    const { sequence, timeline, editor } = sequenceWith(sunIntro, earthIntro);
    const scene = sampleSceneSequence(
      sequence, timeline, editor.scene, 500
    );
    expect(scene.id).toBe(editor.scene.id);
    expect(scene.name).toBe(editor.scene.name);
    expect(scene.objects.map((obj) => [obj.id, obj.label]))
      .toEqual(editor.scene.objects.map((obj) => [obj.id, obj.label]));
  });

  it("does not mutate source timeline, sequence, or baseline while sampling", () => {
    const setup = sequenceWith(sunIntro, earthIntro, dotIntro);
    const originalScene = JSON.stringify(setup.editor.scene);
    const originalSequence = JSON.stringify(setup.sequence);
    const originalTimeline = JSON.stringify(setup.timeline);
    const at500 = sampleSceneSequence(
      setup.sequence, setup.timeline, setup.editor.scene, 500
    );
    const at1500 = sampleSceneSequence(
      setup.sequence, setup.timeline, setup.editor.scene, 1500
    );
    expect(at500.objects[0].position.x).not.toBe(at1500.objects[0].position.x);
    expect(JSON.stringify(setup.editor.scene)).toBe(originalScene);
    expect(JSON.stringify(setup.sequence)).toBe(originalSequence);
    expect(JSON.stringify(setup.timeline)).toBe(originalTimeline);
  });

  it("rejects stale clips referencing deleted objects before any output", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const invalid = {
      ...sequence,
      clips: [{ ...sequence.clips[0], objectIds: ["removed"] }],
    };
    expect(() => sampleSceneSequence(
      invalid, timeline, editor.scene, 500
    )).toThrow(RangeError);
  });

  it("rejects corrupted runtime clip orders and overlapping object intervals", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, sunOutro);
    const outOfOrder = {
      ...sequence, clips: [...sequence.clips].reverse(),
    };
    expect(() => sampleSceneSequence(
      outOfOrder, timeline, editor.scene, 1700
    )).toThrow(RangeError);
    const collision = {
      ...sequence,
      clips: [
        sequence.clips[0],
        { ...sequence.clips[1], startMs: 500 },
      ],
    };
    expect(() => sampleSceneSequence(
      collision, timeline, editor.scene, 700
    )).toThrow(RangeError);
  });
});

describe("T18 particle-safe sequence seeking", () => {
  it("updates sampled semantic pose and exact pixel targets", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, earthIntro);
    const result = seekSceneSequence(
      editor, editor.scene, sequence, timeline, 500, W, H
    );
    const sun = result.scene.objects[0];
    const sunDots = result.groups[0].dots;
    const expected = createVisualObjectTargets(sun, sunDots.length, W, H);
    expect(sun.position.x).toBeCloseTo(0.38);
    sunDots.forEach((dot, i) => {
      expect(dot.x).toBeCloseTo(expected[i].x, 9);
      expect(dot.y).toBeCloseTo(expected[i].y, 9);
      expect(dot.targetX).toBe(dot.x);
      expect(dot.targetY).toBe(dot.y);
    });
  });

  it("retains every particle identity and monotonic editor counter", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, earthIntro);
    const result = seekSceneSequence(
      editor, editor.scene, sequence, timeline, 500, W, H
    );
    expect(result.groups.map((g) => g.objectId))
      .toEqual(editor.groups.map((g) => g.objectId));
    expect(result.groups.flatMap((g) => g.dots.map((dot) => dot.id)))
      .toEqual(editor.groups.flatMap((g) => g.dots.map((dot) => dot.id)));
    expect(result.nextDotId).toBe(editor.nextDotId);
    expect(result.nextObjectSerial).toBe(editor.nextObjectSerial);
  });

  it("does not regenerate unrelated particle groups while other clips play", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const result = seekSceneSequence(
      editor, editor.scene, sequence, timeline, 500, W, H
    );
    expect(result.groups[1]).toBe(editor.groups[1]);
    expect(result.groups[2]).toBe(editor.groups[2]);
  });

  it("rewinds from later playhead poses to the immutable baseline without drift", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, sunOutro);
    const baseline = editor.scene;
    const late = seekSceneSequence(
      editor, baseline, sequence, timeline, 1750, W, H
    );
    const rewound = seekSceneSequence(
      late, baseline, sequence, timeline, 0, W, H
    );
    const again = seekSceneSequence(
      rewound, baseline, sequence, timeline, 1750, W, H
    );
    expect(again).toEqual(late);
    expect(rewound.scene.objects[0]).toEqual(editor.scene.objects[0]);
  });

  it("restores baseline geometry before delayed first clip after reverse seek", () => {
    const { editor, timeline, sequence } = sequenceWith(sunOutro);
    const late = seekSceneSequence(
      editor, editor.scene, sequence, timeline, 1700, W, H
    );
    const reset = seekSceneSequence(
      late, editor.scene, sequence, timeline, 0, W, H
    );
    expect(reset.scene.objects[0]).toEqual(editor.scene.objects[0]);
    expect(reset.groups[0].dots[0].x)
      .toBeCloseTo(editor.groups[0].dots[0].x, 9);
  });

  it("regenerates pixel geometry at a new viewport without changing particle IDs", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const result = seekSceneSequence(
      editor, editor.scene, sequence, timeline, 500, 400, 300
    );
    const sun = result.scene.objects[0];
    const expected = createVisualObjectTargets(
      sun, result.groups[0].dots.length, 400, 300
    );
    result.groups[0].dots.forEach((dot, index) => {
      expect(dot.x).toBeCloseTo(expected[index].x, 9);
      expect(dot.id).toBe(editor.groups[0].dots[index].id);
    });
  });

  it("refuses invalid viewport dimensions without modifying the live editor", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro);
    const snapshot = JSON.stringify(editor);
    for (const [w, h] of [
      [0, H], [W, -1], [NaN, H], [W, Infinity],
    ]) {
      expect(() => seekSceneSequence(
        editor, editor.scene, sequence, timeline, 500, w, h
      )).toThrow(RangeError);
    }
    expect(JSON.stringify(editor)).toBe(snapshot);
  });

  it("fails atomically for a later invalid clip and never partially changes dots", () => {
    const { editor, timeline, sequence } = sequenceWith(sunIntro, earthIntro);
    const invalid: SceneSequence = {
      ...sequence,
      clips: [
        sequence.clips[0],
        { ...sequence.clips[1], objectIds: ["missing"] },
      ],
    };
    const before = JSON.stringify(editor);
    expect(() => seekSceneSequence(
      editor, editor.scene, invalid, timeline, 500, W, H
    )).toThrow(RangeError);
    expect(JSON.stringify(editor)).toBe(before);
  });

  it("returns the editor unmodified for an empty sequence", () => {
    const editor = createEmptyEditableScene();
    const timeline = createSceneTimeline(4000);
    const sequence = createSceneSequence(4000);
    expect(seekSceneSequence(
      editor, editor.scene, sequence, timeline, 500, W, H
    )).toEqual(editor);
  });
});
