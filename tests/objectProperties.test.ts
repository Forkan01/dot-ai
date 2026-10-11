import { describe, expect, it } from "vitest";

import { beginDotTransition, updateDotTransition } from "@/lib/dotTransition";
import {
  getPreviewObjectProperties,
  setPreviewObjectProperties,
} from "@/lib/objectProperties";
import {
  beginPreviewDrag,
  updatePreviewDrag,
} from "@/lib/previewPointerInteraction";
import {
  createSolarSystemPreview,
  resizeSolarSystemPreview,
} from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

const WIDTH = 800;
const HEIGHT = 600;

function makePreview() {
  return createSolarSystemPreview(WIDTH, HEIGHT);
}

function groupOf(preview: ReturnType<typeof makePreview>, id: string) {
  const group = preview.groups.find((item) => item.objectId === id);
  if (!group) throw new Error("Missing group " + id);
  return group;
}

function objectOf(preview: ReturnType<typeof makePreview>, id: string) {
  const object = preview.scene.objects.find((item) => item.id === id);
  if (!object) throw new Error("Missing object " + id);
  return object;
}

function targetSet(dots: readonly { targetX: number; targetY: number }[]) {
  return dots.map((dot) =>
    [dot.targetX.toFixed(6), dot.targetY.toFixed(6)].join(",")
  ).sort();
}

function expectedTargetSet(preview: ReturnType<typeof makePreview>, id: string, width = WIDTH, height = HEIGHT) {
  const object = objectOf(preview, id);
  const dots = groupOf(preview, id).dots;
  return createVisualObjectTargets(object, dots.length, width, height)
    .map((point) => [point.x.toFixed(6), point.y.toFixed(6)].join(","))
    .sort();
}

describe("T14 selected-object properties and scene transformations", () => {
  it("reads real Sun/Earth properties with normalized X/Y and rotation in degrees", () => {
    const preview = makePreview();

    expect(getPreviewObjectProperties(preview, "sun")).toEqual({
      id: "sun", label: "Sun", x: 0.28, y: 0.47,
      scale: 0.55, rotationDegrees: 0,
    });
    expect(getPreviewObjectProperties(preview, "earth")).toEqual({
      id: "earth", label: "Earth", x: 0.72, y: 0.53,
      scale: 0.3, rotationDegrees: 0,
    });
  });

  it("reads the actual dragged position instead of reusing a UI starting value", () => {
    const preview = makePreview();
    const drag = beginPreviewDrag(preview, { x: 576, y: 318 }, WIDTH, HEIGHT);
    expect(drag?.objectId).toBe("earth");

    const moved = updatePreviewDrag(
      preview, drag!, { x: 616, y: 348 }, WIDTH, HEIGHT
    );
    const properties = getPreviewObjectProperties(moved, "earth");

    expect(properties.x).toBeCloseTo(0.77, 10);
    expect(properties.y).toBeCloseTo(0.58, 10);
    expect(properties.scale).toBe(0.3);
  });

  it("moves only Sun's destinations while keeping live positions, IDs, and Earth unchanged", () => {
    const preview = makePreview();
    const initialScene = JSON.parse(JSON.stringify(preview.scene));
    const sunGroup = groupOf(preview, "sun");
    const earthGroup = groupOf(preview, "earth");
    const sunBefore = sunGroup.dots.map((dot) => ({ ...dot }));
    const earthBefore = earthGroup.dots.map((dot) => ({ ...dot }));
    const dotReferences = sunGroup.dots.slice();

    const edited = setPreviewObjectProperties(
      preview, "sun", { x: 0.40, y: 0.60 }, WIDTH, HEIGHT
    );

    expect(edited).not.toBe(preview);
    expect(edited.scene).not.toBe(preview.scene);
    expect(preview.scene).toEqual(initialScene);
    expect(edited.groups).toBe(preview.groups);
    expect(groupOf(edited, "sun").dots).toBe(sunGroup.dots);
    expect(groupOf(edited, "earth").dots).toBe(earthGroup.dots);
    expect(earthGroup.dots).toEqual(earthBefore);
    expect(getPreviewObjectProperties(edited, "sun")).toMatchObject({
      x: 0.40, y: 0.60, scale: 0.55,
    });
    expect(targetSet(sunGroup.dots)).toEqual(expectedTargetSet(edited, "sun"));
    expect(targetSet(sunGroup.dots))
      .not.toEqual(targetSet(sunBefore));
    sunGroup.dots.forEach((dot, index) => {
      expect(dot).toBe(dotReferences[index]);
      expect(dot.id).toBe(sunBefore[index].id);
      expect(dot.x).toBe(sunBefore[index].x);
      expect(dot.y).toBe(sunBefore[index].y);
    });
  });

  it("scales Earth about its own center without altering Sun or particle ownership", () => {
    const preview = makePreview();
    const earth = groupOf(preview, "earth").dots;
    const sunBefore = groupOf(preview, "sun").dots.map((dot) => ({ ...dot }));
    const initialRadius = Math.hypot(
      earth[0].targetX - 0.72 * WIDTH,
      earth[0].targetY - 0.53 * HEIGHT
    );

    const edited = setPreviewObjectProperties(
      preview, "earth", { scale: 0.6 }, WIDTH, HEIGHT
    );
    const targetRadius = Math.hypot(
      earth[0].targetX - 0.72 * WIDTH,
      earth[0].targetY - 0.53 * HEIGHT
    );

    expect(getPreviewObjectProperties(edited, "earth").scale).toBe(0.6);
    expect(targetRadius).toBeCloseTo(initialRadius * 2, 7);
    expect(targetSet(earth)).toEqual(expectedTargetSet(edited, "earth"));
    expect(groupOf(edited, "sun").dots).toEqual(sunBefore);
    expect(earth).toHaveLength(36);
  });

  it("accepts rotation in degrees and stores it in radians in the scene", () => {
    const preview = makePreview();
    const edited = setPreviewObjectProperties(
      preview, "sun", { rotationDegrees: 90 }, WIDTH, HEIGHT
    );

    expect(objectOf(edited, "sun").rotation).toBeCloseTo(Math.PI / 2, 12);
    expect(getPreviewObjectProperties(edited, "sun").rotationDegrees)
      .toBeCloseTo(90, 12);
    expect(targetSet(groupOf(edited, "sun").dots))
      .toEqual(expectedTargetSet(edited, "sun"));
    expect(objectOf(edited, "earth").rotation).toBe(0);
  });

  it("accepts finite negative rotations without silently normalizing them", () => {
    const preview = makePreview();
    const edited = setPreviewObjectProperties(
      preview, "earth", { rotationDegrees: -45 }, WIDTH, HEIGHT
    );

    expect(objectOf(edited, "earth").rotation).toBeCloseTo(-Math.PI / 4, 12);
    expect(getPreviewObjectProperties(edited, "earth").rotationDegrees)
      .toBeCloseTo(-45, 12);
  });

  it("combines position, scale, and rotation edits atomically", () => {
    const preview = makePreview();
    const edited = setPreviewObjectProperties(preview, "earth", {
      x: 0.55, y: 0.40, scale: 0.48, rotationDegrees: 135,
    }, WIDTH, HEIGHT);

    expect(getPreviewObjectProperties(edited, "earth")).toMatchObject({
      x: 0.55, y: 0.40, scale: 0.48,
    });
    expect(getPreviewObjectProperties(edited, "earth").rotationDegrees)
      .toBeCloseTo(135, 12);
    expect(targetSet(groupOf(edited, "earth").dots))
      .toEqual(expectedTargetSet(edited, "earth"));
    expect(getPreviewObjectProperties(edited, "sun").x).toBe(0.28);
  });

  it("preserves unedited fields across successive property changes", () => {
    let preview = makePreview();
    preview = setPreviewObjectProperties(
      preview, "sun", { scale: 0.8 }, WIDTH, HEIGHT
    );
    preview = setPreviewObjectProperties(
      preview, "sun", { x: 0.35 }, WIDTH, HEIGHT
    );
    preview = setPreviewObjectProperties(
      preview, "sun", { rotationDegrees: 30 }, WIDTH, HEIGHT
    );

    const props = getPreviewObjectProperties(preview, "sun");
    expect(props.x).toBe(0.35);
    expect(props.y).toBe(0.47);
    expect(props.scale).toBe(0.8);
    expect(props.rotationDegrees).toBeCloseTo(30, 12);
    expect(targetSet(groupOf(preview, "sun").dots))
      .toEqual(expectedTargetSet(preview, "sun"));
  });

  it("treats no-op edits as no-ops without reassigning particle targets", () => {
    const preview = makePreview();
    const sceneBefore = JSON.parse(JSON.stringify(preview.scene));
    const dotBefore = JSON.parse(JSON.stringify(preview.groups));

    const empty = setPreviewObjectProperties(
      preview, "earth", {}, WIDTH, HEIGHT
    );
    const unchanged = setPreviewObjectProperties(
      empty, "earth", { x: 0.72, scale: 0.3 }, WIDTH, HEIGHT
    );

    expect(unchanged.scene).toEqual(sceneBefore);
    expect(preview.groups).toEqual(dotBefore);
    expect(unchanged.groups).toBe(preview.groups);
  });

  it("retargets mid-animation without teleporting live dots", () => {
    const preview = makePreview();
    const moved = setPreviewObjectProperties(
      preview, "earth", { x: 0.55 }, WIDTH, HEIGHT
    );
    const dots = groupOf(moved, "earth").dots;
    const first = beginDotTransition(dots, 1000, 0, "ease-in-out");
    updateDotTransition(first, 500);
    const middle = dots.map((dot) => [dot.x, dot.y]);

    const retargeted = setPreviewObjectProperties(
      moved, "earth", { x: 0.63, scale: 0.5 }, WIDTH, HEIGHT
    );
    expect(dots.map((dot) => [dot.x, dot.y])).toEqual(middle);

    const second = beginDotTransition(dots, 800, 500, "ease-in-out");
    expect(updateDotTransition(second, 1300)).toBe(true);
    expect(dots.every((dot) =>
      dot.x === dot.targetX && dot.y === dot.targetY
    )).toBe(true);
    expect(targetSet(dots)).toEqual(expectedTargetSet(retargeted, "earth"));
  });

  it("keeps direct canvas dragging operational after editing properties", () => {
    const preview = makePreview();
    const edited = setPreviewObjectProperties(
      preview, "earth", { x: 0.60, y: 0.40, scale: 0.5 },
      WIDTH, HEIGHT
    );

    const drag = beginPreviewDrag(
      edited, { x: 0.60 * WIDTH, y: 0.40 * HEIGHT }, WIDTH, HEIGHT
    );
    expect(drag?.objectId).toBe("earth");

    const moved = updatePreviewDrag(
      edited, drag!, { x: 0.65 * WIDTH, y: 0.45 * HEIGHT },
      WIDTH, HEIGHT
    );
    expect(getPreviewObjectProperties(moved, "earth").x)
      .toBeCloseTo(0.65, 10);
    expect(getPreviewObjectProperties(moved, "earth").y)
      .toBeCloseTo(0.45, 10);
    expect(getPreviewObjectProperties(moved, "earth").scale).toBe(0.5);
  });

  it("preserves transformed geometry and stable dot IDs across resize", () => {
    const preview = makePreview();
    const edited = setPreviewObjectProperties(preview, "sun", {
      x: 0.45, y: 0.55, scale: 0.7, rotationDegrees: 30,
    }, WIDTH, HEIGHT);
    const sun = groupOf(edited, "sun").dots;
    const ids = sun.map((dot) => dot.id);
    const current = sun.map((dot) => [dot.x, dot.y]);

    resizeSolarSystemPreview(edited, 400, 300);

    expect(getPreviewObjectProperties(edited, "sun")).toMatchObject({
      x: 0.45, y: 0.55, scale: 0.7,
    });
    expect(sun.map((dot) => dot.id)).toEqual(ids);
    expect(sun.map((dot) => [dot.x, dot.y])).toEqual(current);
    expect(targetSet(sun)).toEqual(expectedTargetSet(edited, "sun", 400, 300));
  });

  it("rejects invalid edits and missing objects without partially changing anything", () => {
    const preview = makePreview();
    const snapshot = JSON.parse(JSON.stringify(preview));

    expect(() => getPreviewObjectProperties(preview, "missing"))
      .toThrow(RangeError);
    expect(() => setPreviewObjectProperties(
      preview, "missing", { x: 0.4 }, WIDTH, HEIGHT
    )).toThrow(RangeError);

    for (const changes of [
      { x: NaN }, { x: -0.1 }, { y: 1.01 }, { y: Infinity },
      { scale: 0 }, { scale: -1 }, { scale: NaN },
      { rotationDegrees: Infinity }, { rotationDegrees: NaN },
      { x: 0.4, scale: -1 },
    ]) {
      expect(() => setPreviewObjectProperties(
        preview, "earth", changes, WIDTH, HEIGHT
      )).toThrow(RangeError);
    }

    expect(() => setPreviewObjectProperties(
      preview, "earth", { x: 0.4 }, 0, HEIGHT
    )).toThrow(RangeError);
    expect(() => setPreviewObjectProperties(
      preview, "earth", { x: 0.4 }, WIDTH, Infinity
    )).toThrow(RangeError);
    expect(preview).toEqual(snapshot);
  });

  it("rejects a missing dot group without modifying the original preview", () => {
    const preview = makePreview();
    const invalid = {
      scene: preview.scene,
      groups: preview.groups.filter((group) => group.objectId !== "sun"),
    };
    const original = JSON.parse(JSON.stringify(preview));

    expect(() => setPreviewObjectProperties(
      invalid, "sun", { scale: 0.8 }, WIDTH, HEIGHT
    )).toThrow(RangeError);
    expect(preview).toEqual(original);
  });
});
