import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import RootPage from "../app/page";
import AlivePreviewPage from "../app/alive-preview/page";
import DotAlivePreview from "../components/DotAlivePreview";
import {
  denyDotPreviewInProduction,
  DOT_INTERNAL_PREVIEW_ROUTES,
} from "../lib/v1PrivateHostRoutePolicy";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const render = () => renderToStaticMarkup(createElement(DotAlivePreview));

describe("DOT Alive A — isolated responsive single-canvas homepage preview", () => {
  it("renders a living canvas with a crisp accessible title fallback", () => {
    const html = render();
    expect(html).toContain('aria-label="DOT Alive aquarium homepage preview"');
    expect(html).toContain("<canvas");
    expect(html).toContain("DOT AI");
    expect(html).toContain("LEARN VISUALLY");
    expect(html).not.toContain("<img");
  });

  it("keeps one real DOM textarea and a native submit button", () => {
    const html = render();
    expect(html).toContain("<form");
    expect(html).toContain("<textarea");
    expect(html).toContain('name="learning-prompt"');
    expect(html).toContain('type="submit"');
    expect(html).toContain('aria-label="Ask DOT what you want to understand"');
    expect(html).toContain('aria-label="Visualize selected learning topic"');
  });

  it("retains Explore and Infographic choices and valid radio semantics", () => {
    const html = render();
    expect(html).toContain("Explore");
    expect(html).toContain("Infographic");
    expect(html).toContain('name="learning-view"');
    expect((html.match(/type="radio"/g) ?? [])).toHaveLength(2);
    expect(html).toContain('value="explore"');
    expect(html).toContain('value="infographic"');
  });

  it("has a keyboard-operable Options trigger", () => {
    const html = render();
    expect(html).toContain('aria-label="Options"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="dot-alive-options"');
  });

  it("keeps authored Samples and Engine Lab in the menu source", () => {
    const src = source("components/DotAlivePreview.tsx");
    expect(src).toContain("/explore?topic=sun-earth-motion");
    expect(src).toContain("/explore?topic=circuit-components");
    expect(src).toContain("/explore?experience=adaptive");
    expect(src).toContain("/infographic?topic=sun-earth-motion");
    expect(src).toContain('href="/studio"');
  });

  it("preserves the existing offline learning resolver, never calls Gemini", () => {
    const code = source("components/DotAlivePreview.tsx");
    expect(code).toContain("resolveStudentLearningPrompt(prompt, intent)");
    expect(code).toContain("window.location.assign(route)");
    expect(code).not.toContain("/api/byok");
    expect(code).not.toContain("/api/ai/plan");
    expect(code).not.toContain("GOOGLE_CLIENT_SECRET");
    expect(code).not.toContain("GEMINI_API_KEY");
  });

  it("keeps an accessible status area for unsupported topics", () => {
    const html = render();
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="status"');
    expect(source("components/DotAlivePreview.tsx"))
      .toContain("Arbitrary AI generation isn't enabled yet.");
  });

  it("does not put core inputs inside the decorative canvas", () => {
    const html = render();
    expect(html).toContain('aria-hidden="true"');
    expect(html.indexOf("</canvas>")).toBeLessThan(html.indexOf("<form"));
    expect(source("components/DotAliveCanvas.tsx")).toContain("pointer-events-none");
  });

  it("does not break the established root homepage during visual QA", () => {
    const root = renderToStaticMarkup(createElement(RootPage));
    expect(root).toContain("What would you like to understand?");
    const preview = renderToStaticMarkup(createElement(AlivePreviewPage));
    expect(preview).toContain("LEARN VISUALLY");
    expect(root).not.toContain('aria-label="DOT Alive aquarium homepage preview"');
  });

  it("denies the isolated preview and descendants in production", () => {
    expect(DOT_INTERNAL_PREVIEW_ROUTES).toContain("/alive-preview");
    expect(denyDotPreviewInProduction("/alive-preview", "production")).toBe(true);
    expect(denyDotPreviewInProduction("/alive-preview/test", "production")).toBe(true);
    expect(denyDotPreviewInProduction("/alive-preview", "development")).toBe(false);
  });

  it("uses existing DOT particle targets and loop with no remote assets", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain('from "@/lib/dotEngine"');
    expect(canvas).toContain("createDotAliveSchoolTargets(");
    expect(canvas).toContain("updateDots(dots, dt)");
    expect(canvas).toContain("setTargets(dots");
    expect(canvas).not.toContain("fetch(");
    expect(canvas).not.toContain("<video");
    expect(canvas).not.toContain("<img");
  });

  it("implements reduced-motion still frames, resize cleanup and hidden-tab pause", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("prefers-reduced-motion: reduce");
    expect(canvas).toContain("document.hidden");
    expect(canvas).toContain("ResizeObserver");
    expect(canvas).toContain("resize.disconnect()");
    expect(canvas).toContain('removeEventListener("visibilitychange"');
  });

  it("does not invoke any server call while prerendering the preview", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      render();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
