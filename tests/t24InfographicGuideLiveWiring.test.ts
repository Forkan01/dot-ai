import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import InfographicLivePreview from "@/components/InfographicLivePreview";

/**
 * Source wiring smoke tests intentionally complement (not replace) the pure
 * integration-contract tests and real browser QA. They are RED while R2's
 * existing live preview has not yet integrated the B2-B teaching controls.
 */
const source=readFileSync(
  new URL("../components/InfographicLivePreview.tsx",import.meta.url),"utf8"
);

describe("T24-R3-B2-B RED — one-loop live browser wiring guard",()=>{
  it("imports the standalone accessible teaching playback controls",()=>{
    expect(source).toContain('import InfographicGuidePlaybackControls from "@/components/InfographicGuidePlaybackControls";');
  });
  it("uses shared independent guide/DOT clock helper in the live preview",()=>{
    expect(source).toContain("advanceInfographicLivePlaybackClocks");
    expect(source).toContain("projectInfographicLiveGuide");
  });
  it("uses R3-B1 Canvas painter for opt-in animated explanation",()=>{
    expect(source).toContain("renderInfographicGuideChoreography(");
    expect(source).toContain("renderInfographicPresentation(");
  });
  it("passes node opacity and focus strength into the semantic DOM overlay",()=>{
    expect(source).toMatch(/<InfographicOverlay[\s\S]{0,400}nodeOpacities=\{/);
    expect(source).toMatch(/<InfographicOverlay[\s\S]{0,400}focusStrength=\{/);
  });
  it("mounts teaching control inside active R2 guide, never on initial screen",()=>{
    const guided=source.indexOf("{activeGuide && (");
    const controls=source.indexOf("<InfographicGuidePlaybackControls");
    const legacy=source.indexOf("<InfographicGuideControls");
    expect(guided).toBeGreaterThan(-1);
    expect(controls).toBeGreaterThan(legacy);
    expect(controls).toBeGreaterThan(guided);
    const markup=renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(markup).not.toContain('aria-label="Guided teaching animation"');
    expect(markup).toContain('aria-label="Start guided infographic explanation"');
  });
  it("uses one recurring animation loop, with resize scheduling separate",()=>{
    expect(source.match(/requestAnimationFrame\(\s*advance\s*\)/g)).toHaveLength(1);
    expect(source.match(/requestAnimationFrame\(\s*resize\s*\)/g)).toHaveLength(1);
    expect(source).not.toContain("setInterval(");
  });
  it("reads reduced-motion settings only after hydration and cleans up listener",()=>{
    expect(source).toContain('matchMedia("(prefers-reduced-motion: reduce)")');
    expect(source).toContain('addEventListener("change"');
    expect(source).toContain('removeEventListener("change"');
    expect(source.indexOf('matchMedia("(prefers-reduced-motion: reduce)")'))
      .toBeGreaterThan(source.indexOf("useEffect(() => {"));
  });
  it("preserves the original two canvases and existing DOT controls on SSR",()=>{
    const markup=renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(markup.match(/<canvas\b/g)).toHaveLength(2);
    expect(markup).toContain('aria-label="DOT infographic particle canvas"');
    expect(markup).toContain('aria-label="DOT infographic relationship canvas"');
    expect(markup).toContain('aria-label="Play infographic animation"');
    expect(markup).toContain('aria-label="Seek infographic timeline"');
  });
});
