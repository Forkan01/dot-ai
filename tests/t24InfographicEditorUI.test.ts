import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicEditorPanel from "@/components/InfographicEditorPanel";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const layer: InfographicEditorHistory["layer"] = {
  nodes: [
    {
      id: "title", kind: "text", role: "heading",
      text: "Visual thinking", box: { x: 0.1, y: 0.12, width: 0.8, height: 0.15 },
    },
    {
      id: "step", kind: "panel", role: "step",
      box: { x: 0.15, y: 0.4, width: 0.4, height: 0.35 },
    },
    {
      id: "sun-ref", kind: "primitive-ref", role: "illustration",
      objectId: "sun",
    },
  ],
  links: [{ id: "link", from: "title", to: "sun-ref", relation: "explains" }],
};
function history(selected: string | null = "title"): InfographicEditorHistory {
  return {
    layer, selectedNodeId: selected, past: [], future: [],
  };
}
function markup(state = history()): string {
  return renderToStaticMarkup(createElement(InfographicEditorPanel, {
    history: state,
    scene: createSolarSystemPreview(800, 600).scene,
    onAction: vi.fn(), onUndo: vi.fn(), onRedo: vi.fn(),
  }));
}
describe("T24-E RED — accessible infographic authoring panel", () => {
  it("exposes a distinctly labeled semantic editor, not a particle tool", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic editor"');
    expect(html).toContain("Infographic editor");
    expect(html).not.toContain("Particle ID");
    expect(html).not.toContain("<canvas");
  });

  it("has explicit Add text and Add panel buttons for authoring", () => {
    const html = markup();
    expect(html).toContain('aria-label="Add infographic text"');
    expect(html).toContain('aria-label="Add infographic panel"');
    expect(html).toContain("Add text");
    expect(html).toContain("Add panel");
  });

  it("presents a deterministic, accessible node selection list", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic elements"');
    expect(html).toContain('aria-label="Select infographic node title"');
    expect(html).toContain('aria-label="Select infographic node step"');
    expect(html).toContain('aria-label="Select infographic node sun-ref"');
    expect(html).toContain('aria-pressed="true"');
  });

  it("provides a labeled plain-text editor for the selected text node", () => {
    const html = markup();
    expect(html).toContain('aria-label="Edit selected infographic text"');
    expect(html).toContain("Visual thinking");
    expect(html).toContain("<textarea");
    expect(html).not.toContain('contentEditable="true"');
  });

  it("exposes normalized x/y/width/height controls when a box node is selected", () => {
    const html = markup(history("step"));
    for (const field of ["X", "Y", "Width", "Height"]) {
      expect(html).toContain('aria-label="Infographic box ' + field + '"');
    }
    expect(html).toContain('type="number"');
  });

  it("provides explicit source, target, relation and Add link controls", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic link source"');
    expect(html).toContain('aria-label="Infographic link target"');
    expect(html).toContain('aria-label="Infographic relation type"');
    expect(html).toContain('aria-label="Add infographic relationship"');
    expect(html).toContain("explains");
  });

  it("disables Undo/Redo when there is no history, and enables only applicable actions", () => {
    // Inspect the HTML boolean attribute, not a Tailwind class such as
    // "disabled:opacity-40", which exists even on enabled buttons.
    function hasDisabledAttribute(html: string, label: string): boolean {
      const tag = html.match(/<button\\b[^>]*>/g)
        ?.find((value) => value.includes('aria-label="' + label + '"'));
      if (!tag) throw new Error("Missing button: " + label);
      return /(?:^|\\s)disabled(?:=(?:""|"disabled"))?(?=\\s|>)/.test(tag);
    }

    const initial = markup();
    expect(hasDisabledAttribute(initial, "Undo infographic edit")).toBe(true);
    expect(hasDisabledAttribute(initial, "Redo infographic edit")).toBe(true);

    const changed = markup({
      ...history(), past: [layer], future: [layer],
    });
    expect(hasDisabledAttribute(changed, "Undo infographic edit")).toBe(false);
    expect(hasDisabledAttribute(changed, "Redo infographic edit")).toBe(false);
  });

  it("shows an empty-state explanation when there are no semantic nodes", () => {
    const html = markup({
      layer: { nodes: [], links: [] },
      selectedNodeId: null, past: [], future: [],
    });
    expect(html).toContain("No infographic elements yet");
    expect(html).toContain('aria-label="Add infographic text"');
  });

  it("escapes user-supplied content and does not make external requests", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const dangerous: InfographicEditorHistory = {
        ...history("title"),
        layer: {
          ...layer, nodes: [{
            ...layer.nodes[0],
            kind: "text", role: "heading",
            text: '<img src=x onerror=alert("x")>',
          }],
        },
      } as InfographicEditorHistory;
      const html = markup(dangerous);
      expect(html).toContain("&lt;img");
      expect(html).not.toContain("<img src=x");
      expect(html).not.toContain("api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
