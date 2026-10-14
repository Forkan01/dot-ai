import { describe, expect, it, vi } from "vitest";
import {
  auditInfographicVisualsAcrossViewports,
} from "@/lib/infographicVisualAudit";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import { compileInfographicDiagram } from "@/lib/infographicDiagramRecipes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

const W = 800, H = 600;
const seed = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, W, H, seed()).scene;
const viewports = [
  { width: 390, height: 844 },
  { width: 1280, height: 720 },
] as const;
const blank: DotInfographicLayerV1 = { nodes: [], links: [] };

describe("T24-N RED — visual audit of responsive and animated DOT infographics", () => {
  it("audits an empty but valid layer at mobile and desktop sizes", () => {
    const result = auditInfographicVisualsAcrossViewports(blank, scene(), viewports);
    expect(result.ok).toBe(true);
    expect(result.results).toEqual([
      { width: 390, height: 844, ok: true, issues: [] },
      { width: 1280, height: 720, ok: true, issues: [] },
    ]);
  });

  it("keeps input viewport order and returns detached deterministic reports", () => {
    const first = auditInfographicVisualsAcrossViewports(seed(), scene(), viewports);
    const again = auditInfographicVisualsAcrossViewports(seed(), scene(), viewports);
    expect(first).toEqual(again);
    expect(first).not.toBe(again);
    expect(first.results).not.toBe(again.results);
    expect(first.results.map((item) => [item.width, item.height]))
      .toEqual([[390, 844], [1280, 720]]);
  });

  it("checks a compiled three-step process-flow on mobile and desktop without collisions", () => {
    const layer = compileInfographicDiagram(blank, {
      kind: "process-flow", title: "Feedback control",
      steps: ["Measure", "Compare", "Correct"],
    }, scene(), 390, 844);
    const result = auditInfographicVisualsAcrossViewports(layer, scene(), viewports);
    expect(result.ok).toBe(true);
    expect(result.results.every((item) => item.issues.length === 0)).toBe(true);
  });

  it("preserves comparison diagram semantics while reprojecting the same boxes", () => {
    const layer = compileInfographicDiagram(blank, {
      kind: "comparison", title: "Signal types",
      left: "Analog", right: "Digital",
    }, scene(), 1280, 720);
    const before = JSON.stringify(layer);
    const result = auditInfographicVisualsAcrossViewports(layer, scene(), viewports);
    expect(result.results).toHaveLength(2);
    expect(result.results.every((item) => item.issues.every((issue) =>
      issue.code !== "box-outside-viewport"))).toBe(true);
    expect(JSON.stringify(layer)).toBe(before);
  });

  it("finds a deliberately overlapping user-authored text layer at both sizes", () => {
    const layer: DotInfographicLayerV1 = {
      nodes: [
        { id: "a", kind: "text", role: "body", text: "First",
          box: { x: 0.1, y: 0.2, width: 0.5, height: 0.2 } },
        { id: "b", kind: "text", role: "body", text: "Second",
          box: { x: 0.2, y: 0.25, width: 0.5, height: 0.2 } },
      ],
      links: [],
    };
    const result = auditInfographicVisualsAcrossViewports(layer, scene(), viewports);
    expect(result.ok).toBe(false);
    for (const report of result.results) {
      expect(report.issues).toContainEqual(expect.objectContaining({
        code: "text-overlap", severity: "error", nodeIds: ["a", "b"],
      }));
    }
  });

  it("reports long text at a tiny viewport as risk instead of modifying copy", () => {
    const longText = "A detailed repeated explanation of the system. ".repeat(6);
    const layer: DotInfographicLayerV1 = {
      nodes: [{
        id: "explanation", kind: "text", role: "body", text: longText,
        box: { x: 0.1, y: 0.15, width: 0.3, height: 0.08 },
      }],
      links: [],
    };
    const snapshot = JSON.stringify(layer);
    const result = auditInfographicVisualsAcrossViewports(
      layer, scene(), [{ width: 320, height: 240 }]
    );
    expect(result.ok).toBe(false);
    expect(result.results[0].issues.some((issue) =>
      issue.code === "text-overflow-risk" &&
      issue.severity === "warning")).toBe(true);
    expect(JSON.stringify(layer)).toBe(snapshot);
  });

  it("does not change animated Earth transforms, the 100 DOT particles or scene history", () => {
    const layer = seed();
    const firstFrame = createAuthoredInfographicFrame(0, W, H, layer);
    const animated = createAuthoredInfographicFrame(2000, W, H, layer);
    const before = JSON.stringify({
      firstFrame, animated, layer,
    });
    const report = auditInfographicVisualsAcrossViewports(
      layer, animated.scene, viewports
    );
    expect(report.results).toHaveLength(2);
    expect(JSON.stringify({ firstFrame, animated, layer })).toBe(before);
    expect(animated.groups).toEqual(createAuthoredInfographicFrame(2000, W, H, layer).groups);
  });

  it("rejects bad viewport lists and invalid primitive-object references", () => {
    for (const viewportList of [
      [], [{ width: 0, height: 400 }],
      [{ width: 300, height: Infinity }],
    ]) {
      expect(() => auditInfographicVisualsAcrossViewports(
        blank, scene(), viewportList
      )).toThrow(/viewport|finite|size|positive|invalid/i);
    }
    const foreign: DotInfographicLayerV1 = {
      nodes: [{ id: "foreign", kind: "primitive-ref",
        role: "example", objectId: "unknown-dot-owner" }],
      links: [],
    };
    expect(() => auditInfographicVisualsAcrossViewports(
      foreign, scene(), viewports
    )).toThrow(/object|reference|unknown|invalid/i);
  });

  it("stays completely offline, deterministic and read-only", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const original = seed(), model = scene();
    const before = JSON.stringify({ original, model });
    try {
      auditInfographicVisualsAcrossViewports(original, model, viewports);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify({ original, model })).toBe(before);
    } finally { spy.mockRestore(); }
  });
});
