import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import AiProposalPanel from "@/components/AiProposalPanel";
import DotWorkspace from "@/components/DotWorkspace";
import SolarSystemCanvas, {
  type AiPlanCommand,
} from "@/components/SolarSystemCanvas";

const props = {
  onPreview: vi.fn(),
  onApprove: vi.fn(),
  onDiscard: vi.fn(),
  onGenerate: vi.fn(),
  proposal: null,
  status: null,
};

function panel(
  overrides: Partial<Parameters<typeof AiProposalPanel>[0]> = {}
): string {
  return renderToStaticMarkup(createElement(AiProposalPanel, {
    ...props,
    ...overrides,
  }));
}

describe("T21 RED — natural-language generation and manual approval UI", () => {
  it("offers an accessible 1000-character natural-language field", () => {
    const html = panel();
    expect(html).toContain('aria-label="Describe a DOT scene"');
    expect(html).toContain('maxLength="1000"');
    expect(html).toContain("Generate AI plan");
    expect(html).toContain("Local");
  });

  it("keeps generated plans in the manual review panel, never auto-applied", () => {
    const html = panel();
    expect(html).toContain("Preview plan");
    expect(html).toContain("Use sample plan");
    expect(html).toContain('aria-label="Approve AI plan"');
    expect(html).toContain('aria-label="Discard AI plan"');
    expect(html).toMatch(/aria-label="Approve AI plan"[^>]*\sdisabled(?:=|\s|>)/);
  });

  it("disables Generate during a request and offers a cancel action", () => {
    const html = panel({ generating: true });
    expect(html).toContain("Generating");
    expect(html).toMatch(/aria-label="Generate AI plan"[^>]*\sdisabled(?:=|\s|>)/);
    expect(html).toContain("Cancel request");
    expect(html).not.toMatch(/aria-label="Discard AI plan"[^>]*\sdisabled(?:=|\s|>)/);
  });

  it("shows generated proposals without overriding human approval", () => {
    const html = panel({
      proposal: {
        summary: "Add one dot",
        script: "add dot at 0.5 0.5",
        changes: {
          addedObjectIds: ["dot-1"],
          changedObjectIds: [],
          removedObjectIds: [],
        },
      },
      generating: false,
    });
    expect(html).toContain("Add one dot");
    expect(html).toContain("add dot at 0.5 0.5");
    expect(html).not.toMatch(/aria-label="Approve AI plan"[^>]*\sdisabled(?:=|\s|>)/);
  });

  it("uses a revision-numbered generate action without executing on render", () => {
    const command: AiPlanCommand = {
      revision: 19,
      type: "generate",
      prompt: "Create a circle in the middle",
    };
    const html = renderToStaticMarkup(createElement(SolarSystemCanvas, {
      earthPosition: { x: 0.72, y: 0.53 },
      aiPlanCommand: command,
      onAiPlanPreview: vi.fn(),
      onAiPlanStatus: vi.fn(),
    }));
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
  });

  it("preserves legacy morph mode and initial no-pending-plan state", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="Approve AI plan"');
  });
});
