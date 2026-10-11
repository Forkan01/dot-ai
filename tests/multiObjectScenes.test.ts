import { describe, expect, it } from "vitest";

import type { Dot } from "@/lib/dotEngine";
import {
  beginDotTransition,
  updateDotTransition,
} from "@/lib/dotTransition";
import {
  applyMultiObjectScene,
  createMultiObjectScene,
  updateMultiObjectSceneObject,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import {
  createVisualObject,
  createVisualObjectTargets,
  type VisualObject,
} from "@/lib/visualObjects";

function makeDot(id: number, x: number, y = 300): Dot {
  return { id, x, y, targetX: x, targetY: y, radius: 3, opacity: 1 };
}

function makeObjects(): [VisualObject, VisualObject] {
  return [
    createVisualObject({
      id: "sun",
      label: "Sun",
      shape: "circle",
      position: { x: 0.25, y: 0.5 },
      scale: 0.25,
    }),
    createVisualObject({
      id: "earth",
      label: "Earth",
      shape: "circle",
      position: { x: 0.75, y: 0.5 },
      scale: 0.25,
    }),
  ];
}

function makeScene() {
  return createMultiObjectScene({
    id: "solar-system",
    name: "Solar System",
    objects: makeObjects(),
  });
}

function targets(dots: readonly Dot[]) {
  return dots.map((dot) => ({ x: dot.targetX, y: dot.targetY }));
}

function expectPointsNear(
  actual: readonly { x: number; y: number }[],
  expected: readonly { x: number; y: number }[]
) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((p, i) => {
    expect(p.x).toBeCloseTo(expected[i].x, 8);
    expect(p.y).toBeCloseTo(expected[i].y, 8);
  });
}

describe("T11 multi-object scenes", () => {
  it("creates a serializable scene with multiple independent objects in order", () => {
    const scene = makeScene();

    expect(scene.id).toBe("solar-system");
    expect(scene.name).toBe("Solar System");
    expect(scene.objects.map((object) => object.id)).toEqual(["sun", "earth"]);
    expect(scene.objects.map((object) => object.label)).toEqual(["Sun", "Earth"]);
    expect(JSON.parse(JSON.stringify(scene))).toEqual(scene);
  });

  it("copies input objects and positions rather than sharing mutable references", () => {
    const [sun, earth] = makeObjects();
    const objects = [sun, earth];
    const scene = createMultiObjectScene({
      id: "copied", name: "Copied", objects,
    });

    expect(scene.objects).not.toBe(objects);
    expect(scene.objects[0]).not.toBe(sun);
    expect(scene.objects[0].position).not.toBe(sun.position);

    // Modifying caller-owned input must not change the scene.
    objects.reverse();
    (sun.position as { x: number }).x = 0.9;
    expect(scene.objects.map((object) => object.id)).toEqual(["sun", "earth"]);
    expect(scene.objects[0].position.x).toBe(0.25);
  });

  it("rejects empty scene IDs/names, duplicate object IDs and invalid objects", () => {
    const [sun, earth] = makeObjects();

    for (const id of ["", "  "]) {
      expect(() =>
        createMultiObjectScene({ id, name: "Test", objects: [sun] })
      ).toThrow(RangeError);
    }
    for (const name of ["", "\t  "]) {
      expect(() =>
        createMultiObjectScene({ id: "valid", name, objects: [sun] })
      ).toThrow(RangeError);
    }

    expect(() =>
      createMultiObjectScene({
        id: "duplicate", name: "Test", objects: [sun, sun],
      })
    ).toThrow(RangeError);

    expect(() =>
      createMultiObjectScene({
        id: "malformed", name: "Test",
        objects: [earth, { ...sun, position: { x: NaN, y: 0.5 } }],
      })
    ).toThrow(RangeError);
  });

  it("immutably updates only the specified object and preserves its identity", () => {
    const scene = makeScene();
    const before = JSON.parse(JSON.stringify(scene));
    const updated = updateMultiObjectSceneObject(scene, "earth", {
      position: { x: 0.6, y: 0.65 },
      scale: 0.4,
      rotation: Math.PI / 3,
    });

    expect(updated).not.toBe(scene);
    expect(updated.objects).not.toBe(scene.objects);
    expect(updated.objects[0]).toEqual(scene.objects[0]);
    expect(updated.objects[1]).toMatchObject({
      id: "earth",
      label: "Earth",
      shape: "circle",
      position: { x: 0.6, y: 0.65 },
      scale: 0.4,
      rotation: Math.PI / 3,
    });
    expect(scene).toEqual(before);
  });

  it("rejects updating an unknown object or applying invalid object changes", () => {
    const scene = makeScene();
    const before = JSON.parse(JSON.stringify(scene));

    expect(() =>
      updateMultiObjectSceneObject(scene, "moon", { scale: 1 })
    ).toThrow(RangeError);
    expect(() =>
      updateMultiObjectSceneObject(scene, "earth", { scale: -1 })
    ).toThrow(RangeError);
    expect(scene).toEqual(before);
  });

  it("optimally matches dots independently inside each named object group", () => {
    const scene = makeScene();
    const sunTargets = createVisualObjectTargets(scene.objects[0], 4, 800, 600);
    const earthTargets = createVisualObjectTargets(scene.objects[1], 4, 800, 600);
    const sunDots = [...sunTargets].reverse().map((p, i) => makeDot(i, p.x, p.y));
    const earthDots = [...earthTargets].reverse().map((p, i) =>
      makeDot(i + 4, p.x, p.y)
    );
    const groups: SceneDotGroup[] = [
      { objectId: "earth", dots: earthDots }, // Group ordering is arbitrary.
      { objectId: "sun", dots: sunDots },
    ];
    const before = groups.map((group) =>
      group.dots.map(({ id, x, y, radius, opacity }) => ({ id, x, y, radius, opacity }))
    );

    applyMultiObjectScene(scene, groups, 800, 600);

    expectPointsNear(targets(sunDots), [...sunTargets].reverse());
    expectPointsNear(targets(earthDots), [...earthTargets].reverse());
    expect(groups.map((group) =>
      group.dots.map(({ id, x, y, radius, opacity }) => ({ id, x, y, radius, opacity }))
    )).toEqual(before);
  });

  it("moves Earth without altering Sun's assigned targets or particles", () => {
    const scene = makeScene();
    const sunDots = createVisualObjectTargets(scene.objects[0], 4, 800, 600)
      .map((point, i) => makeDot(i, point.x, point.y));
    const earthDots = createVisualObjectTargets(scene.objects[1], 4, 800, 600)
      .map((point, i) => makeDot(i + 4, point.x, point.y));
    const groups = [
      { objectId: "sun", dots: sunDots },
      { objectId: "earth", dots: earthDots },
    ];

    applyMultiObjectScene(scene, groups, 800, 600);
    const initialSunDots = sunDots.map((dot) => ({ ...dot }));
    const earthBefore = targets(earthDots);
    const moved = updateMultiObjectSceneObject(scene, "earth", {
      position: { x: 0.6, y: 0.75 },
    });
    applyMultiObjectScene(moved, groups, 800, 600);

    expect(sunDots).toEqual(initialSunDots);
    expect(targets(earthDots)).not.toEqual(earthBefore);
    const newEarthTargets = createVisualObjectTargets(moved.objects[1], 4, 800, 600);
    expect(targets(earthDots).map((p) => JSON.stringify(p)).sort()).toEqual(
      newEarthTargets.map((p) => JSON.stringify(p)).sort()
    );
  });

  it("supports different dot budgets per object, including zero-dot groups", () => {
    const scene = createMultiObjectScene({
      id: "three", name: "Three objects",
      objects: [
        ...makeObjects(),
        createVisualObject({ id: "connector", shape: "line" }),
      ],
    });
    const sunDots = [makeDot(0, 0)];
    const earthDots = [makeDot(1, 10), makeDot(2, 20), makeDot(3, 30)];
    const groups = [
      { objectId: "sun", dots: sunDots },
      { objectId: "earth", dots: earthDots },
      { objectId: "connector", dots: [] },
    ];

    applyMultiObjectScene(scene, groups, 800, 600);

    expectPointsNear(targets(sunDots),
      createVisualObjectTargets(scene.objects[0], 1, 800, 600));
    expect(targets(earthDots)).toHaveLength(3);
    expect(groups[2].dots).toEqual([]);
    expect(() => applyMultiObjectScene(
      createMultiObjectScene({ id: "empty", name: "Empty", objects: [] }),
      [], 800, 600
    )).not.toThrow();
  });

  it("rejects missing, extra and duplicate dot groups", () => {
    const scene = makeScene();
    const sunDots = [makeDot(0, 10)];
    const earthDots = [makeDot(1, 20)];

    for (const groups of [
      [{ objectId: "sun", dots: sunDots }],
      [{ objectId: "sun", dots: sunDots }, { objectId: "sun", dots: earthDots }],
      [
        { objectId: "sun", dots: sunDots },
        { objectId: "earth", dots: earthDots },
        { objectId: "moon", dots: [] },
      ],
    ]) {
      expect(() => applyMultiObjectScene(scene, groups, 800, 600))
        .toThrow(RangeError);
    }
  });

  it("rejects shared dot references and duplicate dot IDs across groups", () => {
    const scene = makeScene();
    const shared = makeDot(5, 20);

    expect(() =>
      applyMultiObjectScene(scene, [
        { objectId: "sun", dots: [shared] },
        { objectId: "earth", dots: [shared] },
      ], 800, 600)
    ).toThrow(RangeError);

    expect(() =>
      applyMultiObjectScene(scene, [
        { objectId: "sun", dots: [makeDot(7, 20)] },
        { objectId: "earth", dots: [makeDot(7, 500)] },
      ], 800, 600)
    ).toThrow(RangeError);
  });

  it("validates all groups before changing any target (atomic failure)", () => {
    const scene = makeScene();
    const sun = makeDot(1, 10);
    const earth = makeDot(2, NaN);
    sun.targetX = 999;
    sun.targetY = 888;
    const groups = [
      { objectId: "sun", dots: [sun] },
      { objectId: "earth", dots: [earth] },
    ];
    const before = sun.targetX;

    expect(() => applyMultiObjectScene(scene, groups, 800, 600))
      .toThrow(RangeError);
    expect(sun.targetX).toBe(before);
    expect(sun.targetY).toBe(888);

    earth.x = 50;
    expect(() => applyMultiObjectScene(scene, groups, 0, 600))
      .toThrow(RangeError);
    expect(sun.targetX).toBe(before);
  });

  it("allows independent mid-transition retargeting without teleporting", () => {
    const scene = makeScene();
    const sunPosition = createVisualObjectTargets(scene.objects[0], 1, 800, 600)[0];
    const earthPosition = createVisualObjectTargets(scene.objects[1], 1, 800, 600)[0];
    const sun = makeDot(0, sunPosition.x, sunPosition.y);
    const earth = makeDot(1, earthPosition.x, earthPosition.y);
    const groups = [
      { objectId: "sun", dots: [sun] },
      { objectId: "earth", dots: [earth] },
    ];

    const moved = updateMultiObjectSceneObject(scene, "earth", {
      position: { x: 0.55, y: 0.5 },
    });
    applyMultiObjectScene(moved, groups, 800, 600);

    const transition = beginDotTransition([sun, earth], 1000, 0, "ease-in-out");
    updateDotTransition(transition, 500);

    const midEarthX = earth.x;
    const midSunX = sun.x;
    applyMultiObjectScene(scene, groups, 800, 600);

    // Retargeting changes only destinations, never live particle positions.
    expect(earth.x).toBe(midEarthX);
    expect(sun.x).toBe(midSunX);
    expect(sun.targetX).toBeCloseTo(sunPosition.x, 8);
    expect(earth.targetX).toBeCloseTo(earthPosition.x, 8);

    const next = beginDotTransition([sun, earth], 1000, 500, "ease-in-out");
    updateDotTransition(next, 1500);
    expect(earth.x).toBeCloseTo(earthPosition.x, 8);
    expect(sun.x).toBeCloseTo(sunPosition.x, 8);
  });
});
