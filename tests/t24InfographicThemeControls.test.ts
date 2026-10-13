import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicThemeControls from "@/components/InfographicThemeControls";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";
import type { InfographicThemeId } from "@/lib/infographicThemes";

const chooser = (activeTheme: InfographicThemeId = "midnight") =>
  renderToStaticMarkup(createElement(InfographicThemeControls, {
    activeTheme, onChange: vi.fn(),
  }));
const preview = () =>
  renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-K RED — explicit infographic theme authoring controls", () => {
  it("renders a dedicated labeled appearance section", () => {
    expect(chooser()).toContain('aria-label="Infographic appearance themes"');
  });

  it("offers the Midnight, Paper and High contrast named themes", () => {
    const html = chooser();
    for (const [id, name] of [
      ["midnight", "Midnight"],
      ["paper", "Paper"],
      ["high-contrast", "High contrast"],
    ] as const) {
      expect(html).toContain('aria-label="Choose ' + name + ' infographic theme"');
      expect(html).toContain(name);
      expect(html).toContain('data-theme-id="' + id + '"');
    }
  });

  it("marks only the active selected theme as pressed", () => {
    const html = chooser("paper");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
    const paperButton = html.match(/<button[^>]*data-theme-id="paper"[^>]*>/)?.[0];
    expect(paperButton).toContain('aria-pressed="true"');
  });

  it("uses explicit non-submit buttons, never automatic theme mutation", () => {
    const html = chooser();
    expect(html.match(/type="button"/g)).toHaveLength(3);
    expect(html).not.toContain('type="submit"');
    expect(html).toContain("Choose");
  });

  it("communicates that the current theme selection is session-only", () => {
    const html = chooser();
    expect(html.toLowerCase()).toContain("session");
    expect(html.toLowerCase()).toContain("json");
  });

  it("keeps the initial infographic preview read-only with no visible chooser", () => {
    const html = preview();
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('aria-label="Infographic appearance themes"');
  });

  it("identifies the default Midnight visual theme without changing Shape Morph", () => {
    expect(preview()).toContain('data-infographic-theme="midnight"');
    const main = renderToStaticMarkup(createElement(DotWorkspace));
    expect(main).toContain("Shape Morph Demo");
    expect(main).not.toContain('aria-label="Infographic appearance themes"');
  });

  it("preserves the existing particle/relationship canvases, playback and JSON controls", () => {
    const html = preview();
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Seek infographic timeline"');
    expect(html).toContain('aria-label="Export infographic JSON"');
    expect(chooser()).not.toContain("<canvas");
  });

  it("is deterministic, server-renderable, and never invokes external APIs", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(chooser()).toBe(chooser());
      expect(chooser("high-contrast")).toBe(chooser("high-contrast"));
      expect(preview()).toBe(preview());
      expect(chooser()).not.toContain("/api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
