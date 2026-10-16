import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentInfographicLessonProgress from "@/components/StudentInfographicLessonProgress";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import StudentInfographic from "@/components/StudentInfographic";
import StudioPage from "@/app/studio/page";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import {
  createInfographicGuidePlayback, reduceInfographicGuidePlayback,
} from "@/lib/infographicGuidePlayback";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";

const source = readFileSync(resolve(process.cwd(), "components/InfographicLivePreview.tsx"), "utf8");
const progressSource = readFileSync(
  resolve(process.cwd(), "components/StudentInfographicLessonProgress.tsx"), "utf8"
);

function guide(): InfographicGuideV1 {
  const result = createInfographicDemoGuide(
    createEditableInfographicDemoLayer(),
    createInfographicLiveFrame(0, 800, 600).scene
  );
  if (!result) throw new Error("Expected existing compatible three-step DOT lesson");
  return result;
}
const manual = (g: InfographicGuideV1) => createInfographicGuidePlayback(g);
function html(g = guide(), state: InfographicGuidePlaybackState = manual(g)) {
  return renderToStaticMarkup(createElement(StudentInfographicLessonProgress, {
    guide: g, state,
  }));
}
const view = (variant: "authoring" | "student") =>
  renderToStaticMarkup(createElement(InfographicLivePreview, { variant }));

describe("T25-A3-B RED — accessible student-only lesson progress", () => {
  it("renders an accessible ordered list of real authored lesson steps", () => {
    const markup = html();
    expect(markup).toContain('<ol');
    expect(markup).toContain('aria-label="Lesson steps"');
    expect(markup).toContain('</ol>');
  });

  it("shows the authentic authored titles in original guide order", () => {
    const g = guide(), markup = html(g);
    for (const step of g.steps) expect(markup).toContain(step.title);
    expect(markup.indexOf(g.steps[0].title)).toBeLessThan(markup.indexOf(g.steps[1].title));
  });

  it("labels the outline with truthfully ordinal one-based progress", () => {
    expect(html()).toContain("Step 1 of 3");
  });

  it("includes an accessible native progress element instead of an invented mastery score", () => {
    const markup = html();
    expect(markup).toContain('<progress');
    expect(markup).toContain('aria-label="Lesson step position"');
    expect(markup).toContain('max="3"');
    expect(markup).toContain('value="1"');
  });

  it("marks exactly one current step for screen-reader navigation", () => {
    const markup = html();
    expect((markup.match(/aria-current="step"/g) ?? [])).toHaveLength(1);
  });

  it("updates step outline and native progress to current manual middle step", () => {
    const g = guide();
    const next = reduceInfographicGuidePlayback(g, manual(g), {
      type: "navigate", direction: "next",
    });
    const markup = html(g, next);
    expect(markup).toContain("Step 2 of 3");
    expect(markup).toContain('value="2"');
    expect((markup.match(/aria-current="step"/g) ?? [])).toHaveLength(1);
  });

  it("uses the animated guide seek to show the correct last step", () => {
    const g = guide();
    const active = reduceInfographicGuidePlayback(g, manual(g), { type: "start" });
    const last = reduceInfographicGuidePlayback(g, active, { type: "seek", timeMs: 4000 });
    const markup = html(g, last);
    expect(markup).toContain("Step 3 of 3");
    expect(markup).toContain('value="3"');
  });

  it("does not repeat narration or introduce fake new lesson material", () => {
    const g = guide(), markup = html(g);
    expect(markup).not.toContain(g.steps[0].narration);
    expect(markup).not.toContain("Step 4 of 3");
    expect(markup).not.toContain("Simulation complete");
  });

  it("is a read-only outline without new navigation, timeline, canvas or API controls", () => {
    const markup = html();
    expect(markup).not.toContain('<button');
    expect(markup).not.toContain('<canvas');
    expect(markup).not.toContain('type="range"');
    expect(markup).not.toContain('type="file"');
    expect(markup).not.toContain('OPENAI_API_KEY');
  });

  it("supports narrow screens without forcing a wide unscrollable step row", () => {
    expect(progressSource).toContain("overflow-x-auto");
    expect(progressSource).toContain("min-w-0");
  });

  it("is deterministic and has no SSR network or persistence side effects", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      expect(html()).toBe(html());
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("is wired to the actual active T24 guide and playback, student-only", () => {
    expect(source).toContain("<StudentInfographicLessonProgress");
    expect(source).toMatch(/isStudent\s*&&\s*activeGuide/);
    expect(source).toContain("guide={activeGuide.guide}");
    expect(source).toContain("state={activeGuide.playback}");
  });

  it("does not show guide-step progress before learner starts the guide", () => {
    expect(view("student")).not.toContain('aria-label="Lesson steps"');
    expect(view("student")).toContain('aria-label="Start guided infographic explanation"');
  });

  it("preserves original authoring preview and standalone Engine Lab", () => {
    const legacy = view("authoring");
    const studio = renderToStaticMarkup(createElement(StudioPage));
    expect(legacy).toContain('aria-label="Open infographic editor"');
    expect(legacy).toContain('aria-label="Export infographic JSON"');
    expect(legacy).not.toContain('aria-label="Lesson steps"');
    expect(studio).toContain("Shape Morph Demo");
    expect(studio).not.toContain('aria-label="Lesson steps"');
  });

  it("retains independent T24 playback and all original DOT canvas layers", () => {
    const markup = view("student");
    expect(markup.match(/<canvas\b/g)).toHaveLength(2);
    expect(markup).toContain('aria-label="DOT infographic particle canvas"');
    expect(markup).toContain('aria-label="DOT infographic relationship canvas"');
    expect(source).toContain("advanceInfographicLivePlaybackClocks(");
    expect(source).toContain("<InfographicGuideControls");
    expect(source).toContain("<InfographicGuidePlaybackControls");
  });

  it("keeps a scrollable bounded student lesson card and the active student shell", () => {
    const markup = renderToStaticMarkup(createElement(StudentInfographic));
    expect(markup).toContain('aria-label="Student infographic learning controls"');
    expect(markup).toContain("overflow-y-auto");
    expect(source).toContain("overscroll-contain");
    expect(source).toContain("max-h-");
    expect(markup).toContain('aria-current="page"');
  });

  it("keeps the current T24 reduced-motion semantics and single RAF control source", () => {
    expect(source).toContain("prefers-reduced-motion: reduce");
    expect(source).toContain("cancelAnimationFrame(animationFrame)");
    expect((source.match(/const scheduleFrame =/g) ?? [])).toHaveLength(1);
  });
});
