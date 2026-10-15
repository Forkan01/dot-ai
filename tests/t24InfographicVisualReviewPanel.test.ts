import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicVisualReviewPanel from "@/components/InfographicVisualReviewPanel";
import type {
  InfographicVisualAuditReport,
  InfographicVisualMultiViewportReport,
} from "@/lib/infographicVisualAudit";

const clean: InfographicVisualAuditReport = {
  width: 800, height: 600, ok: true, issues: [],
};
const problematic: InfographicVisualAuditReport = {
  width: 390, height: 844, ok: false, issues: [
    {
      code: "text-overlap", severity: "error",
      nodeIds: ["heading", "caption"],
      message: "Two text boxes overlap in the projected infographic.",
    },
    {
      code: "text-overflow-risk", severity: "warning",
      nodeIds: ["long-body"],
      message: "Estimated text height may exceed the available box; verify in browser.",
    },
    {
      code: "link-degenerate", severity: "warning",
      nodeIds: ["a", "b"], linkId: "connection-1",
      message: "Semantic relationship has coincident projected endpoints.",
    },
  ],
};
const responsive: InfographicVisualMultiViewportReport = {
  ok: false,
  results: [
    { width: 390, height: 844, ok: false, issues: [problematic.issues[1]] },
    { width: 1280, height: 720, ok: true, issues: [] },
  ],
};
function html(
  current: InfographicVisualAuditReport = clean,
  options: { responsive?: InfographicVisualMultiViewportReport; source?: "committed" | "proposal" } = {}
): string {
  return renderToStaticMarkup(createElement(InfographicVisualReviewPanel, {
    current, ...options,
  }));
}

describe("T24-O RED — accessible read-only infographic visual quality review", () => {
  it("renders a dedicated named region for visual quality findings", () => {
    expect(html()).toContain('aria-label="Infographic visual quality review"');
    expect(html()).toContain("Visual quality");
  });

  it("explains that a clean audit found no flagged issues, not that rendering is perfect", () => {
    const output = html();
    expect(output).toContain("No visual issues detected");
    expect(output).not.toContain("Perfect");
    expect(output).not.toContain("100%");
  });

  it("shows the exact viewport used for the current projected audit", () => {
    expect(html()).toContain("800");
    expect(html()).toContain("600");
  });

  it("counts errors and warnings separately and does not hide any findings", () => {
    const output = html(problematic);
    expect(output).toContain("1 error");
    expect(output).toContain("2 warnings");
    expect(output).toContain('aria-label="Infographic visual findings"');
  });

  it("renders stable visual issue codes and each corresponding readable finding", () => {
    const output = html(problematic);
    for (const issue of problematic.issues) {
      expect(output).toContain(issue.code);
      expect(output).toContain(issue.message);
    }
  });

  it("identifies affected semantic node IDs so users know what to edit", () => {
    const output = html(problematic);
    expect(output).toContain("heading");
    expect(output).toContain("caption");
    expect(output).toContain("long-body");
    expect(output).toContain("connection-1");
  });

  it("labels text overflow as an estimate requiring browser verification", () => {
    const output = html(problematic).toLowerCase();
    expect(output).toContain("estimat");
    expect(output).toContain("browser");
  });

  it("marks an unapproved AI proposal as a proposal rather than saved content", () => {
    const output = html(problematic, { source: "proposal" });
    expect(output.toLowerCase()).toContain("proposal");
    expect(output.toLowerCase()).toContain("unapproved");
  });

  it("distinguishes the default committed document from a pending proposal", () => {
    const output = html();
    expect(output.toLowerCase()).toContain("current");
    expect(output.toLowerCase()).not.toContain("unapproved");
  });

  it("shows responsive results in user-supplied order with per-viewport issue counts", () => {
    const output = html(clean, { responsive });
    expect(output).toContain("390");
    expect(output).toContain("844");
    expect(output).toContain("1280");
    expect(output).toContain("720");
    expect(output.indexOf("390")).toBeLessThan(output.indexOf("1280"));
    expect(output).toContain('aria-label="Responsive visual audit"');
  });

  it("escapes source-provided issue messages and node IDs", () => {
    const unsafe: InfographicVisualAuditReport = {
      ...problematic,
      issues: [{ ...problematic.issues[0],
        message: "<script>alert('x')</script>", nodeIds: ["<img src=x>"] }],
    };
    const output = html(unsafe);
    expect(output).toContain("&lt;script&gt;");
    expect(output).toContain("&lt;img");
    expect(output).not.toContain("<script>");
    expect(output).not.toContain("<img");
  });

  it("keeps the panel diagnostic-only without approval, edit, or hidden repair actions", () => {
    const output = html(problematic, { responsive });
    expect(output).not.toContain('aria-label="Auto-repair infographic"');
    expect(output).not.toContain('aria-label="Approve infographic AI plan"');
    expect(output).not.toContain('<button');
  });

  it("is deterministic and does not fetch, mutate reports, or read the DOM", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const snapshot = JSON.stringify({ problematic, responsive });
    try {
      expect(html(problematic, { responsive })).toBe(html(problematic, { responsive }));
      expect(JSON.stringify({ problematic, responsive })).toBe(snapshot);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
