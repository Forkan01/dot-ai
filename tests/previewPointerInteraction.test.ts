import { describe, expect, it } from "vitest";

import {
  beginPreviewDrag,
  clientPointToCanvas,
  updatePreviewDrag,
} from "@/lib/previewPointerInteraction";
import {
  createSolarSystemPreview,
  resizeSolarSystemPreview,
} from "@/lib/solarSystemPreview";

const WIDTH = 800;
const HEIGHT = 600;

function snapshot(preview: ReturnType<typeof createSolarSystemPreview>) {
  return JSON.parse(JSON.stringify(preview));
}

function groupOf(
  preview: ReturnType<typeof createSolarSystemPreview>,
  objectId: string
) {
  const group = preview.groups.find((item) => item.objectId === objectId);
  if (!group) throw new Error("Missing group: " + objectId);
  return group;
}

function positionOf(
  preview: ReturnType<typeof createSolarSystemPreview>,
  objectId: string
) {
  const object = preview.scene.objects.find((item) => item.id === objectId);
  if (!object) throw new Error("Missing object: " + objectId);
  return object.position;
}

describe("T13 canvas pointer integration", () => {
  it("maps browser pointer coordinates into canvas pixels when CSS scales it", () => {
    const bounds = { left: 70, top: 40, width: 400, height: 300 };

    expect(clientPointToCanvas(170, 90, bounds, 800, 600))
      .toEqual({ x: 200, y: 100 });
    expect(clientPointToCanvas(70, 40, bounds, 800, 600))
      .toEqual({ x: 0, y: 0 });
  });

  it("preserves pointer-captured movement beyond the canvas boundaries", () => {
    expect(clientPointToCanvas(
      20, 20,
      { left: 70, top: 40, width: 400, height: 300 },
      WIDTH,
      HEIGHT
    )).toEqual({ x: -100, y: -40 });
  });

  it("rejects invalid browser bounds or pointer coordinates", () => {
    const bounds = { left: 0, top: 0, width: 400, height: 300 };

    expect(() => clientPointToCanvas(NaN, 20, bounds, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => clientPointToCanvas(10, Infinity, bounds, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => clientPointToCanvas(10, 20, { ...bounds, width: 0 }, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => clientPointToCanvas(10, 20, { ...bounds, left: NaN }, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => clientPointToCanvas(10, 20, bounds, 0, HEIGHT))
      .toThrow(RangeError);
  });

  it("selects Sun and Earth by their visible areas and preserves drag offsets", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const original = snapshot(preview);

    const sun = beginPreviewDrag(preview, { x: 234, y: 282 }, WIDTH, HEIGHT);
    const earth = beginPreviewDrag(preview, { x: 587, y: 327 }, WIDTH, HEIGHT);

    expect(sun?.objectId).toBe("sun");
    expect(earth?.objectId).toBe("earth");
    expect(sun?.startPosition).toEqual({ x: 0.28, y: 0.47 });
    expect(earth?.startPosition).toEqual({ x: 0.72, y: 0.53 });
    expect(sun?.startPointer.x).toBeCloseTo(234 / WIDTH);
    expect(earth?.startPointer.y).toBeCloseTo(327 / HEIGHT);
    expect(preview).toEqual(original);
  });

  it("does not start a drag for empty canvas and leaves all groups alone", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const original = snapshot(preview);

    expect(beginPreviewDrag(preview, { x: 400, y: 580 }, WIDTH, HEIGHT))
      .toBeNull();
    expect(preview).toEqual(original);
  });

  it("moves Sun's live dots and targets while leaving Earth's particle group untouched", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const sun = groupOf(preview, "sun");
    const earth = groupOf(preview, "earth");
    const sunBefore = sun.dots.map((dot) => ({ ...dot }));
    const earthBefore = earth.dots.map((dot) => ({ ...dot }));
    const oldScene = snapshot(preview).scene;
    const initialDotRefs = sun.dots.slice();
    const drag = beginPreviewDrag(preview, { x: 234, y: 282 }, WIDTH, HEIGHT)!;

    const moved = updatePreviewDrag(
      preview, drag, { x: 314, y: 342 }, WIDTH, HEIGHT
    );

    expect(positionOf(moved, "sun").x).toBeCloseTo(0.38, 10);
    expect(positionOf(moved, "sun").y).toBeCloseTo(0.57, 10);
    expect(positionOf(moved, "earth")).toEqual({ x: 0.72, y: 0.53 });
    expect(preview.scene).toEqual(oldScene);
    expect(moved.groups).toBe(preview.groups);
    expect(groupOf(moved, "sun").dots).toBe(sun.dots);
    expect(groupOf(moved, "earth").dots).toBe(earth.dots);
    expect(earth.dots).toEqual(earthBefore);

    sun.dots.forEach((dot, index) => {
      expect(dot).toBe(initialDotRefs[index]);
      expect(dot.id).toBe(sunBefore[index].id);
      expect(dot.x).toBeCloseTo(sunBefore[index].x + 80, 10);
      expect(dot.y).toBeCloseTo(sunBefore[index].y + 60, 10);
      expect(dot.targetX).toBeCloseTo(sunBefore[index].targetX + 80, 10);
      expect(dot.targetY).toBeCloseTo(sunBefore[index].targetY + 60, 10);
    });
  });

  it("never teleports an object when the pointer has not moved", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const before = snapshot(preview);
    const point = { x: 587, y: 327 };
    const drag = beginPreviewDrag(preview, point, WIDTH, HEIGHT)!;

    const unchanged = updatePreviewDrag(preview, drag, point, WIDTH, HEIGHT);

    expect(unchanged.scene).toEqual(preview.scene);
    expect(unchanged.groups).toBe(preview.groups);
    expect(preview).toEqual(before);
  });

  it("uses the original pointer anchor over repeated moves and clamps dragging", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const drag = beginPreviewDrag(preview, { x: 576, y: 318 }, WIDTH, HEIGHT)!;
    const oldIds = groupOf(preview, "earth").dots.map((dot) => dot.id);

    const far = updatePreviewDrag(
      preview, drag, { x: 5000, y: -3000 }, WIDTH, HEIGHT
    );
    expect(positionOf(far, "earth")).toEqual({ x: 1, y: 0 });

    const back = updatePreviewDrag(
      far, drag, { x: 616, y: 348 }, WIDTH, HEIGHT
    );
    expect(positionOf(back, "earth").x).toBeCloseTo(0.77, 10);
    expect(positionOf(back, "earth").y).toBeCloseTo(0.58, 10);
    expect(groupOf(back, "earth").dots.map((dot) => dot.id))
      .toEqual(oldIds);
  });

  it("keeps normalized drag intent across viewport resizing", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const drag = beginPreviewDrag(preview, { x: 576, y: 318 }, WIDTH, HEIGHT)!;
    resizeSolarSystemPreview(preview, 400, 300);
    const earth = groupOf(preview, "earth");
    const before = earth.dots.map((dot) => ({ ...dot }));

    const resizedMove = updatePreviewDrag(
      preview, drag, { x: 328, y: 189 }, 400, 300
    );

    expect(positionOf(resizedMove, "earth").x).toBeCloseTo(0.82, 10);
    expect(positionOf(resizedMove, "earth").y).toBeCloseTo(0.63, 10);
    earth.dots.forEach((dot, index) => {
      expect(dot.id).toBe(before[index].id);
      expect(dot.x).toBeCloseTo(before[index].x + 40, 10);
      expect(dot.y).toBeCloseTo(before[index].y + 30, 10);
    });
  });

  it("rejects invalid sessions and missing selected groups before mutating dots", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const drag = beginPreviewDrag(preview, { x: 576, y: 318 }, WIDTH, HEIGHT)!;
    const original = snapshot(preview);

    expect(() => updatePreviewDrag(
      preview, drag, { x: Infinity, y: 300 }, WIDTH, HEIGHT
    )).toThrow(RangeError);
    expect(() => updatePreviewDrag(
      preview, drag, { x: 650, y: 300 }, 0, HEIGHT
    )).toThrow(RangeError);
    expect(() => updatePreviewDrag(
      preview, { ...drag, objectId: "missing" },
      { x: 650, y: 300 }, WIDTH, HEIGHT
    )).toThrow(RangeError);

    const invalidPreview = {
      scene: preview.scene,
      groups: preview.groups.filter((group) => group.objectId !== "earth"),
    };
    expect(() => updatePreviewDrag(
      invalidPreview, drag, { x: 650, y: 300 }, WIDTH, HEIGHT
    )).toThrow(RangeError);
    expect(preview).toEqual(original);
  });
});
