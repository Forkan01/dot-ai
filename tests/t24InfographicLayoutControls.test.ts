import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicLayoutControls from "@/components/InfographicLayoutControls";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";

const markup = () => renderToStaticMarkup(createElement(
  InfographicLayoutControls, { onApply: vi.fn() }
));
const preview = () => renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-I RED — explicit infographic layout preset controls", () => {
  it("exposes an accessible dedicated layout section", () => {
    expect(markup()).toContain('aria-label="Infographic layout presets"');
  });

  it("offers a labeled explainer layout action", () => {
    const html = markup();
    expect(html).toContain('aria-label="Apply explainer layout"');
    expect(html).toContain("Explainer");
  });

  it("offers a labeled vertical steps layout action", () => {
    const html = markup();
    expect(html).toContain('aria-label="Apply vertical steps layout"');
    expect(html).toContain("Vertical steps");
  });

  it("makes layout user-controlled instead of silently replacing drag positions", () => {
    const html = markup();
    expect(html).toContain("Apply");
    expect(html).toContain("Undo");
    expect(html).not.toContain('type="submit"');
  });

  it("does not allocate a third DOT canvas or expose primitive transform controls", () => {
    const html = markup();
    expect(html).not.toContain("<canvas");
    expect(html).not.toContain("Drag DOT");
    expect(preview().match(/<canvas\b/g)).toHaveLength(2);
  });

  it("keeps the original read-only infographic and Shape Morph default", () => {
    const initial = preview();
    expect(initial).toContain('aria-label="Open infographic editor"');
    expect(initial).not.toContain('aria-label="Infographic layout presets"');
    const legacy = renderToStaticMarkup(createElement(DotWorkspace));
    expect(legacy).toContain("Shape Morph Demo");
    expect(legacy).not.toContain('aria-label="Infographic layout presets"');
  });

  it("is deterministic, React-escaped and makes no provider requests", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(markup()).toBe(markup());
      expect(markup()).not.toContain("/api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
