import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import ObjectCreationToolbar from "@/components/ObjectCreationToolbar";
import SceneObjectList from "@/components/SceneObjectList";
import {
  createVisualObject,
  type VisualObject,
} from "@/lib/visualObjects";

const objects: VisualObject[] = [
  createVisualObject({
    id: "sun", label: "Sun", shape: "circle",
    position: { x: 0.28, y: 0.47 }, scale: 0.55,
  }),
  createVisualObject({
    id: "earth", label: "Earth", shape: "circle",
    position: { x: 0.72, y: 0.53 }, scale: 0.30,
  }),
];

function toolbarHtml(): string {
  return renderToStaticMarkup(
    createElement(ObjectCreationToolbar, { onAdd: vi.fn() })
  );
}

function listHtml(
  sceneObjects: readonly VisualObject[] = objects,
  selected: string | null = null
): string {
  return renderToStaticMarkup(
    createElement(SceneObjectList, {
      objects: sceneObjects,
      selectedObjectId: selected,
      onSelect: vi.fn(),
      onDelete: vi.fn(),
      onMove: vi.fn(),
    })
  );
}

describe("T15 object toolbar and scene layer inspector", () => {
  it("offers five accessible primitive-creation actions", () => {
    const html = toolbarHtml();

    expect(html).toContain('aria-label="Object creation"');
    expect(html).toContain('aria-label="Add Dot"');
    expect(html).toContain('aria-label="Add Circle"');
    expect(html).toContain('aria-label="Add Square"');
    expect(html).toContain('aria-label="Add Line"');
    expect(html).toContain('aria-label="Add Triangle"');
    expect(html.match(/<button\b/g)).toHaveLength(5);
  });

  it("uses non-submit buttons so toolbar actions never submit a form", () => {
    const html = toolbarHtml();
    expect(html.match(/type="button"/g)).toHaveLength(5);
  });

  it("labels a genuine single-particle Dot separately from Circle", () => {
    const html = toolbarHtml();
    expect(html).toContain('aria-label="Add Dot"');
    expect(html).toContain('aria-label="Add Circle"');
  });

  it("shows an accessible empty-layer state with no dangerous actions", () => {
    const html = listHtml([]);

    expect(html).toContain('aria-label="Scene objects"');
    expect(html).toContain("No objects yet");
    expect(html).not.toContain("Delete");
    expect(html).not.toContain("Move");
  });

  it("lists real object labels and scene-layer actions, not fixed Sun/Earth controls", () => {
    const html = listHtml();

    expect(html).toContain("Sun");
    expect(html).toContain("Earth");
    expect(html).toContain('aria-label="Select Sun"');
    expect(html).toContain('aria-label="Select Earth"');
    expect(html.match(/aria-label="Delete /g)).toHaveLength(2);
  });

  it("displays topmost scene objects first", () => {
    const html = listHtml();
    expect(html.indexOf('aria-label="Select Earth"'))
      .toBeLessThan(html.indexOf('aria-label="Select Sun"'));
  });

  it("marks exactly the selected object as pressed for accessibility", () => {
    const html = listHtml(objects, "earth");
    const selected = html.match(/aria-pressed="true"/g) ?? [];
    const unselected = html.match(/aria-pressed="false"/g) ?? [];

    expect(selected).toHaveLength(1);
    expect(unselected).toHaveLength(1);
    expect(html).toMatch(/aria-label="Select Earth"[^>]*aria-pressed="true"/);
    expect(html).toMatch(/aria-label="Select Sun"[^>]*aria-pressed="false"/);
  });

  it("provides a clearly labeled Delete action per object", () => {
    const html = listHtml();
    expect(html).toContain('aria-label="Delete Earth"');
    expect(html).toContain('aria-label="Delete Sun"');
  });

  it("provides forward/backward layer controls with boundary buttons disabled", () => {
    const html = listHtml();

    expect(html).toContain('aria-label="Move Earth forward"');
    expect(html).toContain('aria-label="Move Earth backward"');
    expect(html).toContain('aria-label="Move Sun forward"');
    expect(html).toContain('aria-label="Move Sun backward"');
    expect(html).toMatch(/aria-label="Move Earth forward"[^>]*disabled/);
    expect(html).toMatch(/aria-label="Move Sun backward"[^>]*disabled/);
  });

  it("renders reordered scene objects using the updated topmost-first order", () => {
    const html = listHtml([...objects].reverse());
    expect(html.indexOf('aria-label="Select Sun"'))
      .toBeLessThan(html.indexOf('aria-label="Select Earth"'));
  });

  it("supports arbitrary newly created objects without hard-coded object IDs", () => {
    const triangle = createVisualObject({
      id: "triangle-1",
      label: "Triangle 1",
      shape: "triangle",
      position: { x: 0.5, y: 0.5 },
      scale: 0.35,
    });
    const html = listHtml([...objects, triangle], "triangle-1");

    expect(html).toContain("Triangle 1");
    expect(html).toContain('aria-label="Select Triangle 1"');
    expect(html).toContain('aria-label="Delete Triangle 1"');
    expect(html.indexOf("Triangle 1")).toBeLessThan(html.indexOf('aria-label="Select Earth"'));
  });

  it("preserves the original Shape Morph startup and playback controls", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));

    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).toContain("Sun &amp; Earth");
    expect(html).not.toContain('aria-label="Object creation"');
    expect(html).not.toContain('aria-label="Scene objects"');
  });
});
