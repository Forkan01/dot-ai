import { describe, expect, it } from "vitest";

import { beginDotTransition, updateDotTransition } from "@/lib/dotTransition";
import { pickSceneObject } from "@/lib/objectInteraction";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  moveEditableObjectToIndex,
  removeEditableObject,
  type EditableScene,
  type NewSceneObject,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

const WIDTH = 800;
const HEIGHT = 600;

function seeded() {
  return createEditableSceneFromPreview(createSolarSystemPreview(WIDTH, HEIGHT));
}

function groupOf(editor: EditableScene, id: string) {
  const group = editor.groups.find((entry) => entry.objectId === id);
  if (!group) throw new Error("Missing object group: " + id);
  return group;
}

function normalizedTargetSet(
  dots: readonly { targetX: number; targetY: number }[]
) {
  return dots.map((dot) =>
    [dot.targetX.toFixed(7), dot.targetY.toFixed(7)].join(",")
  ).sort();
}

describe("T15 editable scene object creation and management", () => {
  it("creates a serializable empty scene with zero groups and usable ID counters", () => {
    const editor = createEmptyEditableScene();

    expect(editor.scene).toMatchObject({
      id: "dot-editable-scene",
      name: "DOT Scene",
      objects: [],
    });
    expect(editor.groups).toEqual([]);
    expect(editor.nextObjectSerial).toBe(1);
    expect(editor.nextDotId).toBe(0);
    expect(JSON.parse(JSON.stringify(editor.scene))).toEqual(editor.scene);
  });

  it("adapts Sun/Earth preview while preserving every original group and dot", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const snapshot = JSON.parse(JSON.stringify(preview.scene));
    const sun = preview.groups[0].dots;
    const earth = preview.groups[1].dots;

    const editor = createEditableSceneFromPreview(preview);

    expect(editor.scene).toEqual(snapshot);
    expect(editor.groups.map((group) => group.objectId)).toEqual(["sun", "earth"]);
    expect(groupOf(editor, "sun").dots).toBe(sun);
    expect(groupOf(editor, "earth").dots).toBe(earth);
    expect(editor.nextObjectSerial).toBe(1);
    expect(editor.nextDotId).toBe(100);
    expect(preview.scene).toEqual(snapshot);
    expect(preview.groups[0].dots).toBe(sun);
  });

  it("adds a centered Circle with its own visible particle group", () => {
    const editor = createEmptyEditableScene();
    const added = addEditableObject(editor, { shape: "circle" }, WIDTH, HEIGHT);

    expect(editor.scene.objects).toHaveLength(0);
    expect(added.scene.objects).toHaveLength(1);
    expect(added.scene.objects[0]).toMatchObject({
      id: "circle-1",
      label: "Circle 1",
      shape: "circle",
      position: { x: 0.5, y: 0.5 },
      scale: 0.35,
      rotation: 0,
    });
    expect(added.groups).toHaveLength(1);
    expect(groupOf(added, "circle-1").dots).toHaveLength(48);
    expect(added.nextObjectSerial).toBe(2);
    expect(added.nextDotId).toBe(48);
  });

  it("creates independent Square, Line, and Triangle objects in insertion order", () => {
    let editor = createEmptyEditableScene();

    editor = addEditableObject(editor, { shape: "square", dotCount: 12 }, WIDTH, HEIGHT);
    editor = addEditableObject(editor, { shape: "line", dotCount: 8 }, WIDTH, HEIGHT);
    editor = addEditableObject(editor, { shape: "triangle", dotCount: 9 }, WIDTH, HEIGHT);

    expect(editor.scene.objects.map((object) => object.id))
      .toEqual(["square-1", "line-2", "triangle-3"]);
    expect(editor.scene.objects.map((object) => object.shape))
      .toEqual(["square", "line", "triangle"]);
    expect(editor.groups.map((group) => group.objectId))
      .toEqual(["square-1", "line-2", "triangle-3"]);
    expect(editor.groups.map((group) => group.dots.length)).toEqual([12, 8, 9]);
    expect(editor.nextDotId).toBe(29);
  });

  it("accepts explicit label, position, scale, rotation and dot budget", () => {
    const added = addEditableObject(createEmptyEditableScene(), {
      shape: "triangle",
      label: "Input Node",
      position: { x: 0.22, y: 0.73 },
      scale: 0.45,
      rotation: Math.PI / 4,
      dotCount: 15,
    }, WIDTH, HEIGHT);

    expect(added.scene.objects[0]).toMatchObject({
      id: "triangle-1",
      label: "Input Node",
      position: { x: 0.22, y: 0.73 },
      scale: 0.45,
      rotation: Math.PI / 4,
    });
    expect(added.groups[0].dots).toHaveLength(15);
  });

  it("initializes new dots at responsive geometry with finite live coordinates", () => {
    const editor = addEditableObject(createEmptyEditableScene(), {
      shape: "triangle", position: { x: 0.4, y: 0.6 },
      scale: 0.5, dotCount: 24,
    }, 400, 300);
    const object = editor.scene.objects[0];
    const dots = editor.groups[0].dots;
    const expected = createVisualObjectTargets(object, 24, 400, 300);

    expect(normalizedTargetSet(dots)).toEqual(
      expected.map((point) =>
        [point.x.toFixed(7), point.y.toFixed(7)].join(",")
      ).sort()
    );
    for (const dot of dots) {
      expect(Number.isFinite(dot.x)).toBe(true);
      expect(Number.isFinite(dot.y)).toBe(true);
      expect(dot.x).toBe(dot.targetX);
      expect(dot.y).toBe(dot.targetY);
      expect(dot.opacity).toBe(1);
      expect(dot.radius).toBeGreaterThan(0);
    }
  });

  it("assigns globally unique numeric particle IDs across seeded and new groups", () => {
    let editor = seeded();
    editor = addEditableObject(editor, { shape: "circle", dotCount: 5 }, WIDTH, HEIGHT);
    editor = addEditableObject(editor, { shape: "square", dotCount: 7 }, WIDTH, HEIGHT);

    const ids = editor.groups.flatMap((group) => group.dots.map((dot) => dot.id));
    expect(ids).toHaveLength(112);
    expect(new Set(ids).size).toBe(112);
    expect(groupOf(editor, "circle-1").dots.map((dot) => dot.id))
      .toEqual([100, 101, 102, 103, 104]);
    expect(groupOf(editor, "square-2").dots.map((dot) => dot.id))
      .toEqual([105, 106, 107, 108, 109, 110, 111]);
    expect(editor.nextDotId).toBe(112);
  });

  it("does not disturb existing scene data, dot arrays, live dots or targets during addition", () => {
    const editor = seeded();
    const snapshot = JSON.parse(JSON.stringify(editor));
    const sunDots = groupOf(editor, "sun").dots;
    const earthDots = groupOf(editor, "earth").dots;
    const added = addEditableObject(editor, { shape: "line", dotCount: 4 }, WIDTH, HEIGHT);

    expect(editor).toEqual(snapshot);
    expect(added.scene).not.toBe(editor.scene);
    expect(added.groups).not.toBe(editor.groups);
    expect(groupOf(added, "sun").dots).toBe(sunDots);
    expect(groupOf(added, "earth").dots).toBe(earthDots);
    expect(added.groups[0]).toBe(editor.groups[0]);
    expect(added.groups[1]).toBe(editor.groups[1]);
  });

  it("removes only a chosen object and its group, preserving unrelated dots", () => {
    const editor = seeded();
    const before = JSON.parse(JSON.stringify(editor));
    const earthDots = groupOf(editor, "earth").dots;
    const removed = removeEditableObject(editor, "sun");

    expect(removed.scene.objects.map((object) => object.id)).toEqual(["earth"]);
    expect(removed.groups.map((group) => group.objectId)).toEqual(["earth"]);
    expect(removed.groups[0].dots).toBe(earthDots);
    expect(removed.nextDotId).toBe(editor.nextDotId);
    expect(removed.nextObjectSerial).toBe(editor.nextObjectSerial);
    expect(editor).toEqual(before);
  });

  it("rejects removing an unknown ID without deleting anything", () => {
    const editor = seeded();
    const before = JSON.parse(JSON.stringify(editor));

    expect(() => removeEditableObject(editor, "missing")).toThrow(RangeError);
    expect(editor).toEqual(before);
  });

  it("supports empty scenes after removing the last object", () => {
    const editor = addEditableObject(
      createEmptyEditableScene(), { shape: "square", dotCount: 4 }, WIDTH, HEIGHT
    );
    const removed = removeEditableObject(editor, "square-1");

    expect(removed.scene.objects).toEqual([]);
    expect(removed.groups).toEqual([]);
    expect(removed.nextObjectSerial).toBe(2);
    expect(removed.nextDotId).toBe(4);
  });

  it("never reuses object or particle IDs after deletion and recreation", () => {
    let editor = addEditableObject(
      createEmptyEditableScene(), { shape: "circle", dotCount: 4 }, WIDTH, HEIGHT
    );
    editor = removeEditableObject(editor, "circle-1");
    editor = addEditableObject(editor, { shape: "circle", dotCount: 3 }, WIDTH, HEIGHT);

    expect(editor.scene.objects[0].id).toBe("circle-2");
    expect(editor.groups[0].dots.map((dot) => dot.id)).toEqual([4, 5, 6]);
    expect(editor.nextObjectSerial).toBe(3);
    expect(editor.nextDotId).toBe(7);
  });

  it("reorders display order without changing particle groups or the original scene", () => {
    const editor = addEditableObject(
      seeded(), { shape: "triangle", dotCount: 8 }, WIDTH, HEIGHT
    );
    const before = JSON.parse(JSON.stringify(editor));
    const originalGroups = editor.groups.map((group) => group.dots);
    const reordered = moveEditableObjectToIndex(editor, "triangle-1", 0);

    expect(reordered.scene.objects.map((object) => object.id))
      .toEqual(["triangle-1", "sun", "earth"]);
    expect(reordered.groups.map((group) => group.objectId))
      .toEqual(["triangle-1", "sun", "earth"]);
    expect(reordered.groups.map((group) => group.dots))
      .toEqual([originalGroups[2], originalGroups[0], originalGroups[1]]);
    expect(reordered.groups[0].dots).toBe(originalGroups[2]);
    expect(reordered.nextObjectSerial).toBe(editor.nextObjectSerial);
    expect(editor).toEqual(before);
  });

  it("changes which overlapping object is selected by changing scene order", () => {
    let editor = createEmptyEditableScene();
    editor = addEditableObject(editor, { shape: "circle", dotCount: 16 }, WIDTH, HEIGHT);
    editor = addEditableObject(editor, { shape: "square", dotCount: 16 }, WIDTH, HEIGHT);
    const center = { x: 400, y: 300 };

    expect(pickSceneObject(editor.scene, center, WIDTH, HEIGHT)).toBe("square-2");
    editor = moveEditableObjectToIndex(editor, "circle-1", 1);
    expect(pickSceneObject(editor.scene, center, WIDTH, HEIGHT)).toBe("circle-1");
  });

  it("rejects invalid reorder indexes and unknown objects atomically", () => {
    const editor = seeded();
    const before = JSON.parse(JSON.stringify(editor));

    for (const index of [-1, 2, 1.5, Infinity, NaN]) {
      expect(() => moveEditableObjectToIndex(editor, "sun", index))
        .toThrow(RangeError);
    }
    expect(() => moveEditableObjectToIndex(editor, "unknown", 0))
      .toThrow(RangeError);
    expect(editor).toEqual(before);
  });

  it("rejects invalid viewport and particle budgets before allocating anything", () => {
    const editor = seeded();
    const before = JSON.parse(JSON.stringify(editor));

    for (const dimensions of [[0, 600], [800, 0], [NaN, 600], [800, Infinity]]) {
      expect(() => addEditableObject(
        editor, { shape: "circle" }, dimensions[0], dimensions[1]
      )).toThrow(RangeError);
    }
    for (const count of [0, -1, 1.5, Infinity, NaN, 257]) {
      expect(() => addEditableObject(
        editor, { shape: "circle", dotCount: count }, WIDTH, HEIGHT
      )).toThrow(RangeError);
    }
    expect(editor).toEqual(before);
  });

  it("rejects invalid shape, position, label and transform without partial updates", () => {
    const editor = seeded();
    const before = JSON.parse(JSON.stringify(editor));
    const invalid: NewSceneObject[] = [
      { shape: "hexagon" as NewSceneObject["shape"] },
      { shape: "circle", position: { x: -0.1, y: 0.5 } },
      { shape: "square", position: { x: 0.5, y: 1.1 } },
      { shape: "circle", position: { x: NaN, y: 0.5 } },
      { shape: "triangle", scale: 0 },
      { shape: "line", rotation: Infinity },
      { shape: "square", label: "  " },
    ];
    for (const input of invalid) {
      expect(() => addEditableObject(editor, input, WIDTH, HEIGHT))
        .toThrow(RangeError);
    }
    expect(editor).toEqual(before);
  });

  it("rejects scene/group ownership corruption and duplicate existing dot IDs", () => {
    const editor = seeded();
    const corrupted = {
      ...editor,
      groups: [editor.groups[0], editor.groups[0]],
    };
    const before = JSON.parse(JSON.stringify(editor));

    expect(() => addEditableObject(
      corrupted, { shape: "circle" }, WIDTH, HEIGHT
    )).toThrow(RangeError);

    const duplicate = {
      ...editor,
      groups: [
        editor.groups[0],
        { objectId: "earth", dots: [
          { ...editor.groups[1].dots[0], id: editor.groups[0].dots[0].id },
        ] },
      ],
    };
    expect(() => addEditableObject(
      duplicate, { shape: "line" }, WIDTH, HEIGHT
    )).toThrow(RangeError);
    expect(editor).toEqual(before);
  });

  it("preserves original Sun/Earth playback references through creation and deletion", () => {
    const editor = seeded();
    const sunDots = groupOf(editor, "sun").dots;
    const earthDots = groupOf(editor, "earth").dots;

    const created = addEditableObject(editor, {
      shape: "square", dotCount: 12,
    }, WIDTH, HEIGHT);
    const square = groupOf(created, "square-1").dots;
    const transition = beginDotTransition(square, 600, 0, "ease-in-out");
    expect(updateDotTransition(transition, 600)).toBe(true);

    const removed = removeEditableObject(created, "square-1");
    expect(groupOf(removed, "sun").dots).toBe(sunDots);
    expect(groupOf(removed, "earth").dots).toBe(earthDots);
    expect(removed.scene.objects.map((object) => object.id))
      .toEqual(["sun", "earth"]);
  });
});
