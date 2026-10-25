import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  acSyntheticPhotosynthesisEnvelope,
  previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import {
  buildPhotosynthesisVisualStory,
  type PhotosynthesisConcept,
  type PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";
import {
  choosePhotosynthesisObject,
  choosePhotosynthesisStage,
  highlightPhotosynthesisFlow,
  inspectPhotosynthesisObject,
} from "@/lib/photosynthesisObjectInspection";
import AeObjectLearningExperience from "@/components/AeObjectLearningExperience";

const built = () => buildPhotosynthesisVisualStory(
  previewGeminiAsDotLessons(acSyntheticPhotosynthesisEnvelope()).steps
);
const ids: readonly PhotosynthesisConcept[] = [
  "sunlight", "leaf", "roots", "carbon-dioxide", "water", "sugar", "oxygen",
];
const source = (path: string): string =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-AE — read-only object-based DOT learning", () => {
  it("preserves the existing AD seven distinct glyphs and dot geometries", () => {
    const story = built();
    expect(story.glyphs.map(g => g.id)).toEqual([
      "sunlight", "leaf", "roots", "carbon-dioxide", "water", "sugar", "oxygen",
    ]);
    expect(story.glyphs.every(g => g.dots.length >= 24)).toBe(true);
  });

  it("supports inspection of all seven authored concepts", () => {
    const story = built();
    for (const id of ids) {
      const inspector = inspectPhotosynthesisObject(story, id);
      expect(inspector?.id).toBe(id);
      expect(inspector?.label).toBe(story.glyphs.find(g => g.id === id)?.label);
      expect(inspector?.role.length).toBeGreaterThan(5);
      expect(inspector?.explanation.length).toBeGreaterThan(45);
      expect(inspector?.question.endsWith("?")).toBe(true);
    }
  });

  it("begins in stage overview without inventing a selected object", () => {
    const story = built(), selection = choosePhotosynthesisStage(story, 0);
    expect(selection).toEqual({ selectedId: null, stage: 0 });
    expect(inspectPhotosynthesisObject(story, selection.selectedId)).toBeNull();
  });

  it("selecting sunlight automatically aligns with Capture", () => {
    const selection = choosePhotosynthesisObject(built(), "sunlight");
    expect(selection).toEqual({ selectedId: "sunlight", stage: 0 });
  });

  it("selecting water, CO2 or roots automatically aligns with Mix", () => {
    for (const id of ["water", "carbon-dioxide", "roots"] as const) {
      expect(choosePhotosynthesisObject(built(), id).stage).toBe(1);
    }
  });

  it("selecting sugar or oxygen automatically aligns with Make", () => {
    for (const id of ["sugar", "oxygen"] as const) {
      expect(choosePhotosynthesisObject(built(), id).stage).toBe(2);
    }
  });

  it("switching guided stage clears an old selected object", () => {
    const story = built(), active = choosePhotosynthesisObject(story, "oxygen");
    expect(active.selectedId).toBe("oxygen");
    expect(choosePhotosynthesisStage(story, 1))
      .toEqual({ selectedId: null, stage: 1 });
  });

  it("leaf remains inspectable and connected across all three stages", () => {
    const leaf = inspectPhotosynthesisObject(built(), "leaf");
    expect(leaf?.stage).toBe(0);
    expect(leaf?.connections).toHaveLength(4);
    expect(leaf?.connections.map(c => c.otherId))
      .toEqual(["sunlight", "carbon-dioxide", "sugar", "oxygen"]);
    // AD's water edge reaches roots, not the leaf directly.
    expect(leaf?.connections.some(c => c.otherId === "water")).toBe(false);
  });

  it("shows water flowing into roots without incorrectly claiming water-to-leaf edge", () => {
    const water = inspectPhotosynthesisObject(built(), "water");
    expect(water?.connections).toEqual([{
      id: "water-to-root", direction: "outgoing", otherId: "roots",
      otherLabel: "Roots", label: "H₂O from soil", stage: 1,
    }]);
    const roots = inspectPhotosynthesisObject(built(), "roots");
    expect(roots?.connections).toHaveLength(1);
    expect(roots?.connections[0].direction).toBe("incoming");
    expect(roots?.connections[0].otherId).toBe("water");
  });

  it("preserves direction and stage of sunlight/CO2/sugar/oxygen relations", () => {
    const story = built();
    const sunlight = inspectPhotosynthesisObject(story, "sunlight");
    const co2 = inspectPhotosynthesisObject(story, "carbon-dioxide");
    const sugar = inspectPhotosynthesisObject(story, "sugar");
    const oxygen = inspectPhotosynthesisObject(story, "oxygen");
    expect(sunlight?.connections[0].direction).toBe("outgoing");
    expect(sunlight?.connections[0].stage).toBe(0);
    expect(co2?.connections[0].otherId).toBe("leaf");
    expect(co2?.connections[0].stage).toBe(1);
    expect(sugar?.connections[0].direction).toBe("incoming");
    expect(oxygen?.connections[0].direction).toBe("incoming");
  });

  it("highlights exactly the source stage's connections when no object is selected", () => {
    const story = built();
    for (const stage of [0, 1, 2] as const) {
      const selection = choosePhotosynthesisStage(story, stage);
      expect(story.flows.filter(f =>
        highlightPhotosynthesisFlow(story, selection, f.id)
      ).map(f => f.stage)).toEqual(story.flows
        .filter(f => f.stage === stage).map(f => f.stage));
    }
  });

  it("highlights only edges touching selected object across stages", () => {
    const story = built();
    const selection = choosePhotosynthesisObject(story, "leaf");
    expect(story.flows.filter(f =>
      highlightPhotosynthesisFlow(story, selection, f.id)
    ).map(f => f.id)).toEqual([
      "light-to-leaf", "co2-to-leaf", "sugar-from-leaf",
      "oxygen-from-leaf",
    ]);
  });

  it("returns false for unknown flow rather than inventing a relationship", () => {
    const story = built();
    const selection = choosePhotosynthesisObject(story, "roots");
    expect(highlightPhotosynthesisFlow(story, selection, "unknown")).toBe(false);
    expect(highlightPhotosynthesisFlow(story, selection, "water-to-root"))
      .toBe(true);
  });

  it("rejects unknown IDs including inherited property names", () => {
    const story = built();
    for (const invalid of ["unknown", "__proto__", "toString"]) {
      expect(() => choosePhotosynthesisObject(
        story, invalid as PhotosynthesisConcept
      )).toThrow();
      expect(() => inspectPhotosynthesisObject(
        story, invalid as PhotosynthesisConcept
      )).toThrow();
    }
  });

  it("rejects out-of-range guided stage values", () => {
    const story = built();
    for (const invalid of [-1, 3, 5, 1.5, NaN]) {
      expect(() => choosePhotosynthesisStage(
        story, invalid as 0 | 1 | 2
      )).toThrow();
    }
  });

  it("rejects story mutation or broken graph reference", () => {
    const original = built();
    const missing = {
      ...original, glyphs: original.glyphs.slice(0, -1),
    } as PhotosynthesisVisualStory;
    expect(() => inspectPhotosynthesisObject(missing, "leaf")).toThrow();
    const broken = {
      ...original,
      flows: [{ ...original.flows[0], to: "missing" as PhotosynthesisConcept }],
    } as PhotosynthesisVisualStory;
    expect(() => inspectPhotosynthesisObject(broken, "leaf")).toThrow();
  });

  it("keeps the accepted AD story immutable across repeated selections", () => {
    const story = built(), before = JSON.stringify(story);
    for (const id of ids) {
      choosePhotosynthesisObject(story, id);
      inspectPhotosynthesisObject(story, id);
    }
    for (const step of [0, 1, 2] as const) choosePhotosynthesisStage(story, step);
    expect(JSON.stringify(story)).toBe(before);
    expect(story.providerRequests).toBe(0);
    expect(story.sceneMutations).toBe(0);
  });

  it("renders one labeled SVG-area object button per accepted DOT glyph", () => {
    const html = renderToStaticMarkup(
      createElement(AeObjectLearningExperience, { story: built() })
    );
    expect((html.match(/data-ae-hit=/g) || [])).toHaveLength(7);
    for (const label of ["Sunlight", "Green leaves", "Roots", "CO₂", "H₂O",
      "Sugar", "O₂"]) expect(html).toContain("Inspect " + label);
    expect(html).toContain("<svg");
  });

  it("renders accessible stage controls, relationship cards and inspector entry", () => {
    const html = renderToStaticMarkup(
      createElement(AeObjectLearningExperience, { story: built() })
    );
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Inspect the photosynthesis scene");
    expect(html).toContain("Connected");
    expect(html).toContain("Next");
    expect(html).toContain("Previous");
  });

  it("stays isolated from live AI, credentials, storage and legacy UI routes", () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const story = built();
      inspectPhotosynthesisObject(story, "leaf");
      const page = source("app/ae-preview/page.tsx");
      const component = source("components/AeObjectLearningExperience.tsx");
      const css = source("app/ae-preview/ae-preview.css");
      expect(page).toContain("acSyntheticPhotosynthesisEnvelope");
      expect(page).not.toContain("LiveOnce");
      expect(page).not.toContain("fetch(");
      expect(component).not.toContain("fetch(");
      expect(component).not.toContain("localStorage");
      expect(component).toContain('aria-label={"Inspect " + glyph.label}');
      expect(component).toContain("onClick={() => select(glyph.id)}");
      expect(css).toContain("prefers-reduced-motion: reduce");
      expect(network).not.toHaveBeenCalled();
      for (const path of [
        "app/ad-preview/page.tsx", "app/api/ai/explore/route.ts",
        "app/api/ai/infographic/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const accepted = source(path);
        expect(accepted).not.toContain("AeObjectLearningExperience");
        expect(accepted).not.toContain("photosynthesisObjectInspection");
      }
    } finally {
      network.mockRestore();
    }
  });
});
