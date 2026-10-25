import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  acSyntheticPhotosynthesisEnvelope, previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import {
  buildPhotosynthesisVisualStory, type PhotosynthesisConcept,
} from "@/lib/photosynthesisDotVisuals";
import {
  inspectPhotosynthesisObject,
} from "@/lib/photosynthesisObjectInspection";
import {
  afStartingFocus, afChangeFocus, afCameraForSelection,
  afDotBounds, afObjectHitBox, afSelectedKnowledge,
} from "@/lib/photosynthesisGuidedFocus";
import AfGuidedObjectFocus from "@/components/AfGuidedObjectFocus";

const story = () => buildPhotosynthesisVisualStory(
  previewGeminiAsDotLessons(acSyntheticPhotosynthesisEnvelope()).steps
);
const read = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const concepts: PhotosynthesisConcept[] = [
  "sunlight", "leaf", "roots", "carbon-dioxide",
  "water", "sugar", "oxygen",
];

describe("E4-B3C-AF — offline guided camera, object drill-down and relationship tours", () => {
  it("starts in unmodified stage overview with identity camera", () => {
    expect(afStartingFocus()).toEqual({
      stage: 0, selectedId: null, trail: [], deepView: false,
    });
    expect(afCameraForSelection(story(), afStartingFocus())).toEqual({
      x: 0, y: 0, zoom: 1, durationMs: 600,
    });
  });
  it("centers focused camera on real particle bounds for every DOT object", () => {
    const s = story();
    for (const id of concepts) {
      const f = afChangeFocus(s, afStartingFocus(), { type: "select", id });
      const c = afCameraForSelection(s, f);
      const b = afDotBounds(s.glyphs.find(g => g.id === id)!);
      expect(c.zoom).toBeGreaterThan(1.5);
      expect(c.zoom).toBeLessThan(2.2);
      expect(c.x + b.centerX * c.zoom).toBeCloseTo(s.width / 2);
      expect(c.y + b.centerY * c.zoom).toBeCloseTo(s.height / 2);
    }
  });
  it("generates particle-accurate interactive hitboxes with comfortable padding", () => {
    for (const glyph of story().glyphs) {
      const box = afObjectHitBox(glyph);
      expect(box.width).toBeGreaterThan(44);
      expect(box.height).toBeGreaterThan(44);
      for (const point of glyph.dots) {
        expect(point.x).toBeGreaterThanOrEqual(box.x);
        expect(point.y).toBeGreaterThanOrEqual(box.y);
        expect(point.x).toBeLessThanOrEqual(box.x + box.width);
        expect(point.y).toBeLessThanOrEqual(box.y + box.height);
      }
    }
  });
  it("rejects bad or nonfinite glyph geometry", () => {
    const original = story().glyphs[0];
    expect(() => afDotBounds({ ...original, dots: [] })).toThrow();
    expect(() => afDotBounds({
      ...original, dots: original.dots.map((p, i) =>
        i === 0 ? { x: NaN, y: p.y } : p),
    })).toThrow();
  });
  it("selecting water focuses the Mix stage", () => {
    const s = story();
    const state = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "water",
    });
    expect(state).toEqual({
      stage: 1, selectedId: "water", trail: ["water"], deepView: false,
    });
  });
  it("follows the existing water-to-roots connection without inventing edges", () => {
    const s = story();
    const water = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "water",
    });
    const roots = afChangeFocus(s, water, { type: "follow", id: "roots" });
    expect(roots).toEqual({
      stage: 1, selectedId: "roots",
      trail: ["water", "roots"], deepView: false,
    });
    expect(inspectPhotosynthesisObject(s, roots.selectedId)?.label).toBe("Roots");
  });
  it("supports Back navigation and returns from one object to stage overview", () => {
    const s = story();
    const water = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "water",
    });
    const roots = afChangeFocus(s, water, { type: "follow", id: "roots" });
    expect(afChangeFocus(s, roots, { type: "back" })).toEqual(water);
    expect(afChangeFocus(s, water, { type: "back" }))
      .toEqual({ stage: 1, selectedId: null, trail: [], deepView: false });
  });
  it("rejects unconnected or overview-only follow attempts", () => {
    const s = story();
    expect(() => afChangeFocus(s, afStartingFocus(), {
      type: "follow", id: "roots",
    })).toThrow();
    const water = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "water",
    });
    expect(() => afChangeFocus(s, water, {
      type: "follow", id: "oxygen",
    })).toThrow();
    expect(() => afChangeFocus(s, water, {
      type: "follow", id: "leaf",
    })).toThrow();
  });
  it("follows each of the leaf's four real visual relationships", () => {
    const s = story();
    const leaf = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "leaf",
    });
    const connections = inspectPhotosynthesisObject(s, "leaf")!.connections;
    expect(connections).toHaveLength(4);
    for (const c of connections) {
      const next = afChangeFocus(s, leaf, {
        type: "follow", id: c.otherId,
      });
      expect(next.selectedId).toBe(c.otherId);
      expect(next.trail).toEqual(["leaf", c.otherId]);
    }
  });
  it("opens and closes deeper view only after a selection", () => {
    const s = story(), start = afStartingFocus();
    expect(afChangeFocus(s, start, { type: "toggle-deep" })).toEqual(start);
    const leaf = afChangeFocus(s, start, { type: "select", id: "leaf" });
    const deep = afChangeFocus(s, leaf, { type: "toggle-deep" });
    expect(deep.deepView).toBe(true);
    expect(afChangeFocus(s, deep, { type: "toggle-deep" })).toEqual(leaf);
  });
  it("closes deep view and switches relevant stage when following a relationship", () => {
    const s = story();
    const leaf = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "leaf",
    });
    const deep = afChangeFocus(s, leaf, { type: "toggle-deep" });
    const oxygen = afChangeFocus(s, deep, {
      type: "follow", id: "oxygen",
    });
    expect(oxygen.deepView).toBe(false);
    expect(oxygen.stage).toBe(2);
    expect(oxygen.selectedId).toBe("oxygen");
  });
  it("switches stage or resets without persisting old camera or history", () => {
    const s = story();
    const focused = afChangeFocus(s, afStartingFocus(), {
      type: "select", id: "sugar",
    });
    expect(afChangeFocus(s, focused, { type: "stage", stage: 1 }))
      .toEqual({ stage: 1, selectedId: null, trail: [], deepView: false });
    expect(afChangeFocus(s, focused, { type: "reset" }))
      .toEqual(afStartingFocus());
  });
  it("rejects unknown object IDs or invalid stages", () => {
    const s = story(), initial = afStartingFocus();
    expect(() => afChangeFocus(s, initial, {
      type: "select", id: "bad" as PhotosynthesisConcept,
    })).toThrow();
    expect(() => afChangeFocus(s, initial, {
      type: "stage", stage: 9 as 0 | 1 | 2,
    })).toThrow();
  });
  it("provides curated deeper science notes for every accepted object", () => {
    const s = story();
    for (const id of concepts) {
      const detail = afSelectedKnowledge(s, id);
      expect(detail?.deeperTitle.length).toBeGreaterThan(8);
      expect(detail?.observations).toHaveLength(2);
      expect(detail?.keyFact.length).toBeGreaterThan(20);
    }
    expect(afSelectedKnowledge(s, null)).toBeNull();
  });
  it("draws deep close-up from the original DOT point set", () => {
    const jsx = read("components/AfGuidedObjectFocus.tsx");
    expect(jsx).toContain("glyph.dots.map((p, i)");
    expect(jsx).toContain("afDotBounds(glyph)");
    expect(jsx).toContain("data-af-deep=");
    expect(jsx).toContain("aria-expanded={focus.deepView}");
  });
  it("never mutates the previously accepted AD scene during a full object tour", () => {
    const s = story(), before = JSON.stringify(s);
    for (const id of concepts) {
      let f = afChangeFocus(s, afStartingFocus(), { type: "select", id });
      afCameraForSelection(s, f);
      f = afChangeFocus(s, f, { type: "toggle-deep" });
      expect(f.deepView).toBe(true);
    }
    expect(JSON.stringify(s)).toBe(before);
    expect(s.sceneMutations).toBe(0);
    expect(s.providerRequests).toBe(0);
  });
  it("server-renders seven SVG keyboard-selectable objects", () => {
    const html = renderToStaticMarkup(createElement(AfGuidedObjectFocus, {
      story: story(),
    }));
    expect((html.match(/data-af-object=/g) || [])).toHaveLength(7);
    expect(html).toContain("Inspect Green leaves");
    expect(html).toContain("Choose a DOT object");
    expect(html).toContain("Journey");
  });
  it("renders semantic inspector and stage controls", () => {
    const html = renderToStaticMarkup(createElement(AfGuidedObjectFocus, {
      story: story(),
    }));
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Guided teaching stages");
    expect(html).toContain("Previous");
    expect(html).toContain("Next");
    expect(html).toContain("Inputs and products stay connected");
  });
  it("supports keyboard activation, visible focus, responsive layout and reduced motion", () => {
    const jsx = read("components/AfGuidedObjectFocus.tsx");
    const css = read("app/af-preview/af-preview.css");
    expect(jsx).toContain('e.key === "Enter" || e.key === " "');
    expect(jsx).toContain("e.preventDefault()");
    expect(jsx).toContain("tabIndex={0}");
    expect(jsx).toContain("onKeyDown={e => onGlyphKey(e, glyph.id)}");
    expect(jsx).toContain("lg:grid-cols-");
    expect(jsx).toContain("flex flex-wrap gap-2");
    expect(css).toContain("focus-visible");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("transition: none !important");
    expect(css).toContain("display: none");
  });
  it("never reaches any provider or previously frozen application route", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const s = story();
      afChangeFocus(s, afStartingFocus(), { type: "select", id: "leaf" });
      expect(spy).not.toHaveBeenCalled();
      const page = read("app/af-preview/page.tsx");
      expect(page).toContain("acSyntheticPhotosynthesisEnvelope");
      for (const file of [
        "app/af-preview/page.tsx",
        "components/AfGuidedObjectFocus.tsx",
        "lib/photosynthesisGuidedFocus.ts",
      ]) {
        const code = read(file);
        expect(code).not.toContain("LiveOnce");
        expect(code).not.toContain("process.env");
        expect(code).not.toContain("localStorage");
        expect(code).not.toContain("fetch(");
      }
      for (const path of [
        "app/ae-preview/page.tsx",
        "app/api/ai/explore/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        expect(read(path)).not.toContain("AfGuidedObjectFocus");
      }
    } finally {
      spy.mockRestore();
    }
  });
});
