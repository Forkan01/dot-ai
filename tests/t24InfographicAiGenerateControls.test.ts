import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicAiReviewPanel from "@/components/InfographicAiReviewPanel";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";

const base = {
  pending: null, status: "Ready", onPreview: vi.fn(),
  onApprove: vi.fn(), onDiscard: vi.fn(),
};
const markup = (generating = false) =>
  renderToStaticMarkup(createElement(InfographicAiReviewPanel, {
    ...base, generating, onGenerate: vi.fn(), onCancel: vi.fn(),
  }));

describe("T24-M UI RED — opt-in natural language generation with mandatory approval", () => {
  it("adds an accessible prompt field for describing an infographic", () => {
    const html = markup();
    expect(html).toContain('aria-label="Describe infographic to generate"');
    expect(html).toContain("Generate infographic");
  });

  it("exposes an explicit Generate button, not a submitting form or auto-request", () => {
    const html = markup();
    expect(html).toContain('aria-label="Generate AI infographic proposal"');
    expect(html).toContain('type="button"');
    expect(html).not.toContain('type="submit"');
  });

  it("disables Generate when the prompt starts blank", () => {
    const html = markup();
    const generate = html.match(/<button[^>]*aria-label="Generate AI infographic proposal"[^>]*>/)?.[0];
    expect(generate).toBeDefined();
    expect(generate).toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("displays request progress and a working Cancel action when generating", () => {
    const html = markup(true);
    expect(html).toContain('aria-label="Cancel infographic AI generation"');
    expect(html).toContain("Generating");
    const generate = html.match(/<button[^>]*aria-label="Generate AI infographic proposal"[^>]*>/)?.[0];
    expect(generate).toMatch(/\sdisabled(?:=|(?=\s|>))/);
    const cancel = html.match(/<button[^>]*aria-label="Cancel infographic AI generation"[^>]*>/)?.[0];
    expect(cancel).toBeDefined();
    expect(cancel).not.toMatch(/\sdisabled(?:=|(?=\s|>))/);
  });

  it("does not permit Approve until the model result is validated and previewed", () => {
    for (const html of [markup(), markup(true)]) {
      const approve = html.match(/<button[^>]*aria-label="Approve infographic AI plan"[^>]*>/)?.[0];
      expect(approve).toMatch(/\sdisabled(?:=|(?=\s|>))/);
    }
  });

  it("preserves the fully offline paste-JSON panel when Generate is not provided", () => {
    const html = renderToStaticMarkup(createElement(InfographicAiReviewPanel, base));
    expect(html).toContain('aria-label="Infographic AI plan JSON"');
    expect(html.toLowerCase()).toContain("offline");
    expect(html).not.toContain('aria-label="Generate AI infographic proposal"');
    expect(html).not.toContain('aria-label="Cancel infographic AI generation"');
  });

  it("does not expose provider credentials, raw endpoint configuration or system instructions", () => {
    const html = markup();
    expect(html).not.toContain("OPENAI_API_KEY");
    expect(html).not.toContain("DOT_INFOGRAPHIC_AI_LOCAL_ENABLED");
    expect(html).not.toContain("https://api.openai.com");
    expect(html).not.toContain("systemInstruction");
  });

  it("does not show controls in the initial read-only preview or legacy Shape Morph", () => {
    const demo = renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(demo).not.toContain('aria-label="Generate AI infographic proposal"');
    expect(demo).toContain('aria-label="Open infographic editor"');
    expect(demo.match(/<canvas\b/g)).toHaveLength(2);
    expect(renderToStaticMarkup(createElement(DotWorkspace))).toContain("Shape Morph Demo");
  });
});
