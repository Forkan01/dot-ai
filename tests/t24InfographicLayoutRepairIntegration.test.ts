import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  approveInfographicLayoutRepair,
  proposeInfographicLayoutRepair,
} from "@/lib/infographicLayoutRepair";
import {
  applyInfographicEdit,
  createInfographicEditor,
  undoInfographicEdit,
} from "@/lib/infographicEditor";
import {
  auditInfographicVisualQuality,
} from "@/lib/infographicVisualAudit";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import { layoutInfographicLayer } from "@/lib/infographicLayout";
import { validateDotInfographicLayerV1 } from "@/lib/infographicScene";
import { createAuthoredInfographicFrame, createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import InfographicVisualReviewPanel from "@/components/InfographicVisualReviewPanel";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

const W = 800, H = 600;
const seed = () => createEditableInfographicDemoLayer();
const frame = (timeMs = 0) => createAuthoredInfographicFrame(timeMs, W, H, seed());
const model = () => frame().scene;
function inputLayer(): DotInfographicLayerV1 {
  return {
    nodes: [
      { id: "heading", kind: "text", role: "heading", text: "Feedback lesson",
        box: { x: 0.10, y: 0.10, width: 0.50, height: 0.18 } },
      { id: "body", kind: "text", role: "body", text: "Observe then correct",
        box: { x: 0.15, y: 0.15, width: 0.50, height: 0.22 } },
      { id: "note", kind: "text", role: "caption", text: "Illustration",
        box: { x: 0.18, y: 0.23, width: 0.46, height: 0.16 } },
      { id: "earth-ref", kind: "primitive-ref", role: "illustration", objectId: "earth" },
    ],
    links: [
      { id: "explains-earth", from: "body", to: "earth-ref", relation: "explains" },
    ],
  };
}
function candidate() {
  const scene = model();
  const history = createInfographicEditor(inputLayer(), scene);
  const proposal = proposeInfographicLayoutRepair(history, scene, W, H);
  if (!proposal) throw new Error("Expected repair candidate");
  return { scene, history, proposal };
}

describe("T24-P RED — DOT-preserving integration of opt-in visual repair", () => {
  it("proposes a repair to real T24-C geometry without modifying source presentation", () => {
    const { history, scene, proposal } = candidate();
    const original = buildInfographicPresentation(history.layer, scene, W, H);
    const before = JSON.stringify(original);
    expect(proposal.before).toEqual(auditInfographicVisualQuality(original));
    expect(proposal.after).toEqual(auditInfographicVisualQuality(
      buildInfographicPresentation(proposal.proposedLayer, scene, W, H)
    ));
    expect(JSON.stringify(original)).toBe(before);
  });

  it("reuses an existing verified T24-I preset rather than untrusted freeform coordinates", () => {
    const { history, scene, proposal } = candidate();
    expect(proposal.proposedLayer).toEqual(layoutInfographicLayer(
      history.layer, scene, proposal.preset, W, H
    ));
  });

  it("keeps every T17 sampled DOT object and particle group untouched", () => {
    const original = frame(2000);
    const source = createInfographicEditor(inputLayer(), original.scene);
    const snapshot = JSON.stringify(original);
    const proposal = proposeInfographicLayoutRepair(source, original.scene, W, H);
    expect(proposal).not.toBeNull();
    if (proposal) {
      const committed = approveInfographicLayoutRepair(proposal, source, original.scene, W, H);
      expect(committed.layer.nodes.length).toBe(source.layer.nodes.length);
    }
    expect(JSON.stringify(original)).toBe(snapshot);
    expect(original.groups).toEqual(createAuthoredInfographicFrame(2000, W, H, seed()).groups);
  });

  it("retains the selected semantic node across a one-step repair and undo", () => {
    const { history, scene, proposal } = candidate();
    const selected = applyInfographicEdit(history, {
      type: "select-node", nodeId: "body",
    }, scene);
    const repaired = approveInfographicLayoutRepair(proposal, selected, scene, W, H);
    expect(repaired.selectedNodeId).toBe("body");
    expect(repaired.past).toHaveLength(1);
    expect(undoInfographicEdit(repaired, scene).selectedNodeId).toBe("body");
  });

  it("preserves earlier undo history while adding exactly one new repair snapshot", () => {
    const { history, scene } = candidate();
    const edited = applyInfographicEdit(history, {
      type: "edit-text", nodeId: "body", text: "Control feedback",
    }, scene);
    const proposal = proposeInfographicLayoutRepair(edited, scene, W, H);
    expect(proposal).not.toBeNull();
    if (!proposal) return;
    const committed = approveInfographicLayoutRepair(proposal, edited, scene, W, H);
    expect(committed.past).toHaveLength(2);
    expect(committed.past[1]).toEqual(edited.layer);
    expect(undoInfographicEdit(committed, scene).layer).toEqual(edited.layer);
  });

  it("returns strictly validated normalized geometry ready for existing JSON export", () => {
    const { scene, proposal } = candidate();
    const verified = validateDotInfographicLayerV1(
      proposal.proposedLayer, new Set(scene.objects.map((obj) => obj.id))
    );
    expect(verified).toEqual(proposal.proposedLayer);
    expect(verified.links).toEqual(inputLayer().links);
  });

  it("never silently replaces the T24-O read-only visual QA with an auto-repair button", () => {
    const { proposal } = candidate();
    const html = renderToStaticMarkup(createElement(InfographicVisualReviewPanel, {
      current: proposal.before,
    }));
    expect(html).toContain('aria-label="Infographic visual quality review"');
    expect(html).not.toContain('aria-label="Auto-repair infographic"');
    expect(html).not.toContain('type="submit"');
  });

  it("does not use a model, browser canvas, storage or fetch for suggestions or approval", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const scene = model(), before = JSON.stringify(scene);
    try {
      const history = createInfographicEditor(inputLayer(), scene);
      const proposal = proposeInfographicLayoutRepair(history, scene, W, H);
      expect(proposal).not.toBeNull();
      if (proposal) approveInfographicLayoutRepair(proposal, history, scene, W, H);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify(scene)).toBe(before);
    } finally { spy.mockRestore(); }
  });
});
