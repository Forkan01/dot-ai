import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicAuthoringWorkspace from "@/components/InfographicAuthoringWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import { createInfographicEditor } from "@/lib/infographicEditor";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import {
  auditInfographicVisualQuality,
  auditInfographicVisualsAcrossViewports,
  type InfographicVisualAuditReport,
  type InfographicVisualMultiViewportReport,
} from "@/lib/infographicVisualAudit";

const WIDTH = 800, HEIGHT = 600;
const layer = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, WIDTH, HEIGHT, layer()).scene;
const warning: InfographicVisualAuditReport = {
  width: WIDTH, height: HEIGHT, ok: false,
  issues: [{
    code: "text-overflow-risk", severity: "warning",
    nodeIds: ["motion-note"], message: "Estimated text clipping.",
  }],
};
const responsive: InfographicVisualMultiViewportReport = {
  ok: false,
  results: [
    { width: 390, height: 844, ok: false, issues: warning.issues },
    { width: 1280, height: 720, ok: true, issues: [] },
  ],
};

function markup(options: {
  visualAudit?: InfographicVisualAuditReport;
  visualResponsive?: InfographicVisualMultiViewportReport;
  visualSource?: "committed" | "proposal";
} = {}): string {
  const current = layer();
  return renderToStaticMarkup(createElement(InfographicAuthoringWorkspace, {
    history: createInfographicEditor(current, scene()),
    scene: scene(),
    onAction: vi.fn(), onUndo: vi.fn(), onRedo: vi.fn(),
    ...options,
  }));
}

describe("T24-O RED — opt-in visual QA integration with existing DOT infographic editor", () => {
  it("does not add a visual audit panel to standalone legacy authoring by default", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic authoring tools"');
    expect(html).not.toContain('aria-label="Infographic visual quality review"');
  });

  it("displays a provided visual report inside the existing authoring sidebar", () => {
    const html = markup({ visualAudit: warning });
    expect(html).toContain('aria-label="Infographic visual quality review"');
    expect(html).toContain('aria-label="Infographic authoring tools"');
  });

  it("shows exact warning text and affected current semantic node IDs", () => {
    const html = markup({ visualAudit: warning });
    expect(html).toContain("motion-note");
    expect(html).toContain("Estimated text clipping.");
  });

  it("shows results for a mobile and desktop responsive audit", () => {
    const html = markup({ visualAudit: warning, visualResponsive: responsive });
    expect(html).toContain('aria-label="Responsive visual audit"');
    expect(html).toContain("390");
    expect(html).toContain("844");
    expect(html).toContain("1280");
    expect(html).toContain("720");
  });

  it("marks a pending AI layer as an unapproved proposal without treating it as saved", () => {
    const html = markup({
      visualAudit: warning, visualSource: "proposal",
    }).toLowerCase();
    expect(html).toContain("unapproved");
    expect(html).toContain("proposal");
  });

  it("remains purely diagnostic with no automatic layout or scene edits on render", () => {
    const before = JSON.stringify(warning);
    const html = markup({ visualAudit: warning });
    expect(html).not.toContain('aria-label="Auto-repair infographic"');
    expect(JSON.stringify(warning)).toBe(before);
    expect(html).toContain('aria-label="Undo infographic edit"');
  });

  it("reuses real projected T24-N current-viewport output rather than synthetic geometry", () => {
    const frame = createAuthoredInfographicFrame(0, WIDTH, HEIGHT, layer());
    const report = auditInfographicVisualQuality(frame.presentation);
    const html = markup({ visualAudit: report });
    expect(html).toContain('aria-label="Infographic visual quality review"');
    expect(html).toContain(String(report.width));
    expect(html).toContain(String(report.height));
  });

  it("supports read-only responsive reports computed from the same underlying scene", () => {
    const current = layer(), currentScene = scene();
    const snapshot = JSON.stringify({ current, currentScene });
    const report = auditInfographicVisualsAcrossViewports(current, currentScene, [
      { width: 390, height: 844 }, { width: 1280, height: 720 },
    ]);
    const html = markup({ visualAudit: warning, visualResponsive: report });
    expect(html).toContain('aria-label="Responsive visual audit"');
    expect(JSON.stringify({ current, currentScene })).toBe(snapshot);
  });

  it("does not add extra canvas surfaces or alter the default legacy DOT mode", () => {
    const demo = renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(demo.match(/<canvas\b/g)).toHaveLength(2);
    expect(demo).not.toContain('aria-label="Infographic visual quality review"');
    const previous = renderToStaticMarkup(createElement(DotWorkspace));
    expect(previous).toContain("Shape Morph Demo");
    expect(previous).not.toContain('aria-label="Infographic visual quality review"');
  });

  it("stays offline with unchanged source, no fetch and deterministic markup", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const before = JSON.stringify({ warning, responsive });
    try {
      const first = markup({ visualAudit: warning, visualResponsive: responsive });
      const second = markup({ visualAudit: warning, visualResponsive: responsive });
      expect(first).toEqual(second);
      expect(spy).not.toHaveBeenCalled();
      expect(JSON.stringify({ warning, responsive })).toBe(before);
    } finally { spy.mockRestore(); }
  });
});
