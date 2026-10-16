import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RootPage from "@/app/page";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import StudentHome from "@/components/StudentHome";
import StudentNavigation from "@/components/StudentNavigation";
import StudentExplore from "@/components/StudentExplore";
import StudentInfographic from "@/components/StudentInfographic";
import DotWorkspace from "@/components/DotWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";

const render = (element: ReactElement) => renderToStaticMarkup(element);

describe("T25-A1 RED — student-first routes, accessible entry and engine reuse", () => {
  it("renders DOT's prompt-first Home on the root route instead of default Shape Morph", () => {
    const html = render(createElement(RootPage));
    expect(html).toContain("What would you like to understand?");
    expect(html).toContain('aria-label="DOT learning navigation"');
    expect(html).not.toContain("Shape Morph Demo");
  });

  it("gives learners one labeled prompt input and keyboard-native submit button", () => {
    const html = render(createElement(StudentHome));
    expect(html).toContain("<form");
    expect(html).toContain('aria-label="Ask DOT what you want to understand"');
    expect(html).toContain('type="submit"');
    expect(html).toContain("<label");
  });

  it("offers explicit Explore and Infographic intentions without auto-calling AI", () => {
    const html = render(createElement(StudentHome));
    expect(html).toContain("Explore");
    expect(html).toContain("Infographic");
    expect(html).toContain('name="learning-view"');
    expect(html).toContain('type="radio"');
  });

  it("promotes one real, locally supported lesson with direct entry points", () => {
    const html = render(createElement(StudentHome));
    expect(html).toContain("Sun");
    expect(html).toContain("Earth");
    expect(html).toContain('href="/explore?topic=sun-earth-motion"');
    expect(html).toContain('href="/infographic?topic=sun-earth-motion"');
  });

  it("does not advertise unavailable arbitrary AI generation as already working", () => {
    const html = render(createElement(StudentHome));
    expect(html.toLowerCase()).toContain("demo");
    expect(html).not.toContain('action="/api/ai/infographic"');
    expect(html).not.toContain("OPENAI_API_KEY");
  });

  it("provides an accessible local feedback area for unsupported questions", () => {
    const html = render(createElement(StudentHome));
    expect(html).toContain('aria-live="polite"');
  });

  it("shows a clear Home, Explore, Infographic, and separate Engine Lab navigation", () => {
    const html = render(createElement(StudentNavigation, { active:"home" }));
    expect(html).toContain('aria-label="DOT learning navigation"');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/explore"');
    expect(html).toContain('href="/infographic"');
    expect(html).toContain('href="/studio"');
    expect(html).toContain("Engine Lab");
  });

  it("marks exactly the Home link current on the Home route", () => {
    const html = render(createElement(StudentNavigation, { active:"home" }));
    expect((html.match(/aria-current="page"/g) ?? [])).toHaveLength(1);
    expect(html).toMatch(/<a(?=[^>]*href="\/")(?=[^>]*aria-current="page")[^>]*>/);
  });

  it("marks the Explore route current without lying about the Infographic tab", () => {
    const html = render(createElement(StudentNavigation, { active:"explore" }));
    expect((html.match(/aria-current="page"/g) ?? [])).toHaveLength(1);
    expect(html).toMatch(/<a(?=[^>]*href="\/explore")(?=[^>]*aria-current="page")[^>]*>/);
  });

  it("marks the Infographic route current and preserves real anchor navigation", () => {
    const html = render(createElement(StudentNavigation, { active:"infographic" }));
    expect((html.match(/aria-current="page"/g) ?? [])).toHaveLength(1);
    expect(html).toMatch(/<a(?=[^>]*href="\/infographic")(?=[^>]*aria-current="page")[^>]*>/);
  });

  it("renders a live Explore canvas rather than a static generated image", () => {
    const html = render(createElement(StudentExplore));
    expect(html).toContain('aria-label="DOT Explore learning workspace"');
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
    expect(html).not.toContain("<img");
  });

  it("offers selected-object details and an existing interactive Earth movement", () => {
    const html = render(createElement(ExplorePage));
    expect(html).toContain('aria-label="Object inspector"');
    expect(html).toContain("Sun");
    expect(html).toContain("Earth");
    expect(html).toContain('aria-label="Move Earth"');
  });

  it("does not claim a real-world orbital physics simulation in Explore", () => {
    const html = render(createElement(ExplorePage)).toLowerCase();
    expect(html).toContain("keyframe");
    expect(html).toContain("not an orbital physics simulation");
  });

  it("reuses the real T24 infographic particle and relationship canvases", () => {
    const html = render(createElement(InfographicPage));
    expect(html).toContain('aria-label="DOT student infographic page"');
    expect(html).toContain('aria-label="DOT infographic particle canvas"');
    expect(html).toContain('aria-label="DOT infographic relationship canvas"');
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
  });

  it("retains the real guided lesson entry and original DOT timeline on Infographic", () => {
    const html = render(createElement(StudentInfographic));
    expect(html).toContain('aria-label="Start guided infographic explanation"');
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
  });

  it("keeps the complete legacy engine in Engine Lab with the original default mode", () => {
    const html = render(createElement(StudioPage));
    expect(html).toContain('aria-label="DOT preview mode"');
    expect(html).toContain("Shape Morph Demo");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Shape Morph<\/button>/);
  });

  it("does not alter the original DotWorkspace rendering contract", () => {
    const before = render(createElement(DotWorkspace));
    const after = render(createElement(DotWorkspace));
    expect(before).toBe(after);
    expect(before).toContain('aria-label="DOT preview mode"');
    expect(before).not.toContain('aria-label="DOT learning navigation"');
  });

  it("keeps the original infographic component available independently", () => {
    const html = render(createElement(InfographicLivePreview));
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Start guided infographic explanation"');
  });

  it("does not perform model, storage or network operations during student SSR", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      render(createElement(StudentHome));
      render(createElement(StudentNavigation, { active:"home" }));
      render(createElement(StudentExplore));
      render(createElement(StudentInfographic));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
