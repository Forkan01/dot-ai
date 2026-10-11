import { describe, expect, it } from "vitest";

import { getPreviewObjectProperties, setPreviewObjectProperties } from "@/lib/objectProperties";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  moveEditableObjectToIndex,
  removeEditableObject,
  type EditableScene,
} from "@/lib/sceneEditor";
import {
  deserializeEditableScene,
  serializeEditableScene,
  type DotSceneDocumentV1,
} from "@/lib/sceneSerialization";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

const W = 800;
const H = 600;

function fixture(): EditableScene {
  let scene = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
  scene = addEditableObject(
    scene, { shape: "dot", position: { x: 0.41, y: 0.63 } }, W, H
  );
  scene = addEditableObject(
    scene, { shape: "triangle", rotation: 0.75, scale: 0.42, dotCount: 12 },
    W, H
  );
  return scene;
}

function documentOf(scene: EditableScene = fixture()): DotSceneDocumentV1 {
  return JSON.parse(serializeEditableScene(scene, W, H)) as DotSceneDocumentV1;
}

function mutatedDocument(
  mutate: (doc: Record<string, unknown>) => void
): string {
  const doc = documentOf() as unknown as Record<string, unknown>;
  mutate(doc);
  return JSON.stringify(doc);
}

describe("T16 versioned DOT scene serialization and restoration", () => {
  it("saves an explicit v1 document with viewport, objects and particle groups", () => {
    const doc = documentOf();
    expect(doc).toMatchObject({
      format: "dot-scene",
      version: 1,
      viewport: { width: W, height: H },
      scene: {
        id: "solar-system-preview",
        name: "Sun and Earth",
      },
      nextObjectSerial: 3,
      nextDotId: 113,
    });
    expect(doc.scene.objects.map(({ id }) => id))
      .toEqual(["sun", "earth", "dot-1", "triangle-2"]);
    expect(doc.groups.map(({ objectId }) => objectId))
      .toEqual(["sun", "earth", "dot-1", "triangle-2"]);
    expect(doc.groups.flatMap(({ dots }) => dots).length).toBe(113);
  });

  it("round-trips the full saved scene at the same viewport", () => {
    const original = fixture();
    const restored = deserializeEditableScene(
      serializeEditableScene(original, W, H), W, H
    );
    expect(restored).toEqual(original);
    expect(restored).not.toBe(original);
  });

  it("deep-copies the scene and all particle arrays instead of sharing state", () => {
    const original = fixture();
    const restored = deserializeEditableScene(
      serializeEditableScene(original, W, H), W, H
    );
    expect(restored.scene).not.toBe(original.scene);
    expect(restored.scene.objects[0]).not.toBe(original.scene.objects[0]);
    expect(restored.groups).not.toBe(original.groups);
    for (let i = 0; i < restored.groups.length; i++) {
      expect(restored.groups[i]).not.toBe(original.groups[i]);
      expect(restored.groups[i].dots).not.toBe(original.groups[i].dots);
      expect(restored.groups[i].dots[0]).not.toBe(original.groups[i].dots[0]);
    }
    restored.groups[0].dots[0].x += 8;
    expect(restored.groups[0].dots[0].x).not.toBe(original.groups[0].dots[0].x);
  });

  it("preserves every original Sun/Earth particle ID and coordinate", () => {
    const original = createEditableSceneFromPreview(
      createSolarSystemPreview(W, H)
    );
    const restored = deserializeEditableScene(
      serializeEditableScene(original, W, H), W, H
    );
    expect(restored.groups.map(({ objectId }) => objectId)).toEqual(["sun", "earth"]);
    expect(restored.groups.flatMap(({ dots }) => dots.map(({ id }) => id)))
      .toEqual(Array.from({ length: 100 }, (_, i) => i));
    expect(restored.groups).toEqual(original.groups);
  });

  it("saves and reopens an empty scene", () => {
    const editor = createEmptyEditableScene();
    expect(deserializeEditableScene(
      serializeEditableScene(editor, W, H), W, H
    )).toEqual(editor);
  });

  it("keeps a genuine one-particle Dot independent of a multi-particle circle", () => {
    let editor = createEmptyEditableScene();
    editor = addEditableObject(editor, { shape: "dot" }, W, H);
    editor = addEditableObject(editor, { shape: "circle", dotCount: 8 }, W, H);
    const restored = deserializeEditableScene(
      serializeEditableScene(editor, W, H), W, H
    );

    expect(restored.scene.objects.map(({ shape }) => shape)).toEqual(["dot", "circle"]);
    expect(restored.groups.map(({ dots }) => dots.length)).toEqual([1, 8]);
    expect(new Set(restored.groups.flatMap(({ dots }) => dots.map(({ id }) => id))).size)
      .toBe(9);
  });

  it("retains layer order even when it differs from group creation order", () => {
    const editor = moveEditableObjectToIndex(fixture(), "triangle-2", 0);
    const reopened = deserializeEditableScene(
      serializeEditableScene(editor, W, H), W, H
    );
    expect(reopened.scene.objects.map(({ id }) => id))
      .toEqual(["triangle-2", "sun", "earth", "dot-1"]);
    expect(reopened.groups.map(({ objectId }) => objectId))
      .toEqual(["triangle-2", "sun", "earth", "dot-1"]);
  });

  it("preserves live and target coordinates during a pending transformation", () => {
    const editor = fixture();
    const selected = setPreviewObjectProperties(
      editor, "triangle-2", {
        x: 0.18, y: 0.81, scale: 0.65, rotationDegrees: -45,
      }, W, H
    );
    const pending = { ...editor, scene: selected.scene, groups: selected.groups };
    const reopened = deserializeEditableScene(
      serializeEditableScene(pending, W, H), W, H
    );
    expect(reopened).toEqual(pending);
    const dot = reopened.groups[3].dots[0];
    expect(dot.id).toBe(editor.groups[3].dots[0].id);
    expect(dot.x).not.toBe(dot.targetX);
    expect(getPreviewObjectProperties(reopened, "triangle-2"))
      .toMatchObject({ x: 0.18, y: 0.81, scale: 0.65 });
  });

  it("preserves monotonically increasing counters after deletion", () => {
    let editor = fixture();
    editor = removeEditableObject(editor, "triangle-2");
    editor = removeEditableObject(editor, "dot-1");

    const reopened = deserializeEditableScene(
      serializeEditableScene(editor, W, H), W, H
    );
    expect(reopened.nextObjectSerial).toBe(3);
    expect(reopened.nextDotId).toBe(113);
    const added = addEditableObject(reopened, { shape: "dot" }, W, H);
    expect(added.scene.objects.at(-1)?.id).toBe("dot-3");
    expect(added.groups.at(-1)?.dots[0].id).toBe(113);
  });

  it("recalculates responsive targets on a differently sized viewport", () => {
    const original = fixture();
    const restored = deserializeEditableScene(
      serializeEditableScene(original, W, H), 400, 300
    );
    expect(restored.scene).toEqual(original.scene);
    expect(restored.nextDotId).toBe(original.nextDotId);
    expect(restored.nextObjectSerial).toBe(original.nextObjectSerial);

    for (let index = 0; index < restored.groups.length; index++) {
      const group = restored.groups[index];
      const object = restored.scene.objects[index];
      const expected = createVisualObjectTargets(object, group.dots.length, 400, 300);
      const actual = group.dots.map(({ targetX, targetY }) => ({ x: targetX, y: targetY }));
      expect(actual.map((point) => [point.x.toFixed(7), point.y.toFixed(7)].join("," )).sort())
        .toEqual(expected.map((point) => [point.x.toFixed(7), point.y.toFixed(7)].join(",")).sort());
      expect(group.dots.map(({ id }) => id))
        .toEqual(original.groups[index].dots.map(({ id }) => id));
      expect(group.dots.every((dot) =>
        dot.x === dot.targetX && dot.y === dot.targetY
      )).toBe(true);
    }
  });

  it("does not mutate an original scene while serializing or restoring", () => {
    const editor = fixture();
    const snapshot = JSON.parse(JSON.stringify(editor));
    const json = serializeEditableScene(editor, W, H);
    deserializeEditableScene(json, 320, 240);
    expect(editor).toEqual(snapshot);
  });

  it("serializes deterministically for the same editor state", () => {
    const editor = fixture();
    expect(serializeEditableScene(editor, W, H))
      .toBe(serializeEditableScene(editor, W, H));
    expect(serializeEditableScene(
      deserializeEditableScene(serializeEditableScene(editor, W, H), W, H), W, H
    )).toBe(serializeEditableScene(editor, W, H));
  });

  it("rejects blank, malformed, non-object and oversized JSON", () => {
    for (const value of ["", " ", "{bad", "null", "[]", "42", '""', "true"]) {
      expect(() => deserializeEditableScene(value, W, H)).toThrow(RangeError);
    }
    expect(() =>
      deserializeEditableScene(" ".repeat(2_000_001), W, H)
    ).toThrow(RangeError);
  });

  it("rejects invalid or future format versions instead of silently guessing", () => {
    for (const patch of [
      (doc: Record<string, unknown>) => { doc.format = "not-dot"; },
      (doc: Record<string, unknown>) => { doc.version = 2; },
      (doc: Record<string, unknown>) => { delete doc.version; },
      (doc: Record<string, unknown>) => { doc.extra = "unknown"; },
    ]) {
      const json = mutatedDocument(patch);
      expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects invalid saved viewport and invalid target viewport", () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(() => serializeEditableScene(fixture(), bad, H)).toThrow(RangeError);
      expect(() => deserializeEditableScene(
        serializeEditableScene(fixture(), W, H), W, bad
      )).toThrow(RangeError);
    }
    const json = mutatedDocument(doc => {
      doc.viewport = { width: 0, height: H };
    });
    expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
  });

  it("rejects missing or duplicated object-owned particle groups", () => {
    const missing = mutatedDocument(doc => {
      const groups = doc.groups as unknown[];
      doc.groups = groups.slice(1);
    });
    expect(() => deserializeEditableScene(missing, W, H)).toThrow(RangeError);

    const duplicated = mutatedDocument(doc => {
      const groups = doc.groups as Array<Record<string, unknown>>;
      groups[1].objectId = groups[0].objectId;
    });
    expect(() => deserializeEditableScene(duplicated, W, H)).toThrow(RangeError);
  });

  it("rejects repeated, negative, invalid or non-finite dot IDs", () => {
    for (const id of [0, -1, 1.5, "bad", null]) {
      const json = mutatedDocument(doc => {
        const groups = doc.groups as Array<{ dots: Array<{ id: unknown }> }>;
        groups[1].dots[0].id = id;
      });
      expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects non-finite, invalid or missing particle data", () => {
    const patches: Array<(dot: Record<string, unknown>) => void> = [
      dot => { dot.x = "NaN"; },
      dot => { dot.y = null; },
      dot => { dot.targetX = "bad"; },
      dot => { dot.radius = -1; },
      dot => { dot.opacity = 2; },
      dot => { delete dot.id; },
    ];
    for (const patch of patches) {
      const json = mutatedDocument(doc => {
        const groups = doc.groups as Array<{ dots: Array<Record<string, unknown>> }>;
        patch(groups[0].dots[0]);
      });
      expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects invalid scene identity counters that could recycle IDs", () => {
    for (const value of [0, -1, 1.5, null, "100", 1]) {
      const json = mutatedDocument(doc => { doc.nextDotId = value; });
      expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
    }
    for (const value of [0, -1, 1.5, "2", 2]) {
      const json = mutatedDocument(doc => { doc.nextObjectSerial = value; });
      expect(() => deserializeEditableScene(json, W, H)).toThrow(RangeError);
    }
  });

  it("rejects corrupt Dot groups and manipulated scene properties", () => {
    const invalidCount = mutatedDocument(doc => {
      const groups = doc.groups as Array<{ objectId: string; dots: unknown[] }>;
      const dot = groups.find(group => group.objectId === "dot-1")!;
      dot.dots.push({ ...(dot.dots[0] as object), id: 113 });
    });
    expect(() => deserializeEditableScene(invalidCount, W, H)).toThrow(RangeError);

    const unsupportedShape = mutatedDocument(doc => {
      const scene = doc.scene as { objects: Array<{ shape: string }> };
      scene.objects[2].shape = "hexagon";
    });
    expect(() => deserializeEditableScene(unsupportedShape, W, H))
      .toThrow(RangeError);
  });

  it("rejects serialized scenes with invalid live data or ownership", () => {
    const editor = fixture();
    const corrupt: EditableScene = {
      ...editor,
      groups: [
        editor.groups[0],
        { objectId: "earth", dots: [
          { ...editor.groups[1].dots[0], id: editor.groups[0].dots[0].id },
        ] },
        ...editor.groups.slice(2),
      ],
    };
    expect(() => serializeEditableScene(corrupt, W, H)).toThrow(RangeError);
  });

  it("can still manipulate and save a restored scene", () => {
    const editor = fixture();
    let restored = deserializeEditableScene(
      serializeEditableScene(editor, W, H), W, H
    );
    restored = removeEditableObject(restored, "sun");
    restored = addEditableObject(restored, { shape: "square", dotCount: 7 }, W, H);
    const again = deserializeEditableScene(
      serializeEditableScene(restored, W, H), W, H
    );
    expect(again).toEqual(restored);
    expect(again.scene.objects.at(-1)?.id).toBe("square-3");
  });
});
