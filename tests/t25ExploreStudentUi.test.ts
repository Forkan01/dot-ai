import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentExplore from "@/components/StudentExplore";

const source = readFileSync(resolve(process.cwd(), "components/StudentExplore.tsx"), "utf8");
const html = () => renderToStaticMarkup(createElement(StudentExplore));

describe("T25-A2-A RED — real-scene educational Explore interaction wiring", () => {
  it("provides a keyboard-addressable list of real DOT scene components", () => {
    const markup = html();
    expect(markup).toContain('aria-label="Explore scene objects"');
  });

  it("provides a grouped, accessible Understand/Properties mode switch", () => {
    const markup = html();
    expect(markup).toContain('aria-label="Explore inspector view"');
    expect(markup).toContain("Understand");
    expect(markup).toContain("Properties");
  });

  it("starts in Understand mode, with an explicit pressed state", () => {
    const markup = html();
    expect(markup).toMatch(/aria-pressed="true"[^>]*>Understand<\/button>/);
    expect(markup).toMatch(/aria-pressed="false"[^>]*>Properties<\/button>/);
  });

  it("uses the pure validated lesson model instead of hardcoded selected labels", () => {
    // E1-B adds authored, topic-aware copy. Its teaching projection delegates
    // to the original validated StudentExploreLessonState model; the empty
    // fallback remains explicitly unselected while the canvas initializes.
    expect(source).toMatch(
      /const lesson\s*=\s*liveSceneReady\s*\?\s*createExploreLessonTeachingState\(/
    );
    expect(source).toContain(
      "activeLesson, currentObjects, currentSelectedId, liveProperties"
    );
    expect(source).toContain("createStudentExploreLessonState([], null, null)");
  });

  it("renders object selection actions from the live scene-owned list", () => {
    expect(source).toContain("lesson.objects.map(");
    expect(source).toContain("aria-pressed={object.selected}");
    expect(source).toContain('type="button"');
  });

  it("sends object selections through the existing revisioned canvas command path", () => {
    expect(source).toContain('type: "select"');
    expect(source).toContain("sceneCommand={sceneCommand}");
    expect(source).toContain("revision:");
  });

  it("listens to the real canvas property callback instead of guessed object data", () => {
    expect(source).toContain("onPropertiesChange={setSelectedProperties}");
    expect(source).toContain("onSceneChange={setObjects}");
    expect(source).toContain("onSelectionChange={setSelectedObjectId}");
  });

  it("does not replace the DOT particle canvas or add a second canvas", () => {
    const markup = html();
    expect(markup.match(/<canvas\b/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Interactive Sun and Earth canvas"');
    expect(markup).not.toContain("<img");
  });

  it("retains A1's direct movement and Infographic teaching entry", () => {
    const markup = html();
    expect(markup).toContain('aria-label="Move Earth"');
    expect(markup).toContain('href="/infographic?topic=sun-earth-motion"');
    expect(markup).toContain("not an orbital physics simulation");
  });

  it("keeps the initially unselected learner state without fake coordinates", () => {
    const markup = html();
    expect(markup).toContain('aria-label="Object inspector"');
    expect(markup).toContain("Explore the scene");
    expect(markup).not.toContain("NaN");
  });

  it("does not perform model or data-storage calls when rendered on the server", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const first = html(), second = html();
      expect(first).toBe(second);
      expect(spy).not.toHaveBeenCalled();
      expect(first).not.toContain("OPENAI_API_KEY");
    } finally {
      spy.mockRestore();
    }
  });
});
