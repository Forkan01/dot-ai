import { describe, expect, it, vi } from "vitest";
import {
  applyInfographicEdit,
  createInfographicEditor,
  INFOGRAPHIC_UNDO_LIMIT,
  redoInfographicEdit,
  undoInfographicEdit,
} from "@/lib/infographicEditor";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import { updateMultiObjectSceneObject } from "@/lib/multiObjectScenes";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const W = 800;
const H = 600;
const scene = () => createSolarSystemPreview(W, H).scene;
function layer(): DotInfographicLayerV1 {
  return {
    nodes: [
      {
        id: "title", kind: "text", role: "heading", text: "DOT visual lesson",
        box: { x: 0.1, y: 0.1, width: 0.6, height: 0.15 },
      },
      {
        id: "panel", kind: "panel", role: "step",
        box: { x: 0.1, y: 0.4, width: 0.4, height: 0.3 },
      },
      {
        id: "sun-ref", kind: "primitive-ref", role: "illustration",
        objectId: "sun",
      },
    ],
    links: [
      { id: "edge", from: "title", to: "sun-ref", relation: "explains" },
    ],
  };
}
const editor = () => createInfographicEditor(layer(), scene());

describe("T24-E RED — immutable infographic editor", () => {
  it("creates a validated, detached editor without modifying DOT objects", () => {
    const src = layer();
    const dotScene = scene();
    const before = JSON.stringify(dotScene);
    const state = createInfographicEditor(src, dotScene);
    expect(state.layer).toEqual(src);
    expect(state.layer).not.toBe(src);
    expect(state.layer.nodes).not.toBe(src.nodes);
    expect(state.layer.nodes[0]).not.toBe(src.nodes[0]);
    expect(state.selectedNodeId).toBeNull();
    expect(state.past).toEqual([]);
    expect(state.future).toEqual([]);
    expect(JSON.stringify(dotScene)).toBe(before);
  });

  it("adds an explanation text node in deterministic source order", () => {
    const state = editor();
    const next = applyInfographicEdit(state, {
      type: "add-node",
      node: { id: "next-text", kind: "text", role: "body",
        text: "Energy moves", box: { x: 0.2, y: 0.2, width: 0.3, height: 0.2 } },
    }, scene());
    expect(next.layer.nodes.map((n) => n.id))
      .toEqual(["title", "panel", "sun-ref", "next-text"]);
    expect(next.past).toHaveLength(1);
    expect(next.future).toEqual([]);
    expect(state.layer.nodes).toHaveLength(3);
  });

  it("adds panels without allocating new DOT particles or objects", () => {
    const original = createSolarSystemPreview(W, H);
    const ids = original.groups.flatMap((g) => g.dots.map((d) => d.id));
    const next = applyInfographicEdit(editor(), {
      type: "add-node",
      node: { id: "new-panel", kind: "panel", role: "callout",
        box: { x: 0.5, y: 0.3, width: 0.25, height: 0.4 } },
    }, original.scene);
    expect(next.layer.nodes.at(-1)).toMatchObject({ kind: "panel", id: "new-panel" });
    expect(original.scene.objects).toHaveLength(2);
    expect(original.groups.flatMap((g) => g.dots.map((d) => d.id))).toEqual(ids);
  });

  it("edits plain text while retaining original node identity and position", () => {
    const state = editor();
    const next = applyInfographicEdit(state, {
      type: "edit-text", nodeId: "title", text: "A new explanation",
    }, scene());
    expect(next.layer.nodes[0]).toMatchObject({
      id: "title", role: "heading", text: "A new explanation",
      box: (state.layer.nodes[0] as { box: unknown }).box,
    });
    expect(state.layer.nodes[0]).toMatchObject({ text: "DOT visual lesson" });
  });

  it("repositions and resizes normalized boxes and recomputes visual pixels", () => {
    const moved = applyInfographicEdit(editor(), {
      type: "set-box", nodeId: "title",
      box: { x: 0.25, y: 0.2, width: 0.5, height: 0.2 },
    }, scene());
    const projection = buildInfographicPresentation(moved.layer, scene(), W, H);
    expect(projection.nodes[0]).toMatchObject({
      box: { x: 200, y: 120, width: 400, height: 120 },
    });
  });

  it("selects and clears a semantic node without adding undo history", () => {
    const initial = editor();
    const selected = applyInfographicEdit(initial, {
      type: "select-node", nodeId: "panel",
    }, scene());
    const cleared = applyInfographicEdit(selected, {
      type: "select-node", nodeId: null,
    }, scene());
    expect(selected.selectedNodeId).toBe("panel");
    expect(cleared.selectedNodeId).toBeNull();
    expect(selected.past).toHaveLength(0);
    expect(cleared.past).toHaveLength(0);
    expect(cleared.layer).toEqual(initial.layer);
  });

  it("removes a node and incident semantic links, preserving DOT originals", () => {
    const original = createSolarSystemPreview(W, H);
    const before = JSON.stringify(original);
    const next = applyInfographicEdit(editor(), {
      type: "remove-node", nodeId: "sun-ref",
    }, original.scene);
    expect(next.layer.nodes.map((n) => n.id))
      .toEqual(["title", "panel"]);
    expect(next.layer.links).toEqual([]);
    expect(JSON.stringify(original)).toBe(before);
  });

  it("creates and removes a directed explanation link", () => {
    const initial = editor();
    const added = applyInfographicEdit(initial, {
      type: "add-link",
      link: { id: "second", from: "panel", to: "title", relation: "compares-with" },
    }, scene());
    expect(added.layer.links.map((l) => l.id)).toEqual(["edge", "second"]);
    const removed = applyInfographicEdit(added, {
      type: "remove-link", linkId: "edge",
    }, scene());
    expect(removed.layer.links).toEqual([{
      id: "second", from: "panel", to: "title", relation: "compares-with",
    }]);
  });

  it("rejects duplicate IDs, missing endpoints and absent DOT references atomically", () => {
    const state = editor();
    const before = JSON.stringify(state);
    const actions = [
      { type: "add-node", node: { ...layer().nodes[0] } },
      { type: "add-link", link: { id: "orphan", from: "title",
        to: "missing", relation: "explains" } },
      { type: "add-node", node: { id: "orphan-ref", kind: "primitive-ref",
        role: "example", objectId: "missing-object" } },
    ] as const;
    for (const action of actions) {
      expect(() => applyInfographicEdit(state, action, scene()))
        .toThrow(/id|duplicate|object|reference|link|endpoint|invalid/i);
      expect(JSON.stringify(state)).toBe(before);
    }
  });

  it("rejects blank, oversized text and unsupported text editing on a panel", () => {
    const state = editor();
    for (const text of ["", "  ", "x".repeat(2049)]) {
      expect(() => applyInfographicEdit(state, {
        type: "edit-text", nodeId: "title", text,
      }, scene())).toThrow(/text|length|invalid/i);
    }
    expect(() => applyInfographicEdit(state, {
      type: "edit-text", nodeId: "panel", text: "wrong",
    }, scene())).toThrow(/text|kind|node/i);
  });

  it("rejects off-canvas geometry and boxes on primitive-reference nodes", () => {
    const state = editor();
    expect(() => applyInfographicEdit(state, {
      type: "set-box", nodeId: "title",
      box: { x: 0.8, y: 0.2, width: 0.4, height: 0.3 },
    }, scene())).toThrow(/box|invalid|coordinate/i);
    expect(() => applyInfographicEdit(state, {
      type: "set-box", nodeId: "sun-ref",
      box: { x: 0, y: 0, width: 0.4, height: 0.3 },
    }, scene())).toThrow(/box|kind|node/i);
  });

  it("does not record an unchanged text or box edit as a history step", () => {
    const initial = editor();
    const sameText = applyInfographicEdit(initial, {
      type: "edit-text", nodeId: "title", text: "DOT visual lesson",
    }, scene());
    const sameBox = applyInfographicEdit(sameText, {
      type: "set-box", nodeId: "title",
      box: { x: 0.1, y: 0.1, width: 0.6, height: 0.15 },
    }, scene());
    expect(sameText.past).toHaveLength(0);
    expect(sameBox.past).toHaveLength(0);
    expect(sameBox.layer).toEqual(initial.layer);
  });

  it("undoes and redoes exact semantic edits without modifying object identities", () => {
    const original = editor();
    const changed = applyInfographicEdit(original, {
      type: "edit-text", nodeId: "title", text: "Changed",
    }, scene());
    const undone = undoInfographicEdit(changed, scene());
    expect(undone.layer).toEqual(original.layer);
    expect(undone.future).toHaveLength(1);
    const redone = redoInfographicEdit(undone, scene());
    expect(redone.layer).toEqual(changed.layer);
    expect(redone.future).toHaveLength(0);
    expect(redone.past).toHaveLength(1);
  });

  it("clears redo after a new branch edit made following undo", () => {
    const first = applyInfographicEdit(editor(), {
      type: "edit-text", nodeId: "title", text: "First",
    }, scene());
    const undone = undoInfographicEdit(first, scene());
    const changed = applyInfographicEdit(undone, {
      type: "edit-text", nodeId: "title", text: "Different",
    }, scene());
    expect(changed.future).toEqual([]);
    expect(redoInfographicEdit(changed, scene()).layer).toEqual(changed.layer);
  });

  it("uses a bounded undo stack with no more than 32 historical snapshots", () => {
    let state = editor();
    for (let i = 0; i < INFOGRAPHIC_UNDO_LIMIT + 7; i++) {
      state = applyInfographicEdit(state, {
        type: "edit-text", nodeId: "title", text: "revision " + i,
      }, scene());
    }
    expect(state.past).toHaveLength(INFOGRAPHIC_UNDO_LIMIT);
    expect(state.future).toEqual([]);
  });

  it("rejects selection of missing IDs and edits against stale DOT scenes", () => {
    const state = editor();
    expect(() => applyInfographicEdit(state, {
      type: "select-node", nodeId: "not-present",
    }, scene())).toThrow(/select|node|missing|id/i);
    const staleScene = updateMultiObjectSceneObject(scene(), "sun", {
      label: "Changed Sun",
    });
    expect(createInfographicEditor(state.layer, staleScene).layer).toEqual(state.layer);
    const withoutSun = {
      ...scene(), objects: scene().objects.filter((o) => o.id !== "sun"),
    };
    expect(() => applyInfographicEdit(state, {
      type: "edit-text", nodeId: "title", text: "New",
    }, withoutSun)).toThrow(/object|reference|missing/i);
  });

  it("does not make network or paid AI calls on any local edit", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      let state = editor();
      state = applyInfographicEdit(state, {
        type: "edit-text", nodeId: "title", text: "Offline edit",
      }, scene());
      state = undoInfographicEdit(state, scene());
      state = redoInfographicEdit(state, scene());
      expect(state.layer.nodes).toHaveLength(3);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
