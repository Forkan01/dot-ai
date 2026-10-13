import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicDiagramControls from "@/components/InfographicDiagramControls";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";

const controlMarkup = () => renderToStaticMarkup(
  createElement(InfographicDiagramControls, { onInsert: vi.fn() })
);
const previewMarkup = () =>
  renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-J RED — explicit accessible semantic diagram insertion", () => {
  it("provides a dedicated labeled diagram insertion section", () => {
    expect(controlMarkup()).toContain('aria-label="Infographic diagram templates"');
  });

  it("offers both Process flow and Comparison diagram kinds", () => {
    const html = controlMarkup();
    expect(html).toContain('aria-label="Infographic diagram kind"');
    expect(html).toContain('value="process-flow"');
    expect(html).toContain('value="comparison"');
  });

  it("has a plain-text title and separate process-flow steps input", () => {
    const html = controlMarkup();
    expect(html).toContain('aria-label="Infographic diagram title"');
    expect(html).toContain('aria-label="Infographic diagram steps"');
    expect(html).toContain("<textarea");
  });

  it("provides labeled left and right comparison concepts", () => {
    const html = controlMarkup();
    expect(html).toContain('aria-label="Infographic comparison left"');
    expect(html).toContain('aria-label="Infographic comparison right"');
  });

  it("requires an explicit insertion action and describes undoability", () => {
    const html = controlMarkup();
    expect(html).toContain('aria-label="Insert infographic diagram"');
    expect(html).toContain("Insert diagram");
    expect(html).toContain("Undo");
    expect(html).not.toContain('type="submit"');
  });

  it("leaves the original preview read-only and does not expose templates until authoring opens", () => {
    const preview = previewMarkup();
    expect(preview).toContain('aria-label="Open infographic editor"');
    expect(preview).not.toContain('aria-label="Infographic diagram templates"');
    const workspace = renderToStaticMarkup(createElement(DotWorkspace));
    expect(workspace).toContain("Shape Morph Demo");
    expect(workspace).not.toContain('aria-label="Infographic diagram templates"');
  });

  it("keeps the original two canvases, timeline and save controls", () => {
    const rendered = previewMarkup();
    expect(rendered.match(/<canvas\b/g)).toHaveLength(2);
    expect(rendered).toContain('aria-label="Seek infographic timeline"');
    expect(rendered).toContain('aria-label="Export infographic JSON"');
    expect(controlMarkup()).not.toContain("<canvas");
  });

  it("renders deterministically with no network calls, AI prompts or execution hooks", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(controlMarkup()).toBe(controlMarkup());
      expect(controlMarkup()).not.toContain("/api/ai/plan");
      expect(controlMarkup()).not.toContain("<script>");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
