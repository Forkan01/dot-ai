import { describe, expect, it, vi } from "vitest";
import {
  beginInfographicPointerGesture,
  clientPointToInfographic,
  commitInfographicPointerGesture,
  previewInfographicPointerGesture,
} from "@/lib/infographicDirectManipulation";
import {
  createInfographicEditor,
  applyInfographicEdit,
  undoInfographicEdit,
  redoInfographicEdit,
} from "@/lib/infographicEditor";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import { exportInfographicDemoJson, importInfographicDemoJson } from "@/lib/infographicPortableDemo";
import { createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

const W = 800;
const H = 600;
const scene = () => createInfographicLiveFrame(0, W, H).scene;
const point = (x: number, y: number) => ({ x, y });
function layer(): DotInfographicLayerV1 {
  return {
    nodes: [
      { id: "text", kind: "text", role: "heading", text: "Move me",
        box: { x: 0.1, y: 0.2, width: 0.3, height: 0.2 } },
      { id: "panel", kind: "panel", role: "callout",
        box: { x: 0.5, y: 0.2, width: 0.25, height: 0.35 } },
      { id: "earth-ref", kind: "primitive-ref", role: "illustration", objectId: "earth" },
    ],
    links: [{ id: "edge", from: "text", to: "earth-ref", relation: "explains" }],
  };
}
const editor = () => createInfographicEditor(layer(), scene());
const begin = (nodeId = "text", mode: "move" | "resize-se" = "move") =>
  beginInfographicPointerGesture(layer(), nodeId, mode, point(130, 170), W, H);

describe("T24-H RED — direct semantic pointer geometry", () => {
  it("converts CSS-scaled client points into infographic viewport coordinates", () => {
    expect(clientPointToInfographic(170, 90,
      { left: 70, top: 40, width: 400, height: 300 }, W, H))
      .toEqual(point(200, 100));
  });

  it("preserves pointer positions beyond canvas bounds until clamped during gestures", () => {
    expect(clientPointToInfographic(20, 20,
      { left: 70, top: 40, width: 400, height: 300 }, W, H))
      .toEqual(point(-100, -40));
  });

  it("rejects non-finite browser positions, zero bounds and invalid viewport dimensions", () => {
    const bounds = { left: 0, top: 0, width: 400, height: 300 };
    for (const [x, y, rect, w, h] of [
      [NaN, 30, bounds, W, H],
      [40, Infinity, bounds, W, H],
      [20, 20, { ...bounds, width: 0 }, W, H],
      [20, 20, { ...bounds, left: NaN }, W, H],
      [20, 20, bounds, 0, H],
      [20, 20, bounds, W, Infinity],
    ] as const) {
      expect(() => clientPointToInfographic(x, y, rect, w, h))
        .toThrow(/pointer|bounds|viewport|finite|positive|invalid/i);
    }
  });

  it("begins a text move using the original normalized box without mutating it", () => {
    const source = layer();
    const before = JSON.stringify(source);
    const gesture = beginInfographicPointerGesture(
      source, "text", "move", point(130, 170), W, H
    );
    expect(gesture).toMatchObject({
      nodeId: "text", mode: "move", start: point(130, 170),
      originalBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.2 },
      width: W, height: H,
    });
    expect(JSON.stringify(source)).toBe(before);
  });

  it("moves text with consistent normalized x/y and preserves width/height", () => {
    const box = previewInfographicPointerGesture(begin(), point(210, 230));
    expect(box.x).toBeCloseTo(0.2, 9);
    expect(box.y).toBeCloseTo(0.3, 9);
    expect(box.width).toBeCloseTo(0.3, 9);
    expect(box.height).toBeCloseTo(0.2, 9);
  });

  it("clamps movement at all four viewport edges without changing box size", () => {
    const gesture = begin();
    expect(previewInfographicPointerGesture(gesture, point(-5000, -5000)))
      .toMatchObject({ x: 0, y: 0, width: 0.3, height: 0.2 });
    const max = previewInfographicPointerGesture(gesture, point(5000, 5000));
    expect(max.x).toBeCloseTo(0.7, 9);
    expect(max.y).toBeCloseTo(0.8, 9);
  });

  it("resizes text southeast while keeping the original top-left position", () => {
    const gesture = begin("text", "resize-se");
    const box = previewInfographicPointerGesture(gesture, point(250, 260));
    expect(box.x).toBe(0.1);
    expect(box.y).toBe(0.2);
    expect(box.width).toBeCloseTo(0.45, 9);
    expect(box.height).toBeCloseTo(0.35, 9);
  });

  it("prevents inverted or zero-sized boxes and caps resize at viewport edges", () => {
    const gesture = begin("panel", "resize-se");
    const tiny = previewInfographicPointerGesture(gesture, point(-9000, -9000));
    const huge = previewInfographicPointerGesture(gesture, point(9000, 9000));
    expect(tiny.x).toBe(0.5);
    expect(tiny.y).toBe(0.2);
    expect(tiny.width).toBeGreaterThan(0);
    expect(tiny.height).toBeGreaterThan(0);
    expect(huge.width).toBeCloseTo(0.5, 9);
    expect(huge.height).toBeCloseTo(0.8, 9);
  });

  it("rejects primitive references and missing semantic nodes as drag targets", () => {
    expect(() => begin("earth-ref"))
      .toThrow(/primitive|reference|text|panel|box|node/i);
    expect(() => begin("missing"))
      .toThrow(/missing|unknown|node/i);
  });

  it("rejects invalid pointer sessions and non-finite drag coordinates", () => {
    expect(() => beginInfographicPointerGesture(layer(), "text", "move",
      point(NaN, 50), W, H)).toThrow(/pointer|finite|invalid/i);
    expect(() => beginInfographicPointerGesture(layer(), "text", "resize-se",
      point(100, 200), 0, H)).toThrow(/viewport|dimension|positive/i);
    expect(() => previewInfographicPointerGesture(begin(), point(Infinity, 0)))
      .toThrow(/pointer|finite|invalid/i);
  });

  it("commits one validated T24-E set-box edit with exactly one undo entry", () => {
    const original = editor();
    const next = commitInfographicPointerGesture(
      original, begin(), point(210, 230), scene()
    );
    expect(next.past).toHaveLength(1);
    expect(next.future).toEqual([]);
    expect(next.layer.nodes[0]).toMatchObject({
      id: "text", box: { width: 0.3, height: 0.2 },
    });
    expect(original.layer.nodes[0]).toMatchObject({
      box: { x: 0.1, y: 0.2 },
    });
    expect(next.layer.links).toEqual(original.layer.links);
  });

  it("does not create undo entries for a pointer release without movement", () => {
    const first = editor();
    const next = commitInfographicPointerGesture(
      first, begin(), point(130, 170), scene()
    );
    expect(next.past).toHaveLength(0);
    expect(next.layer).toEqual(first.layer);
  });

  it("undoes/redoes a drag and projects new box and connector anchor positions", () => {
    const first = editor();
    const moved = commitInfographicPointerGesture(
      first, begin(), point(210, 230), scene()
    );
    const undone = undoInfographicEdit(moved, scene());
    const redone = redoInfographicEdit(undone, scene());
    expect(undone.layer).toEqual(first.layer);
    expect(redone.layer).toEqual(moved.layer);
    const original = createAuthoredInfographicFrame(1000, W, H, first.layer);
    const projected = createAuthoredInfographicFrame(1000, W, H, moved.layer);
    expect(projected.presentation.links[0].start)
      .not.toEqual(original.presentation.links[0].start);
    expect(projected.groups).toEqual(original.groups);
  });

  it("rejects a stale drag without overwriting a newer semantic box edit", () => {
    const old = begin();
    const newer = applyInfographicEdit(editor(), {
      type: "set-box", nodeId: "text",
      box: { x: 0.4, y: 0.3, width: 0.3, height: 0.2 },
    }, scene());
    expect(() => commitInfographicPointerGesture(
      newer, old, point(210, 230), scene()
    )).toThrow(/stale|changed|gesture|box/i);
    expect(newer.past).toHaveLength(1);
  });

  it("can export, import and reopen the new geometry without modifying DOT object IDs", () => {
    const source = createInfographicEditor(
      createAuthoredInfographicFrame(0, W, H,
        // Use a canonical demo layer for the portable file fixture.
        // The pointer geometry below still uses the identical T24-E contract.
        createEditableLayer()
      ).presentation.nodes.length ? createEditableLayer() : createEditableLayer(),
      scene()
    );
    const heading = source.layer.nodes.find((n) => n.id === "lesson-heading");
    if (!heading || heading.kind !== "text") throw new Error("Missing lesson heading");
    const drag = beginInfographicPointerGesture(
      source.layer, "lesson-heading", "move", point(110, 110), W, H
    );
    const moved = commitInfographicPointerGesture(
      source, drag, point(170, 160), scene()
    );
    const saved = exportInfographicDemoJson(moved.layer, W, H);
    const loaded = importInfographicDemoJson(saved, W, H);
    expect(loaded).toEqual(moved.layer);
    const a = createAuthoredInfographicFrame(2000, W, H, loaded);
    const b = createAuthoredInfographicFrame(2000, W, H, source.layer);
    expect(a.groups).toEqual(b.groups);
    expect(a.scene).toEqual(b.scene);
  });

  it("never accesses network or paid AI when manipulating semantic geometry", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      commitInfographicPointerGesture(editor(), begin(), point(220, 240), scene());
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});

// This is the existing editable demo seed, not a fabricated scene.
import { createEditableInfographicDemoLayer as createEditableLayer } from "@/lib/infographicAuthoringDemo";
