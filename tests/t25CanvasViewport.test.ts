import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { beginPreviewDrag, updatePreviewDrag } from "@/lib/previewPointerInteraction";
import {
  STUDENT_VIEWPORT_MIN_ZOOM,
  STUDENT_VIEWPORT_MAX_ZOOM,
  createStudentCanvasViewport,
  projectStudentCanvasPoint,
  unprojectStudentCanvasPoint,
  clientPointToStudentScene,
  zoomStudentCanvasViewport,
  panStudentCanvasViewport,
  frameStudentCanvasObject,
  resetStudentCanvasViewport,
  type StudentCanvasViewport,
} from "@/lib/studentCanvasViewport";

const WIDTH = 800;
const HEIGHT = 600;
const camera = (): StudentCanvasViewport => ({
  zoom: 2, offsetX: -150, offsetY: 90,
});
const bounds = { left: 70, top: 40, width: 400, height: 300 };

describe("T25-A2-B RED — real DOT camera projection and inverse pointer mapping", () => {
  it("starts with a detached identity camera and documented finite zoom range", () => {
    const a = createStudentCanvasViewport();
    const b = createStudentCanvasViewport();
    expect(a).toEqual({ zoom: 1, offsetX: 0, offsetY: 0 });
    expect(a).not.toBe(b);
    expect(STUDENT_VIEWPORT_MIN_ZOOM).toBe(0.5);
    expect(STUDENT_VIEWPORT_MAX_ZOOM).toBe(3);
  });

  it("projects intrinsic scene pixels through zoom and offset", () => {
    expect(projectStudentCanvasPoint(camera(), { x: 120, y: 160 }))
      .toEqual({ x: 90, y: 410 });
  });

  it("inverts a camera transform without touching the original scene point", () => {
    expect(unprojectStudentCanvasPoint(camera(), { x: 90, y: 410 }))
      .toEqual({ x: 120, y: 160 });
  });

  it("round trips distinct off-center scene points to floating-point precision", () => {
    const c = { zoom: 1.7, offsetX: -83, offsetY: 42 };
    for (const point of [{ x: 20.3, y: 140.75 }, { x: 680.8, y: 490.125 }]) {
      const roundtrip = unprojectStudentCanvasPoint(
        c, projectStudentCanvasPoint(c, point)
      );
      expect(roundtrip.x).toBeCloseTo(point.x, 9);
      expect(roundtrip.y).toBeCloseTo(point.y, 9);
    }
  });

  it("maps CSS-scaled pointer coordinates through inverse camera", () => {
    // Client 170/90 -> intrinsic screen 200/100 -> scene 175/5.
    expect(clientPointToStudentScene(
      170, 90, bounds, WIDTH, HEIGHT, camera()
    )).toEqual({ x: 175, y: 5 });
  });

  it("preserves pointer capture outside CSS bounds after zoom and pan", () => {
    const point = clientPointToStudentScene(
      20, 20, bounds, WIDTH, HEIGHT,
      { zoom: 2, offsetX: 50, offsetY: -20 }
    );
    expect(point).toEqual({ x: -75, y: -10 });
  });

  it("does not mistake CSS pixels for backing canvas pixels at identity", () => {
    expect(clientPointToStudentScene(
      170, 90, bounds, WIDTH, HEIGHT, createStudentCanvasViewport()
    )).toEqual({ x: 200, y: 100 });
  });

  it("handles nonuniform CSS scaling before inverse camera mapping", () => {
    expect(clientPointToStudentScene(
      200, 100, { left: 0, top: 0, width: 400, height: 200 },
      WIDTH, HEIGHT, { zoom: 2, offsetX: 0, offsetY: 0 }
    )).toEqual({ x: 200, y: 150 });
  });

  it("zooms at a specific anchor without moving the scene point under the cursor", () => {
    const before = camera(), anchor = { x: 300, y: 200 };
    const sceneAtAnchor = unprojectStudentCanvasPoint(before, anchor);
    const next = zoomStudentCanvasViewport(before, 1.25, WIDTH, HEIGHT, anchor);
    expect(next.zoom).toBeCloseTo(2.5);
    const screenAfter = projectStudentCanvasPoint(next, sceneAtAnchor);
    expect(screenAfter.x).toBeCloseTo(anchor.x, 9);
    expect(screenAfter.y).toBeCloseTo(anchor.y, 9);
  });

  it("anchors default zoom at the intrinsic canvas center", () => {
    const before = { zoom: 1, offsetX: -60, offsetY: 45 };
    const originalCenterScene = unprojectStudentCanvasPoint(
      before, { x: WIDTH / 2, y: HEIGHT / 2 }
    );
    const next = zoomStudentCanvasViewport(before, 1.5, WIDTH, HEIGHT);
    const centerAfter = projectStudentCanvasPoint(next, originalCenterScene);
    expect(centerAfter.x).toBeCloseTo(WIDTH / 2);
    expect(centerAfter.y).toBeCloseTo(HEIGHT / 2);
  });

  it("clamps zoom-in to the announced maximum", () => {
    const next = zoomStudentCanvasViewport(
      { zoom: 2.5, offsetX: -200, offsetY: 0 }, 4, WIDTH, HEIGHT
    );
    expect(next.zoom).toBe(STUDENT_VIEWPORT_MAX_ZOOM);
  });

  it("clamps zoom-out to the announced minimum", () => {
    const next = zoomStudentCanvasViewport(
      createStudentCanvasViewport(), 0.01, WIDTH, HEIGHT
    );
    expect(next.zoom).toBe(STUDENT_VIEWPORT_MIN_ZOOM);
  });

  it("does not move scene framing at an already-reached zoom bound", () => {
    const before = { zoom: 3, offsetX: 23, offsetY: -40 };
    const after = zoomStudentCanvasViewport(before, 1.5, WIDTH, HEIGHT);
    expect(after).toEqual(before);
    expect(after).not.toBe(before);
  });

  it("pans in intrinsic screen pixels without changing zoom", () => {
    const next = panStudentCanvasViewport(camera(), 35, -42);
    expect(next).toEqual({ zoom: 2, offsetX: -115, offsetY: 48 });
  });

  it("preserves a project's intrinsic coordinates while pan direction changes", () => {
    const before = camera(), dot = { x: 225, y: 180 };
    const displayed = projectStudentCanvasPoint(before, dot);
    const after = panStudentCanvasViewport(before, -80, 22);
    const moved = projectStudentCanvasPoint(after, dot);
    expect(moved.x - displayed.x).toBeCloseTo(-80);
    expect(moved.y - displayed.y).toBeCloseTo(22);
    expect(dot).toEqual({ x: 225, y: 180 });
  });

  it("centers a live normalized selected-object position without changing zoom", () => {
    const next = frameStudentCanvasObject(camera(), { x: 0.72, y: 0.53 }, WIDTH, HEIGHT);
    expect(next.zoom).toBe(2);
    const point = projectStudentCanvasPoint(next, { x: WIDTH * 0.72, y: HEIGHT * 0.53 });
    expect(point.x).toBeCloseTo(WIDTH / 2);
    expect(point.y).toBeCloseTo(HEIGHT / 2);
  });

  it("frames selected objects even after previous arbitrary pans", () => {
    const moved = panStudentCanvasViewport(camera(), 120, -350);
    const framed = frameStudentCanvasObject(moved, { x: 0.28, y: 0.47 }, WIDTH, HEIGHT);
    const point = projectStudentCanvasPoint(framed, { x: WIDTH * 0.28, y: HEIGHT * 0.47 });
    expect(point).toEqual({ x: WIDTH / 2, y: HEIGHT / 2 });
  });

  it("reset completely restores scene framing without altering input", () => {
    const before = camera(), snapshot = JSON.stringify(before);
    expect(resetStudentCanvasViewport()).toEqual(createStudentCanvasViewport());
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it("produces detached, deterministic and immutable camera results", () => {
    const before = camera(), snapshot = JSON.stringify(before);
    const a = zoomStudentCanvasViewport(before, 1.2, WIDTH, HEIGHT);
    const b = zoomStudentCanvasViewport(before, 1.2, WIDTH, HEIGHT);
    expect(a).toEqual(b);
    expect(a).not.toBe(before);
    expect(a).not.toBe(b);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it("rejects zero, negative, NaN, or infinite camera zoom", () => {
    for (const zoom of [0, -1, NaN, Infinity]) {
      expect(() => projectStudentCanvasPoint(
        { ...camera(), zoom }, { x: 1, y: 2 }
      )).toThrow(RangeError);
    }
  });

  it("rejects nonfinite camera offsets or scene/screen coordinates", () => {
    expect(() => projectStudentCanvasPoint(
      { ...camera(), offsetY: Infinity }, { x: 1, y: 2 }
    )).toThrow(RangeError);
    expect(() => unprojectStudentCanvasPoint(
      camera(), { x: NaN, y: 2 }
    )).toThrow(RangeError);
  });

  it("rejects invalid backing dimensions, CSS bounds, or client points", () => {
    expect(() => clientPointToStudentScene(
      NaN, 12, bounds, WIDTH, HEIGHT, camera()
    )).toThrow(RangeError);
    expect(() => clientPointToStudentScene(
      100, 80, { ...bounds, width: 0 }, WIDTH, HEIGHT, camera()
    )).toThrow(RangeError);
    expect(() => clientPointToStudentScene(
      100, 80, bounds, -1, HEIGHT, camera()
    )).toThrow(RangeError);
  });

  it("rejects invalid zoom factors, viewport sizes and anchors", () => {
    expect(() => zoomStudentCanvasViewport(camera(), 0, WIDTH, HEIGHT)).toThrow(RangeError);
    expect(() => zoomStudentCanvasViewport(camera(), Infinity, WIDTH, HEIGHT)).toThrow(RangeError);
    expect(() => zoomStudentCanvasViewport(camera(), 1.5, 0, HEIGHT)).toThrow(RangeError);
    expect(() => zoomStudentCanvasViewport(
      camera(), 1.5, WIDTH, HEIGHT, { x: Infinity, y: 2 }
    )).toThrow(RangeError);
  });

  it("rejects nonfinite pan distances and camera-overflow results", () => {
    expect(() => panStudentCanvasViewport(camera(), NaN, 3)).toThrow(RangeError);
    expect(() => panStudentCanvasViewport(camera(), 2, Infinity)).toThrow(RangeError);
    expect(() => panStudentCanvasViewport(
      { zoom: 1, offsetX: Number.MAX_VALUE, offsetY: 0 }, Number.MAX_VALUE, 0
    )).toThrow(RangeError);
  });

  it("rejects invalid normalized frame coordinates or dimensions", () => {
    expect(() => frameStudentCanvasObject(camera(), { x: -0.1, y: 0.5 }, WIDTH, HEIGHT)).toThrow(RangeError);
    expect(() => frameStudentCanvasObject(camera(), { x: 0.4, y: NaN }, WIDTH, HEIGHT)).toThrow(RangeError);
    expect(() => frameStudentCanvasObject(camera(), { x: 0.4, y: 0.5 }, 0, HEIGHT)).toThrow(RangeError);
  });

  it("avoids network, storage or browser globals for pure camera math", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      projectStudentCanvasPoint(camera(), { x: 1, y: 2 });
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
  it("hit-tests the original Earth object from a zoomed and panned client pointer", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const view = { zoom: 1.5, offsetX: -180, offsetY: -190 };
    const screen = projectStudentCanvasPoint(view, { x: 587, y: 327 });
    const scene = clientPointToStudentScene(
      bounds.left + screen.x / 2, bounds.top + screen.y / 2,
      bounds, WIDTH, HEIGHT, view
    );
    const before = JSON.stringify(preview);
    const drag = beginPreviewDrag(preview, scene, WIDTH, HEIGHT);
    expect(drag?.objectId).toBe("earth");
    expect(scene.x).toBeCloseTo(587, 8);
    expect(scene.y).toBeCloseTo(327, 8);
    expect(JSON.stringify(preview)).toBe(before);
  });

  it("moves the selected object's real geometry by inverse zoom, keeping other dots intact", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const view = { zoom: 1.5, offsetX: -180, offsetY: -190 };
    const startScreen = projectStudentCanvasPoint(view, { x: 587, y: 327 });
    const clientToScene = (screenX: number, screenY: number) =>
      clientPointToStudentScene(
        bounds.left + screenX / 2, bounds.top + screenY / 2,
        bounds, WIDTH, HEIGHT, view
      );
    const session = beginPreviewDrag(
      preview, clientToScene(startScreen.x, startScreen.y),
      WIDTH, HEIGHT
    );
    expect(session?.objectId).toBe("earth");
    const sunBefore = JSON.stringify(preview.groups[0].dots);
    const idsBefore = preview.groups[1].dots.map((dot) => dot.id);
    const moved = updatePreviewDrag(
      preview, session!,
      clientToScene(startScreen.x + 60, startScreen.y + 30),
      WIDTH, HEIGHT
    );
    const earth = moved.scene.objects.find((object) => object.id === "earth")!;
    expect(earth.position.x).toBeCloseTo(0.77, 8); // 60 / 1.5 / 800
    expect(earth.position.y).toBeCloseTo(0.5633333333, 8); // 30 / 1.5 / 600
    expect(JSON.stringify(moved.groups[0].dots)).toBe(sunBefore);
    expect(moved.groups[1].dots.map((dot) => dot.id)).toEqual(idsBefore);
  });

  it("zoom, pan and frame never edit scene geometry or the underlying DOT particles", () => {
    const preview = createSolarSystemPreview(WIDTH, HEIGHT);
    const before = JSON.stringify(preview);
    const zoomed = zoomStudentCanvasViewport(
      createStudentCanvasViewport(), 1.5, WIDTH, HEIGHT
    );
    const panned = panStudentCanvasViewport(zoomed, -40, 70);
    const framed = frameStudentCanvasObject(
      panned, preview.scene.objects[1].position, WIDTH, HEIGHT
    );
    expect(framed.zoom).toBe(1.5);
    expect(JSON.stringify(preview)).toBe(before);
  });

});
