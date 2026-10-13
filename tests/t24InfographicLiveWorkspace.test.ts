import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DotWorkspace from "@/components/DotWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

function markup() {
  return renderToStaticMarkup(createElement(InfographicLivePreview));
}

describe("T24-D RED — opt-in live infographic preview", () => {
  it("adds a third accessible preview choice without changing the initial Shape Morph mode", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain('aria-label="DOT preview mode"');
    expect(html).toContain("Shape Morph");
    expect(html).toContain("Sun &amp; Earth");
    expect(html).toContain("Infographic Demo");
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="Infographic explanation"');
  });

  it("keeps legacy Shape Morph as the one pressed mode on initial load", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toMatch(/aria-pressed="true"[^>]*>Shape Morph<\/button>/);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Infographic Demo<\/button>/);
    expect(html).not.toContain('aria-label="DOT infographic particle canvas"');
  });

  it("mounts two clearly labeled canvas surfaces for particles and semantic links", () => {
    const html = markup();
    expect(html).toContain('aria-label="DOT infographic particle canvas"');
    expect(html).toContain('aria-label="DOT infographic relationship canvas"');
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
  });

  it("presents semantic text, panels and DOT object descriptions as accessible HTML", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic explanation"');
    expect(html).toContain("<h2");
    expect(html).toContain('data-object-id="earth"');
    expect(html).toContain('aria-label="Concept relationships"');
  });

  it("provides play, reset and seek controls without enabling playback by default", () => {
    const html = markup();
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Reset infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
    expect(html).toContain('type="range"');
    expect(html).not.toContain('aria-label="Pause infographic animation"');
  });

  it("declares the educational scope instead of claiming an orbital physics simulation", () => {
    const html = markup().toLowerCase();
    expect(html).toContain("keyframe");
    expect(html).toContain("not an orbital physics simulation");
  });

  it("isolates preview layers from mouse and touch interactions", () => {
    const html = markup();
    expect(html).toContain("pointer-events-none");
    expect(html).not.toContain('aria-label="Approve AI plan"');
    expect(html).not.toContain('aria-label="Delete Earth"');
  });

  it("renders deterministic initial semantic state without model calls or secrets", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const before = markup();
      const after = markup();
      expect(before).toBe(after);
      expect(before).not.toContain("OPENAI_API_KEY");
      expect(before).not.toContain("api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
      expect(createInfographicLiveFrame(0, 800, 600).timeMs).toBe(0);
    } finally {
      spy.mockRestore();
    }
  });
});
