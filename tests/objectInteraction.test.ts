import { describe, expect, it } from "vitest";

import {
  beginObjectDrag,
  moveObjectDrag,
  pickSceneObject,
} from "@/lib/objectInteraction";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";

const WIDTH = 800;
const HEIGHT = 600;

function makeCircle(
  id: string,
  x: number,
  y: number,
  scale = 0.5
): VisualObject {
  return createVisualObject({
    id,
    label: id,
    shape: "circle",
    position: { x, y },
    scale,
  });
}

function makeScene(objects: readonly VisualObject[] = [
  makeCircle("sun", 0.25, 0.5, 0.6),
  makeCircle("earth", 0.75, 0.5, 0.3),
]): MultiObjectScene {
  return createMultiObjectScene({
    id: "interaction",
    name: "Interactive scene",
    objects,
  });
}

function positionOf(scene: MultiObjectScene, id: string) {
  const object = scene.objects.find((item) => item.id === id);
  if (!object) throw new Error("Missing object " + id);
  return object.position;
}

describe("T13 object selection and dragging", () => {
  it("selects Sun or Earth by clicking anywhere inside its circular area", () => {
    const scene = makeScene();

    expect(pickSceneObject(scene, { x: 200, y: 300 }, WIDTH, HEIGHT))
      .toBe("sun");
    expect(pickSceneObject(scene, { x: 600, y: 300 }, WIDTH, HEIGHT))
      .toBe("earth");

    // Circles are made of perimeter dots, but their empty-looking centers
    // should still be easy to select without clicking an exact particle.
    expect(pickSceneObject(scene, { x: 230, y: 320 }, WIDTH, HEIGHT))
      .toBe("sun");
  });

  it("uses a pixel tolerance around shape edges but misses empty space", () => {
    const scene = makeScene();

    // Sun radius = 150 * 0.6 = 90 px; 7 px outside its perimeter.
    expect(pickSceneObject(scene, { x: 297, y: 300 }, WIDTH, HEIGHT, 8))
      .toBe("sun");
    expect(pickSceneObject(scene, { x: 297, y: 300 }, WIDTH, HEIGHT, 4))
      .toBeNull();
    expect(pickSceneObject(scene, { x: 400, y: 550 }, WIDTH, HEIGHT))
      .toBeNull();
  });

  it("picks the uppermost scene object when visual shapes overlap", () => {
    const scene = makeScene([
      makeCircle("bottom", 0.5, 0.5, 0.5),
      makeCircle("top", 0.5, 0.5, 0.3),
    ]);

    expect(pickSceneObject(scene, { x: 400, y: 300 }, WIDTH, HEIGHT))
      .toBe("top");
  });

  it("supports hit testing rotated squares and thin lines", () => {
    const square = makeScene([
      createVisualObject({
        id: "square",
        shape: "square",
        scale: 0.6,
        rotation: Math.PI / 4,
      }),
    ]);
    const line = makeScene([
      createVisualObject({
        id: "line",
        shape: "line",
        scale: 0.5,
      }),
    ]);

    expect(pickSceneObject(square, { x: 500, y: 300 }, WIDTH, HEIGHT, 0))
      .toBe("square");
    expect(pickSceneObject(square, { x: 550, y: 300 }, WIDTH, HEIGHT, 0))
      .toBeNull();

    expect(pickSceneObject(line, { x: 400, y: 307 }, WIDTH, HEIGHT, 8))
      .toBe("line");
    expect(pickSceneObject(line, { x: 400, y: 330 }, WIDTH, HEIGHT, 8))
      .toBeNull();
  });

  it("allows selecting a triangle's interior and rejects points outside it", () => {
    const scene = makeScene([
      createVisualObject({
        id: "triangle",
        shape: "triangle",
        position: { x: 0.5, y: 0.5 },
        scale: 0.7,
      }),
    ]);

    expect(pickSceneObject(scene, { x: 400, y: 300 }, WIDTH, HEIGHT, 0))
      .toBe("triangle");
    expect(pickSceneObject(scene, { x: 620, y: 300 }, WIDTH, HEIGHT, 0))
      .toBeNull();
  });

  it("stores a drag's original normalized pointer and object center", () => {
    const scene = makeScene();
    const drag = beginObjectDrag(
      scene, "earth", { x: 635, y: 320 }, WIDTH, HEIGHT
    );

    expect(drag).toEqual({
      objectId: "earth",
      startPointer: { x: 635 / WIDTH, y: 320 / HEIGHT },
      startPosition: { x: 0.75, y: 0.5 },
    });
  });

  it("keeps the grabbing offset so pointer-down never jumps an object", () => {
    const scene = makeScene();
    const grab = { x: 635, y: 320 };
    const drag = beginObjectDrag(scene, "earth", grab, WIDTH, HEIGHT);

    const unchanged = moveObjectDrag(scene, drag, grab, WIDTH, HEIGHT);
    expect(positionOf(unchanged, "earth")).toEqual({ x: 0.75, y: 0.5 });

    const moved = moveObjectDrag(
      scene, drag, { x: 675, y: 370 }, WIDTH, HEIGHT
    );
    expect(positionOf(moved, "earth").x).toBeCloseTo(0.8, 10);
    expect(positionOf(moved, "earth").y)
      .toBeCloseTo(0.5 + 50 / HEIGHT, 10);
  });

  it("moves only the selected object, without accumulating pointer drift", () => {
    const scene = makeScene();
    const snapshot = JSON.parse(JSON.stringify(scene));
    const drag = beginObjectDrag(
      scene, "sun", { x: 200, y: 300 }, WIDTH, HEIGHT
    );
    const dragSnapshot = JSON.parse(JSON.stringify(drag));

    const next = moveObjectDrag(
      scene, drag, { x: 320, y: 360 }, WIDTH, HEIGHT
    );
    const again = moveObjectDrag(
      next, drag, { x: 280, y: 330 }, WIDTH, HEIGHT
    );

    expect(positionOf(next, "sun").x).toBeCloseTo(0.4, 10);
    expect(positionOf(again, "sun").x).toBeCloseTo(0.35, 10);
    expect(positionOf(again, "sun").y).toBeCloseTo(0.55, 10);
    expect(positionOf(next, "earth")).toEqual({ x: 0.75, y: 0.5 });
    expect(positionOf(again, "earth")).toEqual({ x: 0.75, y: 0.5 });
    expect(scene).toEqual(snapshot);
    expect(drag).toEqual(dragSnapshot);
    expect(again).not.toBe(next);
  });

  it("clamps dragged object centers to canvas edges without going off-screen", () => {
    const scene = makeScene();
    const drag = beginObjectDrag(
      scene, "sun", { x: 200, y: 300 }, WIDTH, HEIGHT
    );

    const before = moveObjectDrag(
      scene, drag, { x: -10000, y: -2000 }, WIDTH, HEIGHT
    );
    const after = moveObjectDrag(
      scene, drag, { x: 10000, y: 2000 }, WIDTH, HEIGHT
    );
    expect(positionOf(before, "sun")).toEqual({ x: 0, y: 0 });
    expect(positionOf(after, "sun")).toEqual({ x: 1, y: 1 });
  });

  it("remains stable when the viewport is resized during an active drag", () => {
    const scene = makeScene();
    const drag = beginObjectDrag(
      scene, "earth", { x: 600, y: 300 }, WIDTH, HEIGHT
    );

    // Pointer remains at 75%, 50% in the newly resized 400 x 300 canvas.
    const samePosition = moveObjectDrag(
      scene, drag, { x: 300, y: 150 }, 400, 300
    );
    expect(positionOf(samePosition, "earth"))
      .toEqual({ x: 0.75, y: 0.5 });

    const shifted = moveObjectDrag(
      scene, drag, { x: 260, y: 180 }, 400, 300
    );
    expect(positionOf(shifted, "earth").x).toBeCloseTo(0.65, 10);
    expect(positionOf(shifted, "earth").y).toBeCloseTo(0.6, 10);
  });

  it("validates hit-testing, session creation and drag inputs without mutation", () => {
    const scene = makeScene();
    const snapshot = JSON.parse(JSON.stringify(scene));
    const p = { x: 200, y: 300 };

    expect(() => pickSceneObject(scene, p, 0, HEIGHT)).toThrow(RangeError);
    expect(() => pickSceneObject(scene, p, WIDTH, Infinity))
      .toThrow(RangeError);
    expect(() => pickSceneObject(scene, { x: NaN, y: 1 }, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => pickSceneObject(scene, p, WIDTH, HEIGHT, -1))
      .toThrow(RangeError);
    expect(() => pickSceneObject(scene, p, WIDTH, HEIGHT, Infinity))
      .toThrow(RangeError);
    expect(() => beginObjectDrag(scene, "missing", p, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => beginObjectDrag(scene, "sun", p, WIDTH, 0))
      .toThrow(RangeError);

    const drag = beginObjectDrag(scene, "sun", p, WIDTH, HEIGHT);
    expect(() => moveObjectDrag(scene, drag, { x: NaN, y: 300 }, WIDTH, HEIGHT))
      .toThrow(RangeError);
    expect(() => moveObjectDrag(scene, drag, p, -1, HEIGHT))
      .toThrow(RangeError);
    expect(scene).toEqual(snapshot);
  });
});
