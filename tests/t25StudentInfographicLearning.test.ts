import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import StudentInfographic from "@/components/StudentInfographic";
import InfographicLivePreview from "@/components/InfographicLivePreview";

const render = (node: ReactElement) => renderToStaticMarkup(node);
const studentRoute = () => render(createElement(StudentInfographic));
const studentVariant = () =>
  render(createElement(InfographicLivePreview, { variant: "student" } as never));
const authoring = () => render(createElement(InfographicLivePreview));
const studentSource = readFileSync(resolve(process.cwd(), "components/StudentInfographic.tsx"), "utf8");
const infographicSource = readFileSync(resolve(process.cwd(), "components/InfographicLivePreview.tsx"), "utf8");

describe("T25-A3-A RED — simple student infographic and preserved T24 engineering demo", () => {
  it("keeps two actual DOT canvas layers on the student learning route", () => {
    const html = render(createElement(InfographicPage));
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="DOT infographic particle canvas"');
    expect(html).toContain('aria-label="DOT infographic relationship canvas"');
  });

  it("marks Infographic as the active student navigation item", () => {
    const html = studentRoute();
    expect(html).toContain('aria-label="DOT learning navigation"');
    expect(html).toMatch(/<a(?=[^>]*href="\/infographic")(?=[^>]*aria-current="page")[^>]*>/);
  });

  it("chooses the explicit student variant instead of embedding authoring demo by default", () => {
    expect(studentSource).toContain('variant="student"');
    expect(infographicSource).toContain('variant = "authoring"');
  });

  it("offers an accessible learner-first region separate from editing", () => {
    const html = studentVariant();
    expect(html).toContain('aria-label="Student infographic learning controls"');
    expect(html).not.toContain('aria-label="Infographic file controls"');
  });

  it("uses a grounded, student-readable Sun/Earth lesson heading", () => {
    const html = studentVariant();
    expect(html).toContain("Sun");
    expect(html).toContain("Earth");
    expect(html).toMatch(/step.by.step|guided|learn/i);
    expect(html).not.toContain("DOT AI — Infographic Demo");
  });

  it("does not show the authoring editor toggle on the student route", () => {
    const html = studentRoute();
    expect(html).not.toContain('aria-label="Open infographic editor"');
    expect(html).not.toContain('aria-label="Close infographic editor"');
    expect(html).not.toContain("Edit infographic");
  });

  it("does not offer JSON import/export controls in student learning mode", () => {
    const html = studentVariant();
    expect(html).not.toContain('aria-label="Export infographic JSON"');
    expect(html).not.toContain('aria-label="Import infographic JSON"');
    expect(html).not.toContain("Export JSON to keep edits");
    expect(html).not.toContain('type="file"');
  });

  it("keeps the original Start guide action available and prominent", () => {
    const html = studentVariant();
    expect(html).toContain('aria-label="Start guided infographic explanation"');
    expect(html).toContain("Start guide");
  });

  it("preserves real DOT animation play, reset and seek controls", () => {
    const html = studentRoute();
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Reset infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
    expect(html).toContain('type="range"');
  });

  it("labels the original DOT clock separately from the guide clock", () => {
    const html = studentVariant();
    expect(html).toContain('aria-label="DOT animation controls"');
    expect(html).toContain("Timeline");
  });

  it("does not change or duplicate the existing guide/navigation/playback implementation", () => {
    expect(infographicSource).toContain("<InfographicGuideControls");
    expect(infographicSource).toContain("<InfographicGuidePlaybackControls");
    expect(infographicSource).toContain("advanceInfographicLivePlaybackClocks(");
    expect(infographicSource).toContain("onNavigate={guideNavigate}");
    expect(infographicSource).toContain("onAction={guideAction}");
  });

  it("retains original authored semantic explanation in accessible DOM", () => {
    const html = studentVariant();
    expect(html).toContain('aria-label="Infographic explanation"');
    expect(html).toContain('aria-label="Concept relationships"');
    expect(html).toContain('data-object-id="earth"');
  });

  it("keeps teaching scope truthful, without claiming orbital physics simulation", () => {
    const html = studentVariant().toLowerCase();
    expect(html).toContain("keyframe");
    expect(html).toContain("not an orbital physics simulation");
  });

  it("remains screen-readable and internally scrollable in a bounded student panel", () => {
    const html = studentVariant();
    expect(html).toContain('data-student-infographic="true"');
    expect(html).toContain("overflow-y-auto");
    expect(html).toContain("max-h-");
  });

  it("preserves authoring as the backwards-compatible default mode", () => {
    const html = authoring();
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html).toContain("Edit infographic");
    expect(html).toContain("DOT AI — Infographic Demo");
  });

  it("retains authoring file transfer and explicit edit persistence", () => {
    const html = authoring();
    expect(html).toContain('aria-label="Infographic file controls"');
    expect(html).toContain('aria-label="Export infographic JSON"');
    expect(html).toContain('aria-label="Import infographic JSON"');
    expect(html).toContain("Export JSON to keep edits");
  });

  it("does not strip T24 canvases or guides from the default legacy preview", () => {
    const html = authoring();
    expect(html.match(/<canvas\b/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Start guided infographic explanation"');
    expect(html).toContain('aria-label="Play infographic animation"');
  });

  it("preserves standalone Engine Lab default Shape Morph entry", () => {
    const html = render(createElement(StudioPage));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="DOT preview mode"');
    expect(html).not.toContain('aria-label="Student infographic learning controls"');
  });

  it("keeps server markup deterministic for student and authoring modes", () => {
    expect(studentVariant()).toBe(studentVariant());
    expect(authoring()).toBe(authoring());
    expect(studentRoute()).toBe(studentRoute());
  });

  it("does not trigger automatic external model requests while rendering", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      studentRoute();
      studentVariant();
      authoring();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("keeps OS reduced-motion handling and single-clock scheduling mechanism", () => {
    expect(infographicSource).toContain("prefers-reduced-motion: reduce");
    expect(infographicSource).toContain("advanceInfographicLivePlaybackClocks(");
    expect(infographicSource).toContain("cancelAnimationFrame(animationFrame)");
  });
});
