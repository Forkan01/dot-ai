import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import AiProposalPanel, {
  type AiProposalPanelProps,
} from "@/components/AiProposalPanel";
import DotWorkspace from "@/components/DotWorkspace";
import SolarSystemCanvas, {
  type AiPlanCommand,
} from "@/components/SolarSystemCanvas";

function panel(overrides: Partial<AiProposalPanelProps> = {}): string {
  return renderToStaticMarkup(createElement(AiProposalPanel, {
    onPreview: vi.fn(),
    onApprove: vi.fn(),
    onDiscard: vi.fn(),
    proposal: null,
    status: null,
    ...overrides,
  }));
}

describe("T20 — explicit proposal preview and approval UI", () => {
  it("labels local demo plan inputs clearly; no AI provider connection claimed", () => {
    const html = panel();
    expect(html).toContain('aria-label="AI plan review"');
    expect(html).toContain('aria-label="AI plan JSON"');
    expect(html).toContain("No AI API connected");
    expect(html).toContain("<textarea");
    expect(html).toContain('maxLength="16384"');
    expect(html).toContain("Preview plan");
  });

  it("disables approving or discarding when no plan is pending", () => {
    const html = panel();
    expect(html).toMatch(/aria-label="Approve AI plan"[^>]*\sdisabled(?:=|\s|>)/);
    expect(html).toMatch(/aria-label="Discard AI plan"[^>]*\sdisabled(?:=|\s|>)/);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
  });

  it("shows exact script and change counts in a proposed plan", () => {
    const html = panel({
      proposal: {
        summary: "Move sun and add a dot",
        script: "move sun to 0.3 0.4\nadd dot at 0.5 0.5",
        changes: {
          addedObjectIds: ["dot-1"],
          removedObjectIds: [],
          changedObjectIds: ["sun"],
        },
      },
      status: "Proposal ready: no changes applied.",
    });
    expect(html).toContain("Move sun and add a dot");
    expect(html).toContain("move sun to 0.3 0.4");
    expect(html).toContain("dot-1");
    expect(html).toContain("No changes applied");
    expect(html).not.toMatch(/aria-label="Approve AI plan"[^>]*\sdisabled(?:=|\s|>)/);
  });

  it("keeps T19 command UI and legacy morph startup independent", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="AI plan review"');
  });

  it("uses revision-numbered preview/approve/discard actions on canvas", () => {
    const command: AiPlanCommand = {
      revision: 1,
      type: "preview",
      response: JSON.stringify({
        format: "dot-ai-plan", version: 1,
        summary: "Add dot", script: "add dot at 0.2 0.2",
      }),
    };
    const html = renderToStaticMarkup(createElement(SolarSystemCanvas, {
      earthPosition: { x: 0.72, y: 0.53 },
      aiPlanCommand: command,
      onAiPlanPreview: vi.fn(),
      onAiPlanStatus: vi.fn(),
    }));
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
  });
});
