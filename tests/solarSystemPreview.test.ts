import { describe, expect, it } from "vitest";

import { beginDotTransition, updateDotTransition } from "@/lib/dotTransition";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
} from "@/lib/solarSystemPreview";
import { createVisualObjectTargets } from "@/lib/visualObjects";

function getGroup(
  preview: ReturnType<typeof createSolarSystemPreview>,
  objectId: string
) {
  const group = preview.groups.find((item) => item.objectId === objectId);
  if (!group) throw new Error("Missing preview group: " + objectId);
  return group;
}

function targetSet(
  dots: readonly { targetX: number; targetY: number }[]
): string[] {
  return dots.map((dot) =>
    [dot.targetX.toFixed(7), dot.targetY.toFixed(7)].join(",")
  ).sort();
}

describe("T12 interactive Sun/Earth preview integration", () => {
  it("creates two objects with independent groups and 100 globally unique dots", () => {
    const preview = createSolarSystemPreview(800, 600);

    expect(preview.scene.id).toBe("solar-system-preview");
    expect(preview.scene.objects.map((object) => object.id))
      .toEqual(["sun", "earth"]);
    expect(preview.scene.objects.map((object) => object.label))
      .toEqual(["Sun", "Earth"]);
    expect(preview.groups.map((group) => group.objectId))
      .toEqual(["sun", "earth"]);
    expect(getGroup(preview, "sun").dots).toHaveLength(64);
    expect(getGroup(preview, "earth").dots).toHaveLength(36);

    const allDots = preview.groups.flatMap((group) => group.dots);
    expect(new Set(allDots.map((dot) => dot.id)).size).toBe(100);
    expect(new Set(allDots).size).toBe(100);
  });

  it("initializes both dot shapes at live targets so they are visible immediately", () => {
    const preview = createSolarSystemPreview(800, 600);

    for (const object of preview.scene.objects) {
      const dots = getGroup(preview, object.id).dots;
      const expectedTargets = createVisualObjectTargets(
        object, dots.length, 800, 600
      );

      expect(targetSet(dots)).toEqual(
        expectedTargets.map((target) =>
          [target.x.toFixed(7), target.y.toFixed(7)].join(",")
        ).sort()
      );
      for (const dot of dots) {
        expect(dot.x).toBe(dot.targetX);
        expect(dot.y).toBe(dot.targetY);
        expect(dot.opacity).toBe(1);
      }
    }
  });

  it("uses responsive canvas coordinates, with no browser or random dependencies", () => {
    const full = createSolarSystemPreview(800, 600);
    const half = createSolarSystemPreview(400, 300);

    for (const objectId of ["sun", "earth"]) {
      const fullDots = getGroup(full, objectId).dots;
      const halfDots = getGroup(half, objectId).dots;

      const fullTargets = fullDots.map((dot) =>
        [(dot.targetX / 2).toFixed(7), (dot.targetY / 2).toFixed(7)].join(",")
      ).sort();

      expect(targetSet(halfDots)).toEqual(fullTargets);
    }
  });

  it("moves Earth without changing Sun dots, live positions, or old scene data", () => {
    const preview = createSolarSystemPreview(800, 600);
    const sunDots = getGroup(preview, "sun").dots;
    const earthDots = getGroup(preview, "earth").dots;
    const sunSnapshot = sunDots.map((dot) => ({ ...dot }));
    const earthPositions = earthDots.map((dot) => [dot.x, dot.y]);
    const oldScene = JSON.parse(JSON.stringify(preview.scene));
    const originalEarthTargets = targetSet(earthDots);

    const moved = movePreviewEarth(
      preview, { x: 0.64, y: 0.62 }, 800, 600
    );

    expect(moved.scene.objects[0]).toEqual(preview.scene.objects[0]);
    expect(moved.scene.objects[1].position).toEqual({ x: 0.64, y: 0.62 });
    expect(preview.scene).toEqual(oldScene);
    expect(sunDots).toEqual(sunSnapshot);
    expect(getGroup(moved, "sun").dots).toBe(sunDots);
    expect(getGroup(moved, "earth").dots).toBe(earthDots);
    expect(earthDots.map((dot) => [dot.x, dot.y])).toEqual(earthPositions);
    expect(targetSet(earthDots)).not.toEqual(originalEarthTargets);
  });

  it("retargets during a transition without teleporting any dots", () => {
    const preview = createSolarSystemPreview(800, 600);
    const moved = movePreviewEarth(preview, { x: 0.6, y: 0.55 }, 800, 600);
    const dots = moved.groups.flatMap((group) => group.dots);
    const first = beginDotTransition(dots, 1000, 0, "ease-in-out");

    updateDotTransition(first, 500);
    const midPositions = dots.map((dot) => [dot.x, dot.y]);

    const movedAgain = movePreviewEarth(
      moved, { x: 0.81, y: 0.4 }, 800, 600
    );
    expect(dots.map((dot) => [dot.x, dot.y])).toEqual(midPositions);

    const second = beginDotTransition(dots, 1000, 500, "ease-in-out");
    expect(updateDotTransition(second, 1500)).toBe(true);
    for (const dot of dots) {
      expect(dot.x).toBe(dot.targetX);
      expect(dot.y).toBe(dot.targetY);
    }
    expect(movedAgain.scene.objects[1].position)
      .toEqual({ x: 0.81, y: 0.4 });
  });

  it("reassigns resized targets without moving live dots or changing ownership", () => {
    const preview = createSolarSystemPreview(800, 600);
    const idsBefore = preview.groups.map((group) =>
      group.dots.map((dot) => dot.id)
    );
    const liveBefore = preview.groups.map((group) =>
      group.dots.map((dot) => [dot.x, dot.y])
    );

    resizeSolarSystemPreview(preview, 400, 300);

    expect(preview.groups.map((group) =>
      group.dots.map((dot) => dot.id)
    )).toEqual(idsBefore);
    expect(preview.groups.map((group) =>
      group.dots.map((dot) => [dot.x, dot.y])
    )).toEqual(liveBefore);

    for (const object of preview.scene.objects) {
      const dots = getGroup(preview, object.id).dots;
      const expected = createVisualObjectTargets(
        object, dots.length, 400, 300
      );
      expect(targetSet(dots)).toEqual(expected.map((point) =>
        [point.x.toFixed(7), point.y.toFixed(7)].join(",")
      ).sort());
    }
  });

  it("rejects invalid dimensions and Earth coordinates without partial updates", () => {
    expect(() => createSolarSystemPreview(0, 600)).toThrow(RangeError);
    expect(() => createSolarSystemPreview(800, Infinity)).toThrow(RangeError);

    const preview = createSolarSystemPreview(800, 600);
    const before = JSON.parse(JSON.stringify(preview));

    expect(() => movePreviewEarth(
      preview, { x: NaN, y: 0.5 }, 800, 600
    )).toThrow(RangeError);
    expect(() => movePreviewEarth(
      preview, { x: 0.7, y: 0.6 }, 0, 600
    )).toThrow(RangeError);
    expect(() => resizeSolarSystemPreview(
      preview, 800, -1
    )).toThrow(RangeError);
    expect(preview).toEqual(before);
  });
});
