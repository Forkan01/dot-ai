import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  buildPhotosynthesisVisualStory, type PhotosynthesisConcept,
  type PhotosynthesisStage,
} from "@/lib/photosynthesisDotVisuals";
import {
  previewGeminiAsDotLessons, acSyntheticPhotosynthesisEnvelope,
} from "@/lib/geminiDotOfflineBridge";
import AdPhotosynthesisExperience from "@/components/AdPhotosynthesisExperience";

const steps = () => previewGeminiAsDotLessons(
  acSyntheticPhotosynthesisEnvelope()
).steps;
const story = () => buildPhotosynthesisVisualStory(steps());
const glyph = (id: PhotosynthesisConcept) =>
  story().glyphs.find(g => g.id === id);
const file = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-AD — meaningful photosynthesis visuals and guided lesson", () => {
  it("builds from the exact validated AC teaching steps, not new model traffic", () => {
    const s = story();
    expect(s.stages.map(x => x.title)).toEqual(["Capture", "Mix", "Make"]);
    expect(s.stages.map(x => x.geminiText))
      .toEqual(steps().map(x => x.explanation));
    expect(s.synthetic).toBe(true);
    expect(s.providerRequests).toBe(0);
    expect(s.sceneMutations).toBe(0);
  });
  it("contains sunlight, leaves, roots, CO2, water, sugar and oxygen", () => {
    expect(story().glyphs.map(g => g.id)).toEqual([
      "sunlight", "leaf", "roots", "carbon-dioxide",
      "water", "sugar", "oxygen",
    ]);
  });
  it("composes recognizable dot groups instead of three unrelated placeholders", () => {
    const s = story();
    expect(s.glyphs.every(g => g.dots.length >= 24)).toBe(true);
    expect(s.glyphs.reduce((n, g) => n + g.dots.length, 0))
      .toBeGreaterThan(500);
    expect(glyph("sunlight")!.dots.length).toBeGreaterThan(100);
    expect(glyph("leaf")!.dots.length).toBeGreaterThan(150);
  });
  it("keeps every particle within the fixed SVG viewport", () => {
    const s = story();
    expect(s.width).toBe(960);
    expect(s.height).toBe(560);
    for (const group of s.glyphs) {
      for (const p of group.dots) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(s.width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(s.height);
      }
    }
  });
  it("makes sun rays and leaves geometrically distinctive", () => {
    const sun = glyph("sunlight")!, leaf = glyph("leaf")!;
    expect(Math.min(...sun.dots.map(p => p.x))).toBeLessThan(120);
    expect(Math.max(...sun.dots.map(p => p.x))).toBeGreaterThan(210);
    expect(Math.min(...leaf.dots.map(p => p.y))).toBeLessThan(220);
    expect(Math.max(...leaf.dots.map(p => p.y))).toBeGreaterThan(400);
  });
  it("shows clear photosynthesis direction: light/CO2/water in, products out", () => {
    const flows = story().flows;
    expect(flows).toHaveLength(5);
    expect(flows.map(f => [f.from, f.to])).toEqual([
      ["sunlight", "leaf"], ["carbon-dioxide", "leaf"],
      ["water", "roots"], ["leaf", "sugar"], ["leaf", "oxygen"],
    ]);
  });
  it("assigns flows to capture, input-use and production stages", () => {
    expect(story().flows.map(f => f.stage)).toEqual([0, 1, 1, 2, 2]);
  });
  it("never references an unknown visual glyph in a flow", () => {
    const s = story(), ids = new Set(s.glyphs.map(g => g.id));
    for (const f of s.flows) {
      expect(ids.has(f.from)).toBe(true);
      expect(ids.has(f.to)).toBe(true);
      expect(f.path.startsWith("M ")).toBe(true);
    }
  });
  it("shows leaf in every step and source/product focus per stage", () => {
    expect(glyph("leaf")?.activeStages).toEqual([0, 1, 2]);
    expect(glyph("sunlight")?.activeStages).toEqual([0]);
    expect(glyph("water")?.activeStages).toEqual([1]);
    expect(glyph("carbon-dioxide")?.activeStages).toEqual([1]);
    expect(glyph("sugar")?.activeStages).toEqual([2]);
    expect(glyph("oxygen")?.activeStages).toEqual([2]);
  });
  it("corrects the oversimplified sunlight-mixing wording with teaching notes", () => {
    expect(story().stages[0].teachingNote).toContain("Chlorophyll");
    expect(story().stages[0].teachingNote).toContain(
      "not a material mixed with water");
    expect(story().stages[1].teachingNote).toContain("Roots absorb water");
    expect(story().stages[2].teachingNote).toContain("releases oxygen");
  });
  it("disclaims simulation and marks illustration synthetic/read-only", () => {
    const s = story();
    expect(s.readOnly).toBe(true);
    expect(s.synthetic).toBe(true);
    expect(s.providerRequests).toBe(0);
    expect(s.sceneMutations).toBe(0);
  });
  it("keeps all new DOT geometry deterministic and source steps untouched", () => {
    const input = steps(), old = JSON.stringify(input);
    const a = buildPhotosynthesisVisualStory(input);
    const b = buildPhotosynthesisVisualStory(input);
    expect(a).toEqual(b);
    expect(a.glyphs).not.toBe(b.glyphs);
    expect(JSON.stringify(input)).toBe(old);
  });
  it("rejects unrelated model topics instead of mislabeling them photosynthesis", () => {
    const bad = steps().map(s => ({ ...s }));
    bad[0].heading = "Volcano";
    expect(() => buildPhotosynthesisVisualStory(bad)).toThrow();
  });
  it("rejects missing, reordered or malformed stages", () => {
    const expected = steps();
    for (const bad of [
      [], expected.slice(0, 2),
      [...expected].reverse(),
      expected.map((s, i) => i === 1 ? { ...s, index: 3 as const } : s),
      expected.map((s, i) => i === 2 ? { ...s, explanation: "" } : s),
    ]) {
      expect(() => buildPhotosynthesisVisualStory(bad)).toThrow();
    }
  });
  it("rejects long or nonsensical teaching text before it reaches the screen", () => {
    const bad = steps().map(s => ({ ...s }));
    bad[2].explanation = "x".repeat(200);
    expect(() => buildPhotosynthesisVisualStory(bad)).toThrow();
  });
  it("server-renders a real SVG with the plant's inputs and outputs", () => {
    const html = renderToStaticMarkup(
      createElement(AdPhotosynthesisExperience, { story: story() })
    );
    for (const term of ["Sunlight", "Green leaves", "Roots", "CO₂",
      "H₂O", "Sugar", "O₂", "Soil"]) {
      expect(html).toContain(term);
    }
    expect(html).toContain("<svg");
    expect(html).toContain("data-concept=");
  });
  it("server-renders stage controls and learner-friendly explanation", () => {
    const html = renderToStaticMarkup(
      createElement(AdPhotosynthesisExperience, { story: story() })
    );
    expect(html).toContain("Previous");
    expect(html).toContain("Next stage");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Chlorophyll");
    expect(html).toContain("One process, clearly connected");
  });
  it("never routes infographic connectors through the card body", () => {
    const code = file("components/AdPhotosynthesisExperience.tsx");
    expect(code).toContain("lg:inline");
    expect(code).toContain("lg:hidden");
    expect(code).toContain("min-w-0 flex-1 rounded-2xl border");
    expect(code).not.toContain("strokeDasharray=\"7 6\"");
    expect(code).toContain("Select any card to focus the diagram");
  });
  it("honors reduced-motion preference without reducing information", () => {
    const css = file("app/ad-preview/ad-preview.css");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("display: none");
    expect(css).toContain("transition-duration: 0ms");
    expect(file("components/AdPhotosynthesisExperience.tsx"))
      .toContain("ad-flow-particle");
  });
  it("keeps all accepted provider/route code frozen and no additional Google call", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      buildPhotosynthesisVisualStory(steps());
      expect(spy).not.toHaveBeenCalled();
      const route = file("app/ad-preview/page.tsx");
      expect(route).toContain("acSyntheticPhotosynthesisEnvelope");
      expect(route).toContain("buildPhotosynthesisVisualStory");
      expect(route).not.toContain("fetch(");
      expect(route).not.toContain("LiveOnce");
      for (const path of ["app/api/ai/explore/route.ts",
        "app/api/ai/infographic/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1"]) {
        expect(file(path)).not.toContain("AdPhotosynthesisExperience");
        expect(file(path)).not.toContain("photosynthesisDotVisuals");
      }
    } finally {
      spy.mockRestore();
    }
  });
});
