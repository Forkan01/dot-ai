import { describe, expect, it, vi } from "vitest";

import { createShapeTargets } from "@/lib/dotEngine";
import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import {
  renderMultiObjectScene,
  type MultiObjectRenderContext,
} from "@/lib/multiObjectRenderer";
import { pickSceneObject } from "@/lib/objectInteraction";
import {
  getPreviewObjectProperties,
  setPreviewObjectProperties,
} from "@/lib/objectProperties";
import { beginPreviewDrag, updatePreviewDrag } from "@/lib/previewPointerInteraction";
import {
  addEditableObject,
  createEmptyEditableScene,
  removeEditableObject,
} from "@/lib/sceneEditor";
import { renderSelectionOutline, type SelectionOutlineContext } from "@/lib/selectionOutline";
import { resizeSolarSystemPreview } from "@/lib/solarSystemPreview";
import {
  createVisualObject,
  createVisualObjectTargets,
  getDotPrimitiveRadius,
} from "@/lib/visualObjects";

const W = 800;
const H = 600;

function addDot() {
  return addEditableObject(
    createEmptyEditableScene(),
    { shape: "dot" },
    W,
    H
  );
}

describe("T15 true single-Dot primitive", () => {
  it("generates one geometric target exactly at the canvas center", () => {
    expect(createShapeTargets("dot", 1, W, H))
      .toEqual([{ x: 400, y: 300 }]);
    expect(createShapeTargets("dot", 1, 400, 300))
      .toEqual([{ x: 200, y: 150 }]);
  });

  it("allows an empty dot group but rejects more than one particle", () => {
    expect(createShapeTargets("dot", 0, W, H)).toEqual([]);
    expect(() => createShapeTargets("dot", 2, W, H)).toThrow(RangeError);
    expect(() => createShapeTargets("dot", -1, W, H)).toThrow(RangeError);
    expect(() => createShapeTargets("dot", 1, 0, H)).toThrow(RangeError);
  });

  it("accepts a semantic Dot object and centers it at normalized coordinates", () => {
    const dot = createVisualObject({
      id: "anchor",
      label: "Anchor",
      shape: "dot",
      position: { x: 0.25, y: 0.75 },
      scale: 0.6,
      rotation: Math.PI / 3,
    });
    expect(dot.shape).toBe("dot");
    expect(createVisualObjectTargets(dot, 1, W, H))
      .toEqual([{ x: 200, y: 450 }]);
    expect(createVisualObjectTargets(dot, 1, 400, 300))
      .toEqual([{ x: 100, y: 225 }]);
  });

  it("creates exactly one visible independent dot with a stable numeric ID", () => {
    const editor = addDot();
    expect(editor.scene.objects).toHaveLength(1);
    expect(editor.scene.objects[0]).toMatchObject({
      id: "dot-1",
      shape: "dot",
      label: "Dot 1",
      position: { x: 0.5, y: 0.5 },
    });
    expect(editor.groups).toHaveLength(1);
    expect(editor.groups[0].objectId).toBe("dot-1");
    expect(editor.groups[0].dots).toHaveLength(1);
    expect(editor.groups[0].dots[0]).toMatchObject({
      id: 0, x: 400, y: 300, targetX: 400, targetY: 300, opacity: 1,
    });
    expect(editor.nextDotId).toBe(1);
    expect(editor.nextObjectSerial).toBe(2);
  });

  it("rejects dotCount other than exactly one without changing the input scene", () => {
    const editor = addDot();
    const snapshot = JSON.parse(JSON.stringify(editor));
    for (const dotCount of [0, 2, 8, -1, 1.5, Infinity, NaN]) {
      expect(() => addEditableObject(
        editor, { shape: "dot", dotCount }, W, H
      )).toThrow(RangeError);
    }
    expect(editor).toEqual(snapshot);
  });

  it("keeps fresh IDs for new single dots after deleting an earlier dot", () => {
    let editor = addDot();
    editor = removeEditableObject(editor, "dot-1");
    editor = addEditableObject(editor, { shape: "dot" }, W, H);
    expect(editor.scene.objects[0].id).toBe("dot-2");
    expect(editor.groups[0].dots.map(({ id }) => id)).toEqual([1]);
    expect(editor.nextDotId).toBe(2);
  });

  it("coexists with geometry shapes without sharing dots", () => {
    const dot = addDot();
    const withCircle = addEditableObject(
      dot, { shape: "circle", dotCount: 16 }, W, H
    );
    const all = withCircle.groups.flatMap((group) => group.dots);
    expect(withCircle.groups.map((group) => group.dots.length))
      .toEqual([1, 16]);
    expect(new Set(all.map((particle) => particle.id)).size).toBe(17);
    expect(withCircle.groups[0].dots).toBe(dot.groups[0].dots);
  });

  it("computes a visible Dot radius that responds to scale and viewport", () => {
    const small = getDotPrimitiveRadius(0.35, W, H);
    const large = getDotPrimitiveRadius(0.70, W, H);
    expect(small).toBeGreaterThan(3);
    expect(large).toBeCloseTo(small * 2);
    expect(getDotPrimitiveRadius(0.35, 400, 300)).toBeCloseTo(small / 2);
  });

  it("renders a single centered Dot and scales its visible radius", () => {
    const editor = addDot();
    const painted: { x: number; y: number; radius: number }[] = [];
    const ctx: MultiObjectRenderContext = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn((x: number, y: number, radius: number) => {
        painted.push({ x, y, radius });
      }),
      fill: vi.fn(),
      fillStyle: "#FFFFFF",
      globalAlpha: 1,
    };
    const snapshot = JSON.parse(JSON.stringify(editor));
    renderMultiObjectScene(ctx, editor.scene, editor.groups, W, H);
    expect(painted).toHaveLength(1);
    expect(painted[0]).toEqual({
      x: 400,
      y: 300,
      radius: getDotPrimitiveRadius(0.35, W, H),
    });

    const grown = setPreviewObjectProperties(editor, "dot-1", {
      scale: 0.7,
    }, W, H);
    painted.length = 0;
    renderMultiObjectScene(ctx, grown.scene, grown.groups, W, H);
    expect(painted[0].radius).toBeCloseTo(
      getDotPrimitiveRadius(0.7, W, H)
    );
    expect(grown.groups[0].dots[0].id).toBe(0);
    expect(editor.scene.objects[0].scale).toBe(0.35);
    expect(editor.scene).toEqual(snapshot.scene);
    expect(editor.groups[0].dots[0]).toMatchObject({
      id: 0, x: 400, y: 300,
    });
  });

  it("hit-tests only near the Dot rather than inside an invisible circle", () => {
    const editor = addDot();
    expect(pickSceneObject(editor.scene, { x: 400, y: 300 }, W, H))
      .toBe("dot-1");
    expect(pickSceneObject(editor.scene, { x: 440, y: 300 }, W, H))
      .toBeNull();
    expect(pickSceneObject(editor.scene, { x: 400, y: 300 }, W, H, 0))
      .toBe("dot-1");
  });

  it("dragging a Dot moves its single particle without a jump", () => {
    const editor = addDot();
    const drag = beginPreviewDrag(editor, { x: 400, y: 300 }, W, H);
    expect(drag?.objectId).toBe("dot-1");
    if (!drag) throw new Error("Dot hit test did not start dragging");
    const moved = updatePreviewDrag(editor, drag, { x: 440, y: 330 }, W, H);
    expect(moved.scene.objects[0].position)
      .toEqual({ x: 0.55, y: 0.55 });
    // Canvas coordinates are floating-point results of normalized drag
    // deltas. An error well below a pixel is not a visible jump.
    const particle = moved.groups[0].dots[0];
    expect(particle.id).toBe(0);
    expect(particle.x).toBeCloseTo(440, 10);
    expect(particle.y).toBeCloseTo(330, 10);
    // A direct drag moves the actual dot and its target together.
    expect(particle.targetX).toBe(particle.x);
    expect(particle.targetY).toBe(particle.y);
  });

  it("property edits retarget the one Dot without teleporting live coordinates", () => {
    const editor = addDot();
    const original = editor.groups[0].dots[0];
    const moved = setPreviewObjectProperties(editor, "dot-1", {
      x: 0.75, y: 0.25, scale: 0.8, rotationDegrees: 90,
    }, W, H);

    expect(moved.groups[0].dots[0]).toBe(original);
    expect(original).toMatchObject({
      id: 0, x: 400, y: 300, targetX: 600, targetY: 150,
    });
    expect(getPreviewObjectProperties(moved, "dot-1")).toMatchObject({
      x: 0.75, y: 0.25, scale: 0.8, rotationDegrees: 90,
    });
  });

  it("retains its identity while moving targets to a resized canvas", () => {
    const editor = addDot();
    const dot = editor.groups[0].dots[0];
    const current = { x: dot.x, y: dot.y, id: dot.id };
    resizeSolarSystemPreview(editor, 400, 300);
    expect(dot).toMatchObject(current);
    expect(dot.targetX).toBe(200);
    expect(dot.targetY).toBe(150);
  });

  it("renders selection feedback at the small Dot radius", () => {
    const editor = addDot();
    const ctx: SelectionOutlineContext = {
      save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(),
      arc: vi.fn(), stroke: vi.fn(), setLineDash: vi.fn(),
      strokeStyle: "#000000", lineWidth: 1,
    };
    renderSelectionOutline(ctx, editor.scene, "dot-1", W, H);
    expect(ctx.arc).toHaveBeenCalledExactlyOnceWith(
      400, 300, getDotPrimitiveRadius(0.35, W, H) + 12,
      0, Math.PI * 2
    );
  });

  it("keeps scene definitions serializable and the existing circle generator", () => {
    const editor = addDot();
    const scene = createMultiObjectScene(editor.scene);
    expect(JSON.parse(JSON.stringify(scene))).toEqual(scene);
    expect(createShapeTargets("circle", 64, W, H)).toHaveLength(64);
  });
});
