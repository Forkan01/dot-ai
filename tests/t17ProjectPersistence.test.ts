import { describe, expect, it, vi } from "vitest";
import { setPreviewObjectProperties } from "@/lib/objectProperties";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  type EditableScene,
} from "@/lib/sceneEditor";
import {
  DOT_PROJECT_FORMAT,
  DOT_PROJECT_VERSION,
  DEFAULT_PROJECT_TIMELINE_MS,
  deserializeSceneProject,
  loadSceneProjectFromLocalStorage,
  saveSceneProjectToLocalStorage,
  serializeSceneProject,
} from "@/lib/sceneProjectSerialization";
import { DOT_SCENE_STORAGE_KEY, type SceneStorage } from "@/lib/sceneLocalStorage";
import { serializeEditableScene } from "@/lib/sceneSerialization";
import { createSceneTimeline, setSceneKeyframe, type SceneTimeline } from "@/lib/sceneTimeline";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

const W = 800;
const H = 600;

function fixture(): { editor: EditableScene; timeline: SceneTimeline } {
  let editor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
  editor = addEditableObject(editor, {
    shape: "dot",
    position: { x: 0.4, y: 0.6 },
  }, W, H);

  let timeline = createSceneTimeline(4000);
  timeline = setSceneKeyframe(timeline, editor, "sun", 0, "ease-in-out");
  timeline = setSceneKeyframe(timeline, editor, "earth", 0, "linear");
  timeline = setSceneKeyframe(timeline, editor, "dot-1", 0, "ease-out");

  const changed = setPreviewObjectProperties(editor, "sun", {
    x: 0.7, y: 0.2, scale: 0.8, rotationDegrees: 360,
  }, W, H);
  const moved: EditableScene = {
    ...editor, scene: changed.scene, groups: changed.groups,
  };
  timeline = setSceneKeyframe(timeline, moved, "sun", 3000, "linear");
  return { editor: moved, timeline };
}

function projectDocument() {
  const { editor, timeline } = fixture();
  return JSON.parse(serializeSceneProject(editor, timeline, W, H)) as Record<string, unknown>;
}

function mutatedProject(
  change: (document: Record<string, unknown>) => void
): string {
  const doc = projectDocument();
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
  return { values, storage };
}

describe("T17 scene project file format and timeline round-trips", () => {
  it("exports one versioned project envelope with the complete T16 scene and T17 timeline", () => {
    const doc = projectDocument();
    expect(doc.format).toBe(DOT_PROJECT_FORMAT);
    expect(doc.version).toBe(DOT_PROJECT_VERSION);
    expect(doc.scene).toMatchObject({
      format: "dot-scene",
      version: 1,
      viewport: { width: W, height: H },
    });
    expect(doc.timeline).toMatchObject({
      durationMs: 4000,
    });
  });

  it("round-trips a three-track timeline, scene identities and particle coordinates", () => {
    const { editor, timeline } = fixture();
    const parsed = deserializeSceneProject(
      serializeSceneProject(editor, timeline, W, H), W, H
    );
    expect(parsed.legacy).toBe(false);
    expect(parsed.editor).toEqual(editor);
    expect(parsed.timeline).toEqual(timeline);
    expect(parsed.timeline.tracks.map((track) => track.objectId))
      .toEqual(["sun", "earth", "dot-1"]);
  });

  it("preserves keyframe easing, rotation and timestamp order exactly", () => {
    const { editor, timeline } = fixture();
    const parsed = deserializeSceneProject(
      serializeSceneProject(editor, timeline, W, H), W, H
    );
    expect(parsed.timeline.tracks[0].keyframes.map((frame) => frame.timeMs))
      .toEqual([0, 3000]);
    expect(parsed.timeline.tracks[0].keyframes.map((frame) => frame.easing))
      .toEqual(["ease-in-out", "linear"]);
    expect(parsed.timeline.tracks[0].keyframes[1].rotation)
      .toBeCloseTo(Math.PI * 2, 12);
  });

  it("deep-copies scene dots and nested keyframes instead of sharing saved references", () => {
    const { editor, timeline } = fixture();
    const parsed = deserializeSceneProject(
      serializeSceneProject(editor, timeline, W, H), W, H
    );
    expect(parsed.editor).not.toBe(editor);
    expect(parsed.editor.groups[0].dots[0]).not.toBe(editor.groups[0].dots[0]);
    expect(parsed.timeline).not.toBe(timeline);
    expect(parsed.timeline.tracks[0]).not.toBe(timeline.tracks[0]);
    expect(parsed.timeline.tracks[0].keyframes[0].position)
      .not.toBe(timeline.tracks[0].keyframes[0].position);
  });

  it("does not modify the source scene or animation on export", () => {
    const { editor, timeline } = fixture();
    const beforeEditor = JSON.stringify(editor);
    const beforeTimeline = JSON.stringify(timeline);
    serializeSceneProject(editor, timeline, W, H);
    expect(JSON.stringify(editor)).toBe(beforeEditor);
    expect(JSON.stringify(timeline)).toBe(beforeTimeline);
  });

  it("recreates responsive particle positions on another viewport without changing keys", () => {
    const { editor, timeline } = fixture();
    const parsed = deserializeSceneProject(
      serializeSceneProject(editor, timeline, W, H), 400, 300
    );
    expect(parsed.timeline).toEqual(timeline);
    const group = parsed.editor.groups[0];
    const points = createVisualObjectTargets(
      parsed.editor.scene.objects[0], group.dots.length, 400, 300
    );
    group.dots.forEach((dot, index) => {
      expect(dot.x).toBeCloseTo(points[index].x, 8);
      expect(dot.y).toBeCloseTo(points[index].y, 8);
      expect(dot.id).toBe(editor.groups[0].dots[index].id);
    });
  });

  it("supports a valid empty scene and empty animation timeline", () => {
    const editor = createEmptyEditableScene();
    const timeline = createSceneTimeline(1500);
    const parsed = deserializeSceneProject(
      serializeSceneProject(editor, timeline, W, H), W, H
    );
    expect(parsed).toEqual({ editor, timeline, legacy: false });
  });

  it("reopens legacy T16 scene documents with an empty default-duration timeline", () => {
    const { editor } = fixture();
    const t16Json = serializeEditableScene(editor, W, H);
    const parsed = deserializeSceneProject(t16Json, W, H);
    expect(parsed.legacy).toBe(true);
    expect(parsed.editor).toEqual(editor);
    expect(parsed.timeline).toEqual(createSceneTimeline(DEFAULT_PROJECT_TIMELINE_MS));
  });

  it("also reopens old local browser snapshots without rewriting or migrating them", () => {
    const { editor } = fixture();
    const json = serializeEditableScene(editor, W, H);
    const { values, storage } = memoryStorage(json);
    const parsed = loadSceneProjectFromLocalStorage(storage, W, H);
    expect(parsed?.legacy).toBe(true);
    expect(parsed?.editor).toEqual(editor);
    expect(parsed?.timeline.tracks).toEqual([]);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(json);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});

describe("T17 project file validation and atomic storage", () => {
  it("rejects corrupt JSON and top-level arrays without supplying partial results", () => {
    for (const raw of ["{broken", "[]", "null", "42"]) {
      expect(() => deserializeSceneProject(raw, W, H)).toThrow(RangeError);
    }
  });

  it("rejects unsupported formats, versions and undeclared top-level fields", () => {
    for (const patch of [
      { format: "mystery" }, { version: 2 }, { newField: true },
    ]) {
      const json = mutatedProject((doc) => Object.assign(doc, patch));
      expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects files over 2 MB before attempting to parse them", () => {
    expect(() => deserializeSceneProject(" ".repeat(2_000_001), W, H))
      .toThrow(RangeError);
  });

  it("rejects malformed scene data even when the timeline looks valid", () => {
    const json = mutatedProject((doc) => {
      const scene = doc.scene as Record<string, unknown>;
      scene.nextDotId = -1;
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });

  it("rejects orphaned tracks that refer to objects not present in the saved scene", () => {
    const json = mutatedProject((doc) => {
      const timeline = doc.timeline as { tracks: Array<{ objectId: string }> };
      timeline.tracks[1].objectId = "not-an-object";
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });

  it("rejects duplicated animation tracks for the same object", () => {
    const json = mutatedProject((doc) => {
      const timeline = doc.timeline as { tracks: unknown[] };
      timeline.tracks.push(timeline.tracks[0]);
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });

  it("rejects unsorted or duplicate keyframe timestamps in imported tracks", () => {
    const json = mutatedProject((doc) => {
      const timeline = doc.timeline as {
        tracks: Array<{ keyframes: Array<{ timeMs: number }> }>;
      };
      timeline.tracks[0].keyframes[1].timeMs = 0;
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });

  it("rejects keyframe timestamps outside duration and invalid easing", () => {
    for (const [field, value] of [
      ["timeMs", 5000], ["timeMs", -1], ["easing", "bounce"],
    ] as const) {
      const json = mutatedProject((doc) => {
        const timeline = doc.timeline as {
          tracks: Array<{ keyframes: Array<Record<string, unknown>> }>;
        };
        timeline.tracks[0].keyframes[0][field] = value;
      });
      expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects malformed keyframe pose, unexpected keys and non-positive timeline duration", () => {
    for (const patch of [
      { scale: 0 }, { rotation: "NaN" }, { unnecessary: true },
    ]) {
      const json = mutatedProject((doc) => {
        const timeline = doc.timeline as {
          tracks: Array<{ keyframes: Array<Record<string, unknown>> }>;
        };
        Object.assign(timeline.tracks[0].keyframes[0], patch);
      });
      expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
    }
    const invalidDuration = mutatedProject((doc) => {
      (doc.timeline as Record<string, unknown>).durationMs = 0;
    });
    expect(() => deserializeSceneProject(invalidDuration, W, H))
      .toThrow(RangeError);
  });

  it("rejects NaN/infinite values before JSON serialization silently turns them into null", () => {
    const { editor, timeline } = fixture();
    const invalid: SceneTimeline = {
      durationMs: timeline.durationMs,
      tracks: timeline.tracks.map((track, index) =>
        index === 0 ? {
          ...track,
          keyframes: track.keyframes.map((frame, i) =>
            i === 0 ? { ...frame, rotation: Infinity } : frame
          ),
        } : track),
    };
    expect(() => serializeSceneProject(editor, invalid, W, H))
      .toThrow(RangeError);
  });

  it("rejects invalid JSON before overwriting a previously saved project", () => {
    const { editor, timeline } = fixture();
    const good = serializeSceneProject(editor, timeline, W, H);
    const { storage, values } = memoryStorage(good);
    expect(() => saveSceneProjectToLocalStorage(
      storage, "{bad", W, H
    )).toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(good);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("stores an entire valid T17 project at the existing browser-local key", () => {
    const { editor, timeline } = fixture();
    const json = serializeSceneProject(editor, timeline, W, H);
    const { storage, values } = memoryStorage();
    saveSceneProjectToLocalStorage(storage, json, W, H);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(json);
    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(DOT_SCENE_STORAGE_KEY, json);
    const restored = loadSceneProjectFromLocalStorage(storage, W, H);
    expect(restored?.editor).toEqual(editor);
    expect(restored?.timeline).toEqual(timeline);
  });

  it("returns null when there is no saved scene or project", () => {
    const { storage } = memoryStorage();
    expect(loadSceneProjectFromLocalStorage(storage, W, H)).toBeNull();
  });

  it("keeps corrupted saved data untouched when Open Scene fails", () => {
    const { storage, values } = memoryStorage("{broken");
    expect(() => loadSceneProjectFromLocalStorage(storage, W, H))
      .toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe("{broken");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("rejects a timeline with excessive keyframes rather than allocating an unbounded preview", () => {
    const json = mutatedProject((doc) => {
      const timeline = doc.timeline as { tracks: Array<{ keyframes: unknown[] }> };
      const frames = timeline.tracks[0].keyframes;
      const first = frames[0] as { timeMs: number };
      const copies = Array.from({ length: 5000 }, (_, i) => ({
        ...first, timeMs: i,
      }));
      timeline.tracks[0].keyframes = copies;
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });

  it("rejects a broken nested scene document version rather than quietly dropping animation", () => {
    const json = mutatedProject((doc) => {
      const scene = doc.scene as Record<string, unknown>;
      scene.version = 9;
    });
    expect(() => deserializeSceneProject(json, W, H)).toThrow(RangeError);
  });
});
