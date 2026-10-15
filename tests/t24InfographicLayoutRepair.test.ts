import { describe, expect, it, vi } from "vitest";
import {
  approveInfographicLayoutRepair,
  currentInfographicRepairPreview,
  proposeInfographicLayoutRepair,
} from "@/lib/infographicLayoutRepair";
import {
  applyInfographicEdit,
  createInfographicEditor,
  undoInfographicEdit,
  redoInfographicEdit,
} from "@/lib/infographicEditor";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import { createAuthoredInfographicFrame, createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";

const WIDTH = 800, HEIGHT = 600;
const scene = () => createAuthoredInfographicFrame(
  0, WIDTH, HEIGHT, createEditableInfographicDemoLayer()
).scene;

function overlapping(): DotInfographicLayerV1 {
  return {
    nodes: [
      { id: "title", kind: "text", role: "heading", text: "Feedback control",
        box: { x: 0.10, y: 0.10, width: 0.60, height: 0.16 } },
      { id: "body", kind: "text", role: "body", text: "Measure then correct",
        box: { x: 0.13, y: 0.16, width: 0.50, height: 0.24 } },
      { id: "caption", kind: "text", role: "caption", text: "Control example",
        box: { x: 0.15, y: 0.26, width: 0.45, height: 0.12 } },
      { id: "panel", kind: "panel", role: "callout",
        box: { x: 0.08, y: 0.12, width: 0.65, height: 0.40 } },
      { id: "earth-ref", kind: "primitive-ref", role: "illustration", objectId: "earth" },
    ],
    links: [{ id: "explanation", from: "body", to: "earth-ref", relation: "explains" }],
  };
}
const original = () => createInfographicEditor(overlapping(), scene());
function plan() {
  const candidate = proposeInfographicLayoutRepair(original(), scene(), WIDTH, HEIGHT);
  if (!candidate) throw new Error("Expected an improving visual repair preview");
  return candidate;
}

describe("T24-P RED — explicit visual repair proposal and one-step approval", () => {
  it("offers a separate detached preview rather than mutating editor history", () => {
    const source = original(), model = scene();
    const snapshot = JSON.stringify({ source, model });
    const preview = proposeInfographicLayoutRepair(source, model, WIDTH, HEIGHT);
    expect(preview).not.toBeNull();
    expect(JSON.stringify({ source, model })).toBe(snapshot);
    expect(source.past).toEqual([]);
    expect(source.future).toEqual([]);
  });

  it("uses a strictly typed, versioned repair envelope, never an executable script", () => {
    expect(plan()).toMatchObject({
      format: "dot-infographic-layout-repair", version: 1,
      viewport: { width: WIDTH, height: HEIGHT },
      sourceSnapshot: JSON.stringify(original().layer),
      sourceSceneSnapshot: JSON.stringify(scene()),
    });
    expect(["explainer", "vertical-steps"]).toContain(plan().preset);
    expect(JSON.stringify(plan())).not.toContain("autoApply");
    expect(JSON.stringify(plan())).not.toContain('"script"');
  });

  it("offers an actual improvement and never increases error or warning counts", () => {
    const proposal = plan();
    const count = (report: typeof proposal.before, type: "error" | "warning") =>
      report.issues.filter((item) => item.severity === type).length;
    expect(proposal.before.issues.some((issue) => issue.code === "text-overlap")).toBe(true);
    expect(count(proposal.after, "error")).toBeLessThanOrEqual(count(proposal.before, "error"));
    expect(count(proposal.after, "warning")).toBeLessThanOrEqual(count(proposal.before, "warning"));
    expect(proposal.after.issues.length).toBeLessThan(proposal.before.issues.length);
    expect(proposal.after.issues).not.toContainEqual(expect.objectContaining({ code: "text-overlap" }));
  });

  it("preserves all node IDs, kinds, roles, text, links and DOT references", () => {
    const proposal = plan();
    const before = overlapping(), after = proposal.proposedLayer;
    expect(after.nodes.map((node) => node.id)).toEqual(before.nodes.map((node) => node.id));
    expect(after.links).toEqual(before.links);
    for (let i = 0; i < before.nodes.length; i++) {
      const old = before.nodes[i], next = after.nodes[i];
      if (old.kind === "text" && next.kind === "text") {
        expect({ text: next.text, role: next.role })
          .toEqual({ text: old.text, role: old.role });
      }
      if (old.kind === "primitive-ref") expect(next).toEqual(old);
    }
  });

  it("changes only normalized boxes and reports the exact changed semantic node IDs", () => {
    const preview = plan();
    const input = overlapping();
    const changed = input.nodes
      .filter((node, index) => {
        const next = preview.proposedLayer.nodes[index];
        return node.kind !== "primitive-ref" &&
          next.kind !== "primitive-ref" &&
          JSON.stringify(node.box) !== JSON.stringify(next.box);
      })
      .map((node) => node.id);
    expect(changed.length).toBeGreaterThan(0);
    expect(preview.changedNodeIds).toEqual(changed);
    for (const node of preview.proposedLayer.nodes) {
      if (node.kind === "primitive-ref") continue;
      expect(node.box.x).toBeGreaterThanOrEqual(0);
      expect(node.box.y).toBeGreaterThanOrEqual(0);
      expect(node.box.x + node.box.width).toBeLessThanOrEqual(1);
      expect(node.box.y + node.box.height).toBeLessThanOrEqual(1);
    }
  });

  it("produces the same proposal on repeat calls without sharing mutable arrays", () => {
    const a = plan(), b = plan();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.proposedLayer).not.toBe(b.proposedLayer);
    expect(a.proposedLayer.nodes).not.toBe(b.proposedLayer.nodes);
    expect(a.before.issues).not.toBe(b.before.issues);
  });

  it("returns null on an empty clean diagram, not a gratuitous layout edit", () => {
    const clean = createInfographicEditor({ nodes: [], links: [] }, scene());
    expect(proposeInfographicLayoutRepair(clean, scene(), WIDTH, HEIGHT)).toBeNull();
  });

  it("applies a reviewed proposal as exactly one undoable atomic editor change", () => {
    const source = original(), candidate = proposeInfographicLayoutRepair(source, scene(), WIDTH, HEIGHT);
    if (!candidate) throw new Error("Expected repair");
    const done = approveInfographicLayoutRepair(candidate, source, scene(), WIDTH, HEIGHT);
    expect(done.layer).toEqual(candidate.proposedLayer);
    expect(done.past).toHaveLength(1);
    expect(done.past[0]).toEqual(source.layer);
    expect(done.future).toEqual([]);
    expect(source.past).toEqual([]);
  });

  it("Undo and Redo restore the entire approved repair in a single step", () => {
    const source = original(), candidate = plan();
    const done = approveInfographicLayoutRepair(candidate, source, scene(), WIDTH, HEIGHT);
    const back = undoInfographicEdit(done, scene());
    const forward = redoInfographicEdit(back, scene());
    expect(back.layer).toEqual(source.layer);
    expect(forward.layer).toEqual(done.layer);
    expect(back.future).toHaveLength(1);
  });

  it("rejects approving after a user edited the source layer", () => {
    const candidate = plan();
    const updated = applyInfographicEdit(original(), {
      type: "set-box", nodeId: "title",
      box: { x: 0.05, y: 0.05, width: 0.50, height: 0.11 },
    }, scene());
    const before = JSON.stringify(updated);
    expect(() => approveInfographicLayoutRepair(candidate, updated, scene(), WIDTH, HEIGHT))
      .toThrow(/stale|source|changed|invalid/i);
    expect(JSON.stringify(updated)).toBe(before);
  });

  it("rejects a proposal for a different viewport or a changed animation sample", () => {
    const candidate = plan();
    expect(() => approveInfographicLayoutRepair(candidate, original(), scene(), 390, 844))
      .toThrow(/stale|viewport|changed|invalid/i);
    const modified = {
      ...scene(),
      objects: scene().objects.map((object) => object.id === "earth"
        ? { ...object, position: { x: 0.71, y: 0.77 } }
        : object),
    };
    expect(() => approveInfographicLayoutRepair(candidate, original(), modified, WIDTH, HEIGHT))
      .toThrow(/stale|scene|changed|invalid/i);
  });

  it("rejects any tampering of the selected preset, preview layer or scored audit", () => {
    const candidate = plan();
    const mutations = [
      { ...candidate, preset: "unknown" },
      { ...candidate, changedNodeIds: ["forged"] },
      { ...candidate, proposedLayer: { ...candidate.proposedLayer, links: [] } },
      { ...candidate, before: { ...candidate.before, issues: [] } },
      { ...candidate, after: { ...candidate.after, ok: false } },
    ];
    for (const changed of mutations) {
      expect(() => approveInfographicLayoutRepair(
        changed as typeof candidate, original(), scene(), WIDTH, HEIGHT
      )).toThrow(/tamper|stale|invalid|proposal|repair/i);
    }
  });

  it("rejects bad viewport dimensions before any mutation or canvas access", () => {
    for (const width of [0, -1, Infinity, NaN]) {
      expect(() => proposeInfographicLayoutRepair(original(), scene(), width, HEIGHT))
        .toThrow(/viewport|dimension|positive|finite|invalid/i);
    }
    expect(() => approveInfographicLayoutRepair(plan(), original(), scene(), WIDTH, 0))
      .toThrow(/viewport|dimension|positive|finite|invalid|stale/i);
  });

  it("shows only a repair tied to the exact unchanged source, scene, viewport and time", () => {
    const history = original(), sampled = scene();
    const proposal = proposeInfographicLayoutRepair(history, sampled, WIDTH, HEIGHT);
    if (!proposal) throw new Error("Expected repair proposal");
    const pending = { proposal, sampledTimeMs: 1500 };
    expect(currentInfographicRepairPreview(
      pending, history.layer, sampled, WIDTH, HEIGHT, 1500
    )).toBe(proposal);
    expect(currentInfographicRepairPreview(
      null, history.layer, sampled, WIDTH, HEIGHT, 1500
    )).toBeNull();
  });

  it("invalidates an uncommitted preview when its animation sample changes", () => {
    const history = original(), sampled = scene();
    const proposal = proposeInfographicLayoutRepair(history, sampled, WIDTH, HEIGHT);
    if (!proposal) throw new Error("Expected repair proposal");
    expect(currentInfographicRepairPreview(
      { proposal, sampledTimeMs: 1500 },
      history.layer, sampled, WIDTH, HEIGHT, 1501
    )).toBeNull();
  });

  it("invalidates an uncommitted preview after source edit, viewport change or new DOT pose", () => {
    const history = original(), sampled = scene();
    const proposal = proposeInfographicLayoutRepair(history, sampled, WIDTH, HEIGHT);
    if (!proposal) throw new Error("Expected repair proposal");
    const pending = { proposal, sampledTimeMs: 0 };
    const edited = applyInfographicEdit(history, {
      type: "edit-text", nodeId: "title", text: "Changed title",
    }, sampled);
    expect(currentInfographicRepairPreview(
      pending, edited.layer, sampled, WIDTH, HEIGHT, 0
    )).toBeNull();
    expect(currentInfographicRepairPreview(
      pending, history.layer, sampled, 390, 844, 0
    )).toBeNull();
    const differentScene = {
      ...sampled, objects: sampled.objects.map((object) =>
        object.id === "earth"
          ? { ...object, position: { x: 0.6, y: 0.3 } }
          : object
      ),
    };
    expect(currentInfographicRepairPreview(
      pending, history.layer, differentScene, WIDTH, HEIGHT, 0
    )).toBeNull();
  });

  it("keeps the preview revision check deterministic, detached and offline", () => {
    const history = original(), sampled = scene();
    const proposal = proposeInfographicLayoutRepair(history, sampled, WIDTH, HEIGHT);
    if (!proposal) throw new Error("Expected repair proposal");
    const pending = { proposal, sampledTimeMs: 0 };
    const snapshot = JSON.stringify({ pending, history, sampled });
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(currentInfographicRepairPreview(
        pending, history.layer, sampled, WIDTH, HEIGHT, 0
      )).toEqual(proposal);
      expect(JSON.stringify({ pending, history, sampled })).toBe(snapshot);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });

  it("never invokes fetch, stores a key, or changes the supplied scene", () => {
    const model = scene(), snapshot = JSON.stringify(model);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const preview = proposeInfographicLayoutRepair(original(), model, WIDTH, HEIGHT);
      expect(preview).not.toBeNull();
      if (preview) approveInfographicLayoutRepair(preview, original(), model, WIDTH, HEIGHT);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify(model)).toBe(snapshot);
    } finally { spy.mockRestore(); }
  });
});
