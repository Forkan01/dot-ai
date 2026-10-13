import { describe, expect, it, vi } from "vitest";
import {
  createAuthoredInfographicFrame,
  createEditableInfographicDemoLayer,
} from "@/lib/infographicAuthoringDemo";
import {
  applyInfographicEdit,
  createInfographicEditor,
  redoInfographicEdit,
  undoInfographicEdit,
} from "@/lib/infographicEditor";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

const W = 800;
const H = 600;
const original = (timeMs = 0) => createInfographicLiveFrame(timeMs, W, H);
const seed = () => createEditableInfographicDemoLayer();
const project = (layer: DotInfographicLayerV1, timeMs = 0, w = W, h = H) =>
  createAuthoredInfographicFrame(timeMs, w, h, layer);
const editor = () => createInfographicEditor(seed(), original().scene);

describe("T24-F RED — live user-authored semantic projection", () => {
  it("creates a deep-detached seed that preserves the original teaching content", () => {
    const first = seed();
    const second = seed();
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.nodes).not.toBe(second.nodes);
    expect(first.nodes[0]).not.toBe(second.nodes[0]);
    expect(first.nodes.map((n) => n.id)).toContain("earth-ref");
    expect(first.nodes.some((n) =>
      n.kind === "text" && /keyframe/i.test(n.text)
    )).toBe(true);
  });

  it("projects the default seed exactly like the old read-only demo", () => {
    const before = original(1500);
    const authored = project(seed(), 1500);
    expect(authored).toEqual(before);
  });

  it("edits explanatory text in the live frame without touching DOT dots", () => {
    const before = original(1100);
    const changed = applyInfographicEdit(editor(), {
      type: "edit-text", nodeId: "lesson-heading",
      text: "My animated infographic",
    }, before.scene);
    const after = project(changed.layer, 1100);
    expect(after.presentation.nodes.find((n) => n.id === "lesson-heading"))
      .toMatchObject({ kind: "text", text: "My animated infographic" });
    expect(after.scene).toEqual(before.scene);
    expect(after.groups).toEqual(before.groups);
    expect(original(1100).presentation.nodes.find((n) => n.id === "lesson-heading"))
      .toMatchObject({ kind: "text", text: "How DOT animates an explanation" });
  });

  it("adds a new heading/body explanation to the DOM-ready presentation", () => {
    const changed = applyInfographicEdit(editor(), {
      type: "add-node",
      node: { id: "student-note", kind: "text", role: "body",
        text: "I can explain this myself",
        box: { x: 0.1, y: 0.75, width: 0.35, height: 0.12 } },
    }, original().scene);
    const authored = project(changed.layer);
    expect(authored.presentation.nodes.at(-1)).toMatchObject({
      id: "student-note", kind: "text", text: "I can explain this myself",
      box: { x: 80, y: 450, width: 280, height: 72 },
    });
    expect(original().presentation.nodes.some((n) => n.id === "student-note"))
      .toBe(false);
  });

  it("adds and moves a semantic panel without affecting particle owners", () => {
    const start = editor();
    const added = applyInfographicEdit(start, {
      type: "add-node",
      node: { id: "my-panel", kind: "panel", role: "callout",
        box: { x: 0.55, y: 0.2, width: 0.25, height: 0.25 } },
    }, original().scene);
    const repositioned = applyInfographicEdit(added, {
      type: "set-box", nodeId: "my-panel",
      box: { x: 0.5, y: 0.25, width: 0.3, height: 0.3 },
    }, original().scene);
    const projected = project(repositioned.layer, 500);
    expect(projected.presentation.nodes.find((n) => n.id === "my-panel"))
      .toMatchObject({ box: { x: 400, y: 150, width: 240, height: 180 } });
    expect(projected.groups.map((g) => g.objectId)).toEqual(["sun", "earth"]);
    expect(projected.groups.flatMap((g) => g.dots)).toHaveLength(100);
  });

  it("adds an existing DOT primitive reference but never a new DOT object", () => {
    const added = applyInfographicEdit(editor(), {
      type: "add-node",
      node: { id: "sun-reference", kind: "primitive-ref",
        role: "illustration", objectId: "sun" },
    }, original().scene);
    const current = project(added.layer);
    expect(current.presentation.nodes.find((n) => n.id === "sun-reference"))
      .toMatchObject({ objectId: "sun", label: "Sun" });
    expect(current.scene.objects.map((o) => o.id)).toEqual(["sun", "earth"]);
    expect(current.groups.map((g) => g.dots.length)).toEqual([64, 36]);
  });

  it("makes an added concept link follow Earth's current animated position", () => {
    const added = applyInfographicEdit(editor(), {
      type: "add-node",
      node: { id: "my-note", kind: "text", role: "body", text: "Moving Earth",
        box: { x: 0.1, y: 0.1, width: 0.3, height: 0.15 } },
    }, original().scene);
    const linked = applyInfographicEdit(added, {
      type: "add-link",
      link: { id: "my-link", from: "my-note", to: "earth-ref", relation: "explains" },
    }, original().scene);
    const start = project(linked.layer, 0);
    const middle = project(linked.layer, 2000);
    const startLink = start.presentation.links.find((l) => l.id === "my-link")!;
    const midLink = middle.presentation.links.find((l) => l.id === "my-link")!;
    expect(startLink.start).toEqual(midLink.start);
    expect(startLink.end).toEqual({ x: 0.72 * W, y: 0.53 * H });
    expect(midLink.end).toEqual({ x: 0.56 * W, y: 0.3 * H });
    expect(middle.groups).toEqual(original(2000).groups);
  });

  it("keeps the existing 100 numeric DOT IDs invariant under semantic changes", () => {
    const changed = applyInfographicEdit(editor(), {
      type: "edit-text", nodeId: "lesson-heading", text: "Edited text",
    }, original().scene);
    const before = original(2000).groups.flatMap((g) => g.dots.map((d) => d.id));
    const after = project(changed.layer, 2000)
      .groups.flatMap((g) => g.dots.map((d) => d.id));
    expect(after).toEqual(before);
    expect(new Set(after).size).toBe(100);
  });

  it("removes a relationship without removing its referenced DOT object", () => {
    const changed = applyInfographicEdit(editor(), {
      type: "remove-link", linkId: "motion-explanation",
    }, original().scene);
    const projected = project(changed.layer, 900);
    expect(projected.presentation.links).toHaveLength(0);
    expect(projected.scene.objects).toEqual(original(900).scene.objects);
  });

  it("removes a referenced node and its incident links only", () => {
    const changed = applyInfographicEdit(editor(), {
      type: "remove-node", nodeId: "earth-ref",
    }, original().scene);
    const projected = project(changed.layer, 1000);
    expect(projected.presentation.nodes.some((n) => n.id === "earth-ref"))
      .toBe(false);
    expect(projected.presentation.links).toHaveLength(0);
    expect(projected.scene.objects.map((o) => o.id)).toEqual(["sun", "earth"]);
  });

  it("visually reflects Undo/Redo without rewriting DOT source frames", () => {
    const initial = editor();
    const modified = applyInfographicEdit(initial, {
      type: "edit-text", nodeId: "lesson-heading",
      text: "Changed lesson",
    }, original().scene);
    const undone = undoInfographicEdit(modified, original().scene);
    const redone = redoInfographicEdit(undone, original().scene);
    expect(project(undone.layer, 1300).presentation)
      .toEqual(project(initial.layer, 1300).presentation);
    expect(project(redone.layer, 1300).presentation)
      .toEqual(project(modified.layer, 1300).presentation);
    expect(project(redone.layer, 1300).groups).toEqual(original(1300).groups);
  });

  it("scales the same edited normalized layout on narrow viewports", () => {
    const changed = applyInfographicEdit(editor(), {
      type: "set-box", nodeId: "lesson-heading",
      box: { x: 0.05, y: 0.12, width: 0.7, height: 0.16 },
    }, original().scene);
    const wide = project(changed.layer);
    const narrow = project(changed.layer, 0, 320, 240);
    expect(wide.presentation.nodes.find((n) => n.id === "lesson-heading"))
      .toMatchObject({ box: { x: 40, y: 72, width: 560, height: 96 } });
    const mobileNode = narrow.presentation.nodes.find(
      (n) => n.id === "lesson-heading"
    );
    expect(mobileNode).toMatchObject({ kind: "text", box: { x: 16, width: 224 } });
    if (!mobileNode || mobileNode.kind !== "text") {
      throw new Error("Missing mobile heading");
    }
    expect(mobileNode.box.y).toBeCloseTo(28.8, 8);
    expect(mobileNode.box.height).toBeCloseTo(38.4, 8);
    expect(narrow.scene.objects.map((o) => o.id)).toEqual(["sun", "earth"]);
  });

  it("rejects stale references and malformed input layers before returning a frame", () => {
    const old = seed();
    const broken = {
      nodes: [...old.nodes,
        { id: "bad-ref", kind: "primitive-ref",
          role: "illustration", objectId: "missing" }],
      links: old.links,
    } as unknown as DotInfographicLayerV1;
    expect(() => project(broken)).toThrow(/reference|object|unknown/i);
    expect(() => project({ nodes: [], links: [{
      id: "edge", from: "absent", to: "also-absent", relation: "explains",
    }] })).toThrow(/link|endpoint|unknown/i);
  });

  it("is deterministic, offline, and does not mutate the input semantic layer", () => {
    const source = seed();
    const json = JSON.stringify(source);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const a = project(source, 1750);
      const b = project(source, 1750);
      expect(a).toEqual(b);
      expect(JSON.stringify(source)).toBe(json);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
