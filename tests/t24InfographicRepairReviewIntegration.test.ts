import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicAuthoringWorkspace from "@/components/InfographicAuthoringWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import InfographicVisualReviewPanel from "@/components/InfographicVisualReviewPanel";
import DotWorkspace from "@/components/DotWorkspace";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import { createInfographicEditor } from "@/lib/infographicEditor";
import { auditInfographicVisualQuality } from "@/lib/infographicVisualAudit";
import type { InfographicLayoutRepairProposal } from "@/lib/infographicLayoutRepair";

const W = 800, H = 600;
const seed = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, W, H, seed()).scene;
const repair: InfographicLayoutRepairProposal = {
  format: "dot-infographic-layout-repair", version: 1,
  preset: "explainer",
  sourceSnapshot: "source",
  sourceSceneSnapshot: "scene",
  viewport: { width: W, height: H },
  proposedLayer: { nodes: [], links: [] },
  changedNodeIds: ["lesson-heading", "motion-note"],
  before: {
    width: W, height: H, ok: false,
    issues: [{
      code: "text-overlap", severity: "error",
      nodeIds: ["lesson-heading", "motion-note"], message: "Two text boxes overlap.",
    }],
  },
  after: { width: W, height: H, ok: true, issues: [] },
};

function markup(config: {
  enabled?: boolean;
  pending?: InfographicLayoutRepairProposal | null;
  disabled?: boolean;
  ai?: boolean;
  report?: boolean;
} = {}) {
  const history = createInfographicEditor(seed(), scene());
  const onRepairSuggest = vi.fn(), onRepairApply = vi.fn(), onRepairDiscard = vi.fn();
  const onAiPreview = vi.fn(), onAiApprove = vi.fn(), onAiDiscard = vi.fn();
  const visualAudit = config.report
    ? auditInfographicVisualQuality(
        createAuthoredInfographicFrame(0, W, H, history.layer).presentation
      )
    : undefined;
  const html = renderToStaticMarkup(createElement(InfographicAuthoringWorkspace, {
    history, scene: scene(),
    onAction: vi.fn(), onUndo: vi.fn(), onRedo: vi.fn(),
    ...(visualAudit ? { visualAudit } : {}),
    ...(config.enabled ? {
      repairPending: config.pending ?? null,
      repairStatus: "Review before applying.",
      onRepairSuggest, onRepairApply, onRepairDiscard,
      repairDisabled: config.disabled,
    } : {}),
    ...(config.ai ? {
      aiPending: null, aiStatus: "AI is offline",
      onAiPreview, onAiApprove, onAiDiscard,
    } : {}),
  }));
  return {
    html, history, onRepairSuggest, onRepairApply, onRepairDiscard,
    onAiPreview, onAiApprove, onAiDiscard,
  };
}

describe("T24-Q RED — safe opt-in repair authoring integration", () => {
  it("preserves legacy authoring without repair tools unless explicitly enabled", () => {
    const html = markup().html;
    expect(html).toContain('aria-label="Infographic authoring tools"');
    expect(html).not.toContain('aria-label="Infographic layout repair review"');
  });

  it("renders repair review only in the authoring sidebar when callbacks are supplied", () => {
    const html = markup({ enabled: true }).html;
    expect(html).toContain('aria-label="Infographic authoring tools"');
    expect(html).toContain('aria-label="Infographic layout repair review"');
    expect(html).toContain('aria-label="Suggest infographic layout repair"');
  });

  it("preserves the separately visible read-only visual quality report", () => {
    const html = markup({ enabled: true, report: true }).html;
    expect(html).toContain('aria-label="Infographic visual quality review"');
    expect(html).toContain('aria-label="Infographic layout repair review"');
    expect(html).not.toContain('aria-label="Auto-repair infographic"');
  });

  it("keeps an empty repair review explicit and does not enable application", () => {
    const html = markup({ enabled: true }).html;
    const apply = html.match(/<button[^>]*aria-label="Apply infographic layout repair"[^>]*>/)?.[0];
    expect(apply).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("shows source-preserving repair preview details for review", () => {
    const html = markup({ enabled: true, pending: repair }).html;
    expect(html).toContain("lesson-heading");
    expect(html).toContain("motion-note");
    expect(html).toContain("explainer");
    expect(html.toLowerCase()).toContain("preview");
  });

  it("shows disabled review actions while a conflicting AI process is active", () => {
    const html = markup({ enabled: true, pending: repair, disabled: true }).html;
    const apply = html.match(/<button[^>]*aria-label="Apply infographic layout repair"[^>]*>/)?.[0];
    expect(apply).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("keeps the existing AI plan approval path separate from layout repair approval", () => {
    const html = markup({ enabled: true, report: true, ai: true, pending: repair }).html;
    expect(html).toContain('aria-label="Infographic AI plan review"');
    expect(html).toContain('aria-label="Infographic layout repair review"');
    expect(html).toContain('aria-label="Approve infographic AI plan"');
    expect(html).toContain('aria-label="Apply infographic layout repair"');
  });

  it("never invokes suggest, apply, discard or AI approval during render", () => {
    const result = markup({ enabled: true, report: true, ai: true, pending: repair });
    for (const callback of [
      result.onRepairSuggest, result.onRepairApply, result.onRepairDiscard,
      result.onAiPreview, result.onAiApprove, result.onAiDiscard,
    ]) expect(callback).not.toHaveBeenCalled();
    expect(result.history.past).toEqual([]);
  });

  it("labels quality warnings on an unapproved repair without implying an AI proposal was saved", () => {
    const html = renderToStaticMarkup(createElement(InfographicVisualReviewPanel, {
      current: repair.after, source: "repair-proposal",
    })).toLowerCase();
    expect(html).toContain("unapproved layout repair proposal");
    expect(html).toContain("not the saved infographic");
    expect(html).not.toContain("unapproved ai proposal");
  });

  it("does not create extra canvas elements inside the sidebar", () => {
    const html = markup({ enabled: true, pending: repair }).html;
    expect(html).not.toContain("<canvas");
    expect(html).toContain('aria-label="Undo infographic edit"');
    expect(html).toContain('aria-label="Redo infographic edit"');
  });

  it("keeps read-only preview closed with exactly two render canvas surfaces", () => {
    const html = renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html).not.toContain('aria-label="Infographic layout repair review"');
  });

  it("does not add repair controls to the original Shape Morph workspace", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="Infographic layout repair review"');
  });

  it("remains deterministic and offline, without modifying history or the mock proposal", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const snapshot = JSON.stringify(repair);
    try {
      const a = markup({ enabled: true, report: true, pending: repair });
      const b = markup({ enabled: true, report: true, pending: repair });
      expect(a.html).toBe(b.html);
      expect(a.history.past).toHaveLength(0);
      expect(JSON.stringify(repair)).toBe(snapshot);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
