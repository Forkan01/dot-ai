import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicFileControls from "@/components/InfographicFileControls";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";

function files(status = "Not saved") {
  return renderToStaticMarkup(createElement(InfographicFileControls, {
    exportJson: vi.fn(() => "{}"),
    importJson: vi.fn(),
    status,
  }));
}
const demo = () =>
  renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-G RED — explicit browser file import and export", () => {
  it("exposes an accessible standalone infographic file transfer region", () => {
    const html = files();
    expect(html).toContain('aria-label="Infographic file controls"');
    expect(html).toContain("Export JSON");
    expect(html).toContain("Import JSON");
  });

  it("contains an explicit export button and an explicit accessible import chooser", () => {
    const html = files();
    expect(html).toContain('aria-label="Export infographic JSON"');
    expect(html).toContain('aria-label="Import infographic JSON"');
    expect(html).toContain('type="file"');
    expect(html).toContain('accept=".json,application/json"');
    expect(html).not.toContain('type="submit"');
  });

  it("displays a meaningful status region instead of silent imports", () => {
    const html = files("Save complete");
    expect(html).toContain('role="status"');
    expect(html).toContain("Save complete");
  });

  it("adds the file controls to the mounted Infographic Demo, without opening the editor automatically", () => {
    const html = demo();
    expect(html).toContain('aria-label="Infographic file controls"');
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('aria-label="Infographic editor"');
  });

  it("preserves the original two canvas surfaces and DOT playback controls", () => {
    const html = demo();
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
    expect(html).toContain('aria-label="Export infographic JSON"');
  });

  it("does not expose save controls in the Shape Morph default mode or legacy Sun/Earth editor", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain("Sun &amp; Earth");
    expect(html).not.toContain('aria-label="Infographic file controls"');
  });

  it("is deterministic, network-free and displays no hidden credentials", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(files()).toBe(files());
      expect(demo()).toBe(demo());
      expect(files()).not.toContain("OPENAI_API_KEY");
      expect(files()).not.toContain("/api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
