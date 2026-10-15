import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicRepairReviewPanel from "@/components/InfographicRepairReviewPanel";
import type { InfographicLayoutRepairProposal } from "@/lib/infographicLayoutRepair";

const pending: InfographicLayoutRepairProposal = {
  format: "dot-infographic-layout-repair",
  version: 1,
  preset: "vertical-steps",
  sourceSnapshot: "source-snapshot",
  sourceSceneSnapshot: "scene-snapshot",
  viewport: { width: 390, height: 844 },
  proposedLayer: { nodes: [], links: [] },
  changedNodeIds: ["heading", "body"],
  before: {
    width: 390, height: 844, ok: false, issues: [
      {
        code: "text-overlap", severity: "error",
        nodeIds: ["heading", "body"],
        message: "Two text boxes overlap in the projected infographic.",
      },
      {
        code: "text-overflow-risk", severity: "warning",
        nodeIds: ["body"],
        message: "Estimated text height may exceed the available box; verify in browser.",
      },
    ],
  },
  after: { width: 390, height: 844, ok: true, issues: [] },
};

function markup(options: {
  pending?: InfographicLayoutRepairProposal | null;
  status?: string;
  disabled?: boolean;
} = {}) {
  const onSuggest = vi.fn(), onApply = vi.fn(), onDiscard = vi.fn();
  const html = renderToStaticMarkup(createElement(InfographicRepairReviewPanel, {
    pending: options.pending ?? null,
    status: options.status ?? "No repair proposed.",
    disabled: options.disabled,
    onSuggest, onApply, onDiscard,
  }));
  return { html, onSuggest, onApply, onDiscard };
}

function button(html: string, label: string): string | undefined {
  return html.match(new RegExp('<button[^>]*aria-label="' + label + '"[^>]*>'))?.[0];
}

describe("T24-Q RED — explicit human-reviewed visual repair controls", () => {
  it("renders an accessible, dedicated layout-repair review region", () => {
    const { html } = markup();
    expect(html).toContain('aria-label="Infographic layout repair review"');
    expect(html).toContain("Layout repair");
  });

  it("offers an explicit Suggest action, never an automatic form submit", () => {
    const { html } = markup();
    expect(button(html, "Suggest infographic layout repair")).toBeDefined();
    expect(html).toContain('type="button"');
    expect(html).not.toContain('type="submit"');
  });

  it("does not generate or apply a repair merely because the panel renders", () => {
    const { onSuggest, onApply, onDiscard } = markup();
    expect(onSuggest).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("keeps Apply disabled until a reviewed valid repair proposal exists", () => {
    const { html } = markup();
    const apply = button(html, "Apply infographic layout repair");
    expect(apply).toBeDefined();
    expect(apply).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("keeps Discard disabled until a repair preview is pending", () => {
    const { html } = markup();
    const discard = button(html, "Discard infographic layout repair");
    expect(discard).toBeDefined();
    expect(discard).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("shows a pending layout as an unapproved preview, never as a saved change", () => {
    const { html } = markup({ pending });
    expect(html.toLowerCase()).toContain("preview");
    expect(html.toLowerCase()).toContain("unapproved");
    expect(html.toLowerCase()).toContain("apply");
  });

  it("enables explicit Apply and Discard buttons for a pending repair", () => {
    const { html } = markup({ pending });
    for (const label of [
      "Apply infographic layout repair",
      "Discard infographic layout repair",
    ]) {
      const node = button(html, label);
      expect(node).toBeDefined();
      expect(node).not.toMatch(/\sdisabled(?:=|(?=\s|>))/);
    }
  });

  it("shows the proposed validated preset and viewport, not invented geometry", () => {
    const { html } = markup({ pending });
    expect(html).toContain("vertical-steps");
    expect(html).toContain("390");
    expect(html).toContain("844");
  });

  it("displays separate before and after error/warning counts", () => {
    const { html } = markup({ pending });
    expect(html).toContain("Before");
    expect(html).toContain("After");
    expect(html).toContain("1 error");
    expect(html).toContain("1 warning");
    expect(html).toContain("0 errors");
    expect(html).toContain("0 warnings");
  });

  it("lists exactly the existing semantic node IDs whose boxes would change", () => {
    const { html } = markup({ pending });
    expect(html).toContain("heading");
    expect(html).toContain("body");
    expect(html).toContain("2");
  });

  it("disables suggesting or applying when AI approval or another conflicting operation is active", () => {
    const empty = markup({ disabled: true }).html;
    expect(button(empty, "Suggest infographic layout repair"))
      .toMatch(/\sdisabled(?:=|(?=\s|>))/);
    const active = markup({ pending, disabled: true }).html;
    expect(button(active, "Apply infographic layout repair"))
      .toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("shows a safe accessible status message including when no preset helps", () => {
    const { html } = markup({ status: "No safer layout available for this viewport." });
    expect(html).toContain('role="status"');
    expect(html).toContain("No safer layout available");
  });

  it("escapes untrusted status strings and changed node IDs", () => {
    const unsafe = {
      ...pending, changedNodeIds: ["<script>alert(1)</script>"],
    };
    const { html } = markup({ pending: unsafe, status: "<img src=x onerror=alert(1)>" });
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
  });

  it("contains no automatic approval, canvas, provider URL or executable model output", () => {
    const { html } = markup({ pending });
    expect(html).not.toContain("<canvas");
    expect(html).not.toContain("api.openai.com");
    expect(html).not.toContain("OPENAI_API_KEY");
    expect(html).not.toContain('aria-label="Approve infographic AI plan"');
    expect(html).not.toContain("Automatically applied");
  });

  it("is deterministic, offline and does not edit or revalidate proposal data on render", () => {
    const snapshot = JSON.stringify(pending);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(markup({ pending }).html).toEqual(markup({ pending }).html);
      expect(JSON.stringify(pending)).toEqual(snapshot);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
