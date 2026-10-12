import { describe, expect, it, vi } from "vitest";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  type EditableScene,
} from "@/lib/sceneEditor";
import { setPreviewObjectProperties } from "@/lib/objectProperties";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";
import { DOT_SCENE_STORAGE_KEY, type SceneStorage } from "@/lib/sceneLocalStorage";
import { serializeEditableScene } from "@/lib/sceneSerialization";
import { serializeSceneProject } from "@/lib/sceneProjectSerialization";
import {
  addSequenceClip,
  createSceneSequence,
  seekSceneSequence,
  type SceneSequence,
} from "@/lib/sceneSequence";
import {
  createSceneTimeline,
  setSceneKeyframe,
  type SceneTimeline,
} from "@/lib/sceneTimeline";
import {
  DOT_SEQUENCE_PROJECT_VERSION,
  deserializeSequenceProject,
  loadSequenceProjectFromLocalStorage,
  saveSequenceProjectToLocalStorage,
  serializeSequenceProject,
} from "@/lib/sceneSequencePersistence";

const W = 800;
const H = 600;

function pose(
  editor: EditableScene,
  objectId: string,
  changes: { x?: number; y?: number; scale?: number; rotationDegrees?: number }
): EditableScene {
  const next = setPreviewObjectProperties(editor, objectId, changes, W, H);
  return { ...editor, scene: next.scene, groups: next.groups };
}

function fixture() {
  let original = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
  original = addEditableObject(original, {
    shape: "dot", position: { x: 0.4, y: 0.6 },
  }, W, H);

  let timeline = createSceneTimeline(4000);
  timeline = setSceneKeyframe(timeline, original, "sun", 0, "ease-in-out");
  timeline = setSceneKeyframe(timeline, original, "earth", 0, "linear");
  timeline = setSceneKeyframe(timeline, pose(original, "sun", {
    x: 0.8, y: 0.3, rotationDegrees: 270,
  }), "sun", 2000, "linear");
  timeline = setSceneKeyframe(timeline, pose(original, "earth", {
    x: 0.35, y: 0.7, scale: 0.55,
  }), "earth", 2000, "ease-out");

  let sequence = createSceneSequence(4000);
  sequence = addSequenceClip(sequence, timeline, original.scene, {
    id: "introduce", label: "Introduce the Sun",
    startMs: 0, durationMs: 1000,
    sourceStartMs: 0, sourceDurationMs: 2000,
    objectIds: ["sun"],
  });
  sequence = addSequenceClip(sequence, timeline, original.scene, {
    id: "earth-orbit", label: "Earth catches up",
    startMs: 500, durationMs: 1500,
    sourceStartMs: 0, sourceDurationMs: 2000,
    objectIds: ["earth"],
  });

  // Deliberately save while showing a non-baseline pose. Otherwise a loader
  // that loses the original baseline might deceptively pass round-trip tests.
  const editor = seekSceneSequence(
    original, original.scene, sequence, timeline, 750, W, H
  );
  return { original, editor, timeline, baseline: original.scene, sequence };
}

function documentFixture(): Record<string, unknown> {
  const f = fixture();
  return JSON.parse(serializeSequenceProject(
    f.editor, f.timeline, f.baseline, f.sequence, W, H
  )) as Record<string, unknown>;
}

function withChange(change: (doc: Record<string, unknown>) => void): string {
  const doc = documentFixture();
  change(doc);
  return JSON.stringify(doc);
}

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(DOT_SCENE_STORAGE_KEY, initial);
  const storage: SceneStorage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
  };
  return { storage, values };
}

describe("T18 versioned sequence JSON and deterministic baseline round-trip", () => {
  it("exports dot-project v2 with the complete T16 scene, T17 tracks, baseline and sequence", () => {
    const doc = documentFixture();
    expect(doc).toMatchObject({
      format: "dot-project", version: DOT_SEQUENCE_PROJECT_VERSION,
      scene: { format: "dot-scene", version: 1 },
      timeline: { durationMs: 4000 },
      baseline: { id: "solar-system-preview" },
      sequence: { durationMs: 4000 },
    });
    expect((doc.sequence as SceneSequence).clips).toHaveLength(2);
  });

  it("restores exact live scene, independent particles, keyframes, choreography and baseline", () => {
    const f = fixture();
    const restored = deserializeSequenceProject(
      serializeSequenceProject(
        f.editor, f.timeline, f.baseline, f.sequence, W, H
      ), W, H
    );
    expect(restored.sourceVersion).toBe("t18");
    expect(restored.editor).toEqual(f.editor);
    expect(restored.timeline).toEqual(f.timeline);
    expect(restored.sequence).toEqual(f.sequence);
    expect(restored.baseline).toEqual(f.baseline);
  });

  it("preserves the pre-animation baseline even when a saved playhead pose differs", () => {
    const f = fixture();
    const restored = deserializeSequenceProject(serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    ), W, H);
    expect(restored.editor.scene.objects[0].position.x)
      .not.toBe(restored.baseline.objects[0].position.x);
    const rewound = seekSceneSequence(
      restored.editor, restored.baseline, restored.sequence,
      restored.timeline, -500, W, H
    );
    expect(rewound.scene.objects[0].position.x)
      .toBeCloseTo(restored.baseline.objects[0].position.x);
    const late = seekSceneSequence(
      rewound, restored.baseline, restored.sequence,
      restored.timeline, 750, W, H
    );
    expect(late).toEqual(restored.editor);
  });

  it("preserves overlapping clips for separate objects and their time mappings", () => {
    const f = fixture();
    const restored = deserializeSequenceProject(serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    ), W, H);
    expect(restored.sequence.clips.map((clip) => [
      clip.id, clip.startMs, clip.durationMs, clip.sourceDurationMs,
      ...clip.objectIds,
    ])).toEqual([
      ["introduce", 0, 1000, 2000, "sun"],
      ["earth-orbit", 500, 1500, 2000, "earth"],
    ]);
  });

  it("deep-copies animated poses, clip participants, particle dots and baseline positions", () => {
    const f = fixture();
    const restored = deserializeSequenceProject(serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    ), W, H);
    expect(restored.editor.groups[0].dots[0])
      .not.toBe(f.editor.groups[0].dots[0]);
    expect(restored.baseline.objects[0].position)
      .not.toBe(f.baseline.objects[0].position);
    expect(restored.timeline.tracks[0].keyframes[0])
      .not.toBe(f.timeline.tracks[0].keyframes[0]);
    expect(restored.sequence.clips[0].objectIds)
      .not.toBe(f.sequence.clips[0].objectIds);
  });

  it("leaves all source structures untouched when exporting", () => {
    const f = fixture();
    const before = JSON.stringify(f);
    serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    );
    expect(JSON.stringify(f)).toBe(before);
  });

  it("reopens the scene responsively at another viewport and preserves dot IDs and clips", () => {
    const f = fixture();
    const restored = deserializeSequenceProject(serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    ), 400, 300);
    expect(restored.timeline).toEqual(f.timeline);
    expect(restored.sequence).toEqual(f.sequence);
    expect(restored.baseline).toEqual(f.baseline);
    const targets = createVisualObjectTargets(
      restored.editor.scene.objects[0],
      restored.editor.groups[0].dots.length,
      400, 300
    );
    restored.editor.groups[0].dots.forEach((dot, index) => {
      expect(dot.id).toBe(f.editor.groups[0].dots[index].id);
      expect(dot.x).toBeCloseTo(targets[index].x, 8);
    });
  });

  it("supports empty scenes with no clips and a valid empty T17 timeline", () => {
    const editor = createEmptyEditableScene();
    const timeline = createSceneTimeline(3000);
    const sequence = createSceneSequence(3000);
    const restored = deserializeSequenceProject(serializeSequenceProject(
      editor, timeline, editor.scene, sequence, W, H
    ), W, H);
    expect(restored).toEqual({
      sourceVersion: "t18", editor, baseline: editor.scene,
      timeline, sequence,
    });
  });

  it("reopens old T17 dot-project v1 without losing recorded T17 keyframes", () => {
    const f = fixture();
    const old = serializeSceneProject(f.editor, f.timeline, W, H);
    const restored = deserializeSequenceProject(old, W, H);
    expect(restored).toEqual({
      sourceVersion: "t17",
      editor: f.editor, timeline: f.timeline,
      baseline: f.editor.scene,
      sequence: createSceneSequence(f.timeline.durationMs),
    });
  });

  it("reopens T16 dot-scene v1 with both timelines empty", () => {
    const f = fixture();
    const old = serializeEditableScene(f.editor, W, H);
    const restored = deserializeSequenceProject(old, W, H);
    expect(restored.sourceVersion).toBe("t16");
    expect(restored.editor).toEqual(f.editor);
    expect(restored.timeline.tracks).toEqual([]);
    expect(restored.sequence.clips).toEqual([]);
    expect(restored.baseline).toEqual(f.editor.scene);
  });

  it("reopens T16/T17 browser saves at the existing key without mutating storage", () => {
    const f = fixture();
    for (const raw of [
      serializeEditableScene(f.editor, W, H),
      serializeSceneProject(f.editor, f.timeline, W, H),
    ]) {
      const { storage, values } = memoryStorage(raw);
      const loaded = loadSequenceProjectFromLocalStorage(storage, W, H);
      expect(loaded?.sequence.clips).toEqual([]);
      expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(raw);
      expect(storage.setItem).not.toHaveBeenCalled();
    }
  });
});

describe("T18 strict project validation and atomic browser storage", () => {
  it("rejects malformed JSON, primitive top-level data and unknown formats", () => {
    for (const raw of ["{broken", "null", "[]", "42",
      '{"format":"not-dot","version":2}']) {
      expect(() => deserializeSequenceProject(raw, W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects unsupported version numbers and unexpected top-level fields", () => {
    for (const patch of [
      { version: 3 }, { version: 99 }, { newField: true },
    ]) {
      expect(() => deserializeSequenceProject(withChange(
        (doc) => Object.assign(doc, patch)
      ), W, H)).toThrow(RangeError);
    }
  });

  it("bounds files above 2 MB before reading scene or animation", () => {
    expect(() => deserializeSequenceProject(" ".repeat(2_000_001), W, H))
      .toThrow(RangeError);
  });

  it("rejects corrupt or incompatible nested T16 scene data", () => {
    for (const patch of [
      { nextDotId: -100 }, { version: 9 }, { unknown: true },
    ]) {
      const raw = withChange((doc) =>
        Object.assign(doc.scene as Record<string, unknown>, patch)
      );
      expect(() => deserializeSequenceProject(raw, W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects malformed T17 keyframe tracks without silently dropping clips", () => {
    const raw = withChange((doc) => {
      const timeline = doc.timeline as {
        tracks: Array<{ keyframes: Array<{ easing: string }> }>;
      };
      timeline.tracks[0].keyframes[0].easing = "unsupported";
    });
    expect(() => deserializeSequenceProject(raw, W, H)).toThrow(RangeError);
  });

  it("rejects missing baseline, malformed baseline and added baseline fields", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => { delete doc.baseline; },
      (doc: Record<string, unknown>) => { doc.baseline = null; },
      (doc: Record<string, unknown>) => {
        (doc.baseline as Record<string, unknown>).unexpected = 1;
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects baseline scene/object identity mismatches or reorderings", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => {
        (doc.baseline as Record<string, unknown>).name = "Wrong name";
      },
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as { objects: Array<{ id: string }> };
        baseline.objects[0].id = "unknown";
      },
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as { objects: unknown[] };
        baseline.objects.reverse();
      },
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as { objects: Array<{ shape: string }> };
        baseline.objects[0].shape = "triangle";
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects malformed baseline transforms and unexpected nested properties", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as {
          objects: Array<{ scale: number }>
        };
        baseline.objects[0].scale = 0;
      },
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as {
          objects: Array<{ position: { x: unknown } }>
        };
        baseline.objects[0].position.x = null;
      },
      (doc: Record<string, unknown>) => {
        const baseline = doc.baseline as {
          objects: Array<Record<string, unknown>>
        };
        baseline.objects[0].newProperty = true;
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects missing sequence, excessive or malformed clip collections", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => { delete doc.sequence; },
      (doc: Record<string, unknown>) => {
        (doc.sequence as Record<string, unknown>).clips = {};
      },
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as { clips: unknown[] };
        sequence.clips = Array.from({ length: 513 }, () => sequence.clips[0]);
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects unknown clip metadata and missing participant lists", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as { clips: Array<Record<string, unknown>> };
        sequence.clips[0].unexpected = true;
      },
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as { clips: Array<Record<string, unknown>> };
        delete sequence.clips[0].objectIds;
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects orphan clips and duplicate participant IDs", () => {
    for (const ids of [["unknown"], ["sun", "sun"]]) {
      const raw = withChange((doc) => {
        const sequence = doc.sequence as { clips: Array<{ objectIds: string[] }> };
        sequence.clips[0].objectIds = ids;
      });
      expect(() => deserializeSequenceProject(raw, W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects clip overlaps on the same animated object", () => {
    const raw = withChange((doc) => {
      const sequence = doc.sequence as { clips: Array<{ objectIds: string[] }> };
      sequence.clips[1].objectIds = ["sun"];
    });
    expect(() => deserializeSequenceProject(raw, W, H)).toThrow(RangeError);
  });

  it("rejects unsorted clips, duplicate IDs or timestamps exceeding their window", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => {
        (doc.sequence as { clips: unknown[] }).clips.reverse();
      },
      (doc: Record<string, unknown>) => {
        const clips = (doc.sequence as {
          clips: Array<{ id: string }>
        }).clips;
        clips[1].id = clips[0].id;
      },
      (doc: Record<string, unknown>) => {
        const clips = (doc.sequence as {
          clips: Array<{ durationMs: number }>
        }).clips;
        clips[0].durationMs = 5000;
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects nonfinite clip data before JSON.stringify can coerce them into null", () => {
    const f = fixture();
    const invalid: SceneSequence = {
      ...f.sequence,
      clips: f.sequence.clips.map((clip, index) =>
        index === 0 ? { ...clip, startMs: Infinity } : clip
      ),
    };
    expect(() => serializeSequenceProject(
      f.editor, f.timeline, f.baseline, invalid, W, H
    )).toThrow(RangeError);
  });

  it("rejects mismatched baseline pose and invalid source timeline without mutating originals", () => {
    const f = fixture();
    const old = JSON.stringify(f);
    const invalid = { ...f.baseline, objects: [...f.baseline.objects].reverse() };
    expect(() => serializeSequenceProject(
      f.editor, f.timeline, invalid, f.sequence, W, H
    )).toThrow(RangeError);
    expect(JSON.stringify(f)).toBe(old);
  });

  it("does not overwrite an existing valid snapshot for malformed input", () => {
    const f = fixture();
    const good = serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    );
    const { storage, values } = memoryStorage(good);
    expect(() => saveSequenceProjectToLocalStorage(
      storage, "{broken", W, H
    )).toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(good);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("stores and restores a complete v2 project at the existing T16/T17 local key", () => {
    const f = fixture();
    const json = serializeSequenceProject(
      f.editor, f.timeline, f.baseline, f.sequence, W, H
    );
    const { storage, values } = memoryStorage();
    saveSequenceProjectToLocalStorage(storage, json, W, H);
    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(
      DOT_SCENE_STORAGE_KEY, json
    );
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(json);
    const restored = loadSequenceProjectFromLocalStorage(storage, W, H);
    expect(restored?.sourceVersion).toBe("t18");
    expect(restored?.sequence).toEqual(f.sequence);
    expect(restored?.baseline).toEqual(f.baseline);
  });

  it("returns null rather than inventing a saved project when browser storage is empty", () => {
    const { storage } = memoryStorage();
    expect(loadSequenceProjectFromLocalStorage(storage, W, H)).toBeNull();
  });

  it("does not touch a corrupted saved file on Open failure", () => {
    const { storage, values } = memoryStorage("{broken");
    expect(() => loadSequenceProjectFromLocalStorage(storage, W, H))
      .toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe("{broken");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("rejects malformed source ranges, negative clip positions and zero durations", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as {
          clips: Array<{ sourceStartMs: number }>
        };
        sequence.clips[0].sourceStartMs = 3900;
      },
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as {
          clips: Array<{ startMs: number }>
        };
        sequence.clips[0].startMs = -5;
      },
      (doc: Record<string, unknown>) => {
        const sequence = doc.sequence as {
          clips: Array<{ sourceDurationMs: number }>
        };
        sequence.clips[0].sourceDurationMs = 0;
      },
    ]) {
      expect(() => deserializeSequenceProject(withChange(patch), W, H))
        .toThrow(RangeError);
    }
  });

  it("rejects an invalid v2 sequence rather than silently treating it as T17 v1", () => {
    const raw = withChange((doc) => {
      (doc.sequence as Record<string, unknown>).durationMs = -1;
    });
    expect(() => deserializeSequenceProject(raw, W, H)).toThrow(RangeError);
  });
});
