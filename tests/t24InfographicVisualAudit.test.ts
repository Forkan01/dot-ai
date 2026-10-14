import { describe, expect, it, vi } from "vitest";
import {
  auditInfographicVisualQuality,
  type InfographicVisualIssueCode,
} from "@/lib/infographicVisualAudit";
import type {
  InfographicPresentation,
  InfographicPresentationNode,
  InfographicPresentationLink,
} from "@/lib/infographicPresentation";

function sample(): InfographicPresentation {
  const nodes: InfographicPresentationNode[] = [
    {
      id: "title", kind: "text", role: "heading", text: "Control flow",
      box: { x: 20, y: 20, width: 340, height: 70 },
    },
    {
      id: "background", kind: "panel", role: "callout",
      box: { x: 10, y: 120, width: 340, height: 120 },
    },
    {
      id: "body", kind: "text", role: "body", text: "Measure and correct.",
      box: { x: 20, y: 130, width: 300, height: 80 },
    },
    {
      id: "earth-ref", kind: "primitive-ref", role: "illustration",
      objectId: "earth", label: "Earth",
      point: { x: 680, y: 300 },
    },
  ];
  const links: InfographicPresentationLink[] = [{
    id: "explains-earth", from: "body", to: "earth-ref",
    relation: "explains",
    start: { x: 170, y: 170 }, end: { x: 680, y: 300 },
  }];
  return { width: 800, height: 600, nodes, links };
}

function issue(
  report: ReturnType<typeof auditInfographicVisualQuality>,
  code: InfographicVisualIssueCode
) {
  return report.issues.filter((finding) => finding.code === code);
}

function replaceNode(
  presentation: InfographicPresentation,
  id: string,
  update: (node: InfographicPresentationNode) => InfographicPresentationNode
): InfographicPresentation {
  return {
    ...presentation,
    nodes: presentation.nodes.map((node) => node.id === id ? update(node) : node),
  };
}

describe("T24-N RED — deterministic, non-mutating projected visual diagnostics", () => {
  it("accepts a readable diagram with contained panel and meaningful connector", () => {
    const p = sample();
    const report = auditInfographicVisualQuality(p);
    expect(report).toEqual({ width: 800, height: 600, ok: true, issues: [] });
  });

  it("returns detached, deterministic reports and leaves source bytes unchanged", () => {
    const p = sample(), original = JSON.stringify(p);
    const a = auditInfographicVisualQuality(p);
    const b = auditInfographicVisualQuality(p);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.issues).not.toBe(b.issues);
    expect(JSON.stringify(p)).toBe(original);
  });

  it("does not mistake intentionally layered text inside a panel for a collision", () => {
    const report = auditInfographicVisualQuality(sample());
    expect(issue(report, "text-overlap")).toEqual([]);
    expect(issue(report, "box-outside-viewport")).toEqual([]);
  });

  it("detects two materially overlapping text boxes and identifies both nodes", () => {
    const p = replaceNode(sample(), "body", (node) => {
      if (node.kind !== "text") throw new Error("Expected body text");
      return { ...node, box: { ...node.box, x: 60, y: 50 } };
    });
    const found = issue(auditInfographicVisualQuality(p), "text-overlap");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      severity: "error", nodeIds: ["title", "body"],
    });
  });

  it("does not flag text rectangles that merely touch at an edge", () => {
    const p = replaceNode(sample(), "body", (node) => {
      if (node.kind !== "text") throw new Error("Expected body text");
      return { ...node, box: { ...node.box, y: 90 } };
    });
    expect(issue(auditInfographicVisualQuality(p), "text-overlap")).toEqual([]);
  });

  it("reports a partially offscreen text box without silently clamping it", () => {
    const p = replaceNode(sample(), "title", (node) => {
      if (node.kind !== "text") throw new Error("Expected heading");
      return { ...node, box: { ...node.box, x: 720 } };
    });
    const findings = issue(auditInfographicVisualQuality(p), "box-outside-viewport");
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ nodeIds: ["title"], severity: "error" });
    expect(p.nodes[0]).toMatchObject({ box: { x: 720, width: 340 } });
  });

  it("reports offscreen semantic panel bounds as a geometry problem", () => {
    const p = replaceNode(sample(), "background", (node) => {
      if (node.kind !== "panel") throw new Error("Expected panel");
      return { ...node, box: { ...node.box, y: -2 } };
    });
    expect(issue(auditInfographicVisualQuality(p), "box-outside-viewport")[0])
      .toMatchObject({ nodeIds: ["background"] });
  });

  it("detects a projected moving DOT object reference outside the viewport", () => {
    const p = replaceNode(sample(), "earth-ref", (node) => {
      if (node.kind !== "primitive-ref") throw new Error("Expected object");
      return { ...node, point: { x: 820, y: 300 } };
    });
    expect(issue(auditInfographicVisualQuality(p), "primitive-outside-viewport"))
      .toMatchObject([{ nodeIds: ["earth-ref"], severity: "warning" }]);
  });

  it("flags a connector endpoint outside the canvas without changing line geometry", () => {
    const p: InfographicPresentation = {
      ...sample(),
      links: [{ ...sample().links[0], start: { x: -10, y: 100 } }],
    };
    const found = issue(auditInfographicVisualQuality(p), "link-outside-viewport");
    expect(found).toMatchObject([{ linkId: "explains-earth", severity: "error" }]);
    expect(p.links[0].start.x).toBe(-10);
  });

  it("flags degenerate semantic relationships when both projected anchors coincide", () => {
    const p: InfographicPresentation = {
      ...sample(),
      links: [{
        ...sample().links[0],
        start: { x: 170, y: 170 }, end: { x: 170, y: 170 },
      }],
    };
    expect(issue(auditInfographicVisualQuality(p), "link-degenerate"))
      .toMatchObject([{ linkId: "explains-earth", severity: "warning" }]);
  });

  it("flags obvious multi-line text clipping as an estimated risk, not a pixel certainty", () => {
    const p = replaceNode(sample(), "body", (node) => {
      if (node.kind !== "text") throw new Error("Expected body");
      return {
        ...node, text: "Detailed explanation ".repeat(20),
        box: { x: 20, y: 130, width: 90, height: 22 },
      };
    });
    expect(issue(auditInfographicVisualQuality(p), "text-overflow-risk"))
      .toMatchObject([{ nodeIds: ["body"], severity: "warning" }]);
  });

  it("does not claim overflow for a short label in a generously sized box", () => {
    const report = auditInfographicVisualQuality(sample());
    expect(issue(report, "text-overflow-risk")).toEqual([]);
  });

  it("does not report intentional panel-on-panel and link-through-panel overlaps", () => {
    const p: InfographicPresentation = {
      ...sample(),
      nodes: [...sample().nodes, {
        id: "nested-panel", kind: "panel", role: "group",
        box: { x: 15, y: 125, width: 320, height: 110 },
      }],
    };
    expect(issue(auditInfographicVisualQuality(p), "text-overlap")).toEqual([]);
  });

  it("rejects nonfinite coordinates and impossible viewport dimensions", () => {
    expect(() => auditInfographicVisualQuality({ ...sample(), width: 0 }))
      .toThrow(/viewport|finite|dimension|positive|invalid/i);
    expect(() => auditInfographicVisualQuality({ ...sample(), height: Infinity }))
      .toThrow(/viewport|finite|dimension|positive|invalid/i);
    const p = replaceNode(sample(), "body", (node) => {
      if (node.kind !== "text") throw new Error("Expected body");
      return { ...node, box: { ...node.box, width: NaN } };
    });
    expect(() => auditInfographicVisualQuality(p))
      .toThrow(/box|geometry|finite|invalid/i);
  });

  it("never reads the DOM, calls fetch, draws pixels or changes the source", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const p = sample(), snapshot = JSON.stringify(p);
    try {
      auditInfographicVisualQuality(p);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify(p)).toBe(snapshot);
    } finally { spy.mockRestore(); }
  });
});
