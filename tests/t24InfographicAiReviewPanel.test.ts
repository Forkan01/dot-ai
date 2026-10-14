import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicAiReviewPanel from "@/components/InfographicAiReviewPanel";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";
import type { InfographicAiPreview } from "@/lib/infographicAiPlanning";

const pending: InfographicAiPreview = {
  plan: {
    format: "dot-infographic-ai-plan", version: 1,
    summary: "A reusable concept sequence",
    diagram: { kind: "process-flow", title: "How sensors work", steps: ["Sense", "Respond"] },
  },
  sourceSnapshot: "{}",
  proposedLayer: { nodes: [], links: [] },
  addedNodeIds: ["diagram-1-title", "diagram-1-step-1"],
  addedLinkIds: ["diagram-1-flow-1"],
};
const markup = (candidate: InfographicAiPreview | null = null, status = "") =>
  renderToStaticMarkup(createElement(InfographicAiReviewPanel, {
    pending: candidate, status,
    onPreview: vi.fn(), onApprove: vi.fn(), onDiscard: vi.fn(),
  }));
const demo = () => renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-L RED — user-reviewed, offline infographic AI proposals", () => {
  it("shows a dedicated, clearly labeled AI proposal review region", () => {
    expect(markup()).toContain('aria-label="Infographic AI plan review"');
  });

  it("provides an explicit labeled textarea for pasting untrusted plan JSON", () => {
    const html = markup();
    expect(html).toContain("<textarea");
    expect(html).toContain('aria-label="Infographic AI plan JSON"');
  });

  it("offers a Preview action rather than automatically inserting on paste", () => {
    const html = markup();
    expect(html).toContain('aria-label="Preview infographic AI plan"');
    expect(html).toContain('type="button"');
    expect(html).toContain("Preview");
    expect(html).not.toContain('type="submit"');
  });

  it("disables Approve and Discard until a valid preview is pending", () => {
    const html = markup();
    const approve = html.match(/<button[^>]*aria-label="Approve infographic AI plan"[^>]*>/)?.[0];
    const discard = html.match(/<button[^>]*aria-label="Discard infographic AI plan"[^>]*>/)?.[0];
    // Match the HTML boolean attribute, not Tailwind classes such as
    // disabled:opacity-40, which remain on enabled buttons.
    expect(approve).toMatch(/\sdisabled(?:=|(?=\s|>))/);
    expect(discard).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("shows the proposed summary, title and new node/link counts before approval", () => {
    const html = markup(pending);
    expect(html).toContain("A reusable concept sequence");
    expect(html).toContain("How sensors work");
    expect(html).toContain("2 nodes");
    expect(html).toContain("1 link");
  });

  it("enables separate approval and discard controls for a pending preview", () => {
    const html = markup(pending);
    const approve = html.match(/<button[^>]*aria-label="Approve infographic AI plan"[^>]*>/)?.[0];
    const discard = html.match(/<button[^>]*aria-label="Discard infographic AI plan"[^>]*>/)?.[0];
    expect(approve).toBeDefined();
    expect(discard).toBeDefined();
    expect(approve).not.toMatch(/\sdisabled(?:=|(?=\s|>))/);
    expect(discard).not.toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("tells the user this first slice has no model connection or paid API call", () => {
    const html = markup().toLowerCase();
    expect(html).toContain("offline");
    expect(html).toContain("json");
    expect(html).toContain("approval");
  });

  it("escapes untrusted status and proposal text instead of rendering HTML", () => {
    const malicious = { ...pending, plan: { ...pending.plan, summary: "<script>bad()</script>" } };
    const html = markup(malicious, "<img src=x>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
  });

  it("does not change Shape Morph or show AI review tools in the default read-only preview", () => {
    const html = demo();
    expect(html).not.toContain('aria-label="Infographic AI plan review"');
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    const original = renderToStaticMarkup(createElement(DotWorkspace));
    expect(original).toContain("Shape Morph Demo");
  });

  it("renders deterministically without fetch, credentials, or automatic approval", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(markup()).toBe(markup());
      expect(markup(pending)).toBe(markup(pending));
      expect(markup()).not.toContain("OPENAI_API_KEY");
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
