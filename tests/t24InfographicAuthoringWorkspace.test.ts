import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DotWorkspace from "@/components/DotWorkspace";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import InfographicAuthoringWorkspace from "@/components/InfographicAuthoringWorkspace";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

function history(): InfographicEditorHistory {
  return {
    layer: {
      nodes: [
        {
          id: "lesson-heading", kind: "text", role: "heading",
          text: "My authored explanation",
          box: { x: 0.12, y: 0.15, width: 0.55, height: 0.15 },
        },
        {
          id: "panel-a", kind: "panel", role: "callout",
          box: { x: 0.1, y: 0.45, width: 0.4, height: 0.3 },
        },
        {
          id: "earth-ref", kind: "primitive-ref", role: "illustration",
          objectId: "earth",
        },
      ],
      links: [
        { id: "relation-a", from: "lesson-heading",
          to: "earth-ref", relation: "explains" },
      ],
    },
    selectedNodeId: "lesson-heading",
    past: [],
    future: [],
  };
}

function panelMarkup(state = history()): string {
  return renderToStaticMarkup(createElement(InfographicAuthoringWorkspace, {
    history: state,
    scene: createInfographicLiveFrame(0, 800, 600).scene,
    onAction: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
  }));
}

function previewMarkup(): string {
  return renderToStaticMarkup(createElement(InfographicLivePreview));
}

describe("T24-F RED — opt-in live authoring surface", () => {
  it("keeps the live preview read-only initially, with an explicit Edit infographic action", () => {
    const rendered = previewMarkup();
    expect(rendered).toContain('aria-label="Open infographic editor"');
    expect(rendered).toContain('aria-expanded="false"');
    expect(rendered).not.toContain('aria-label="Infographic editor"');
    expect(rendered).toContain('aria-label="Play infographic animation"');
  });

  it("keeps the original Shape Morph mode selected in the main workspace", () => {
    const rendered = renderToStaticMarkup(createElement(DotWorkspace));
    expect(rendered).toContain("Shape Morph Demo");
    expect(rendered).toContain("Sun &amp; Earth");
    expect(rendered).toContain("Infographic Demo");
    expect(rendered).not.toContain('aria-label="Infographic editor"');
  });

  it("renders the authoring tools as a separate labeled accessible region", () => {
    const rendered = panelMarkup();
    expect(rendered).toContain('aria-label="Infographic authoring tools"');
    expect(rendered).toContain('aria-label="Infographic editor"');
    expect(rendered).toContain("Infographic editor");
  });

  it("reuses the verified node editing and undo-redo controls", () => {
    const rendered = panelMarkup();
    expect(rendered).toContain('aria-label="Add infographic text"');
    expect(rendered).toContain('aria-label="Add infographic panel"');
    expect(rendered).toContain('aria-label="Undo infographic edit"');
    expect(rendered).toContain('aria-label="Redo infographic edit"');
    expect(rendered).toContain('aria-label="Select infographic node lesson-heading"');
    expect(rendered).toContain('aria-label="Edit selected infographic text"');
  });

  it("exposes relationship authoring and current DOT object choices", () => {
    const rendered = panelMarkup();
    expect(rendered).toContain('aria-label="Infographic link source"');
    expect(rendered).toContain('aria-label="Infographic link target"');
    expect(rendered).toContain('aria-label="Add infographic relationship"');
    expect(rendered).toContain('aria-label="Infographic DOT object"');
    expect(rendered).toContain('value="earth"');
  });

  it("allows editing a selected node box and deleting a semantic node", () => {
    const rendered = panelMarkup();
    expect(rendered).toContain('aria-label="Infographic box X"');
    expect(rendered).toContain('aria-label="Infographic box Y"');
    expect(rendered).toContain('aria-label="Infographic box Width"');
    expect(rendered).toContain('aria-label="Infographic box Height"');
    expect(rendered).toContain('aria-label="Delete selected infographic node"');
  });

  it("makes the editor scrollable and independently interactive on compact screens", () => {
    const rendered = panelMarkup();
    expect(rendered).toContain("overflow-y-auto");
    expect(rendered).toContain("pointer-events-auto");
    expect(rendered).toContain("max-h-");
    expect(rendered).not.toContain("<canvas");
  });

  it("does not interfere with the two existing DOT and connector canvas layers", () => {
    const rendered = previewMarkup();
    expect(rendered.match(/<canvas\b/g)).toHaveLength(2);
    expect(rendered).toContain('aria-label="DOT infographic particle canvas"');
    expect(rendered).toContain('aria-label="DOT infographic relationship canvas"');
    expect(rendered).toContain("pointer-events-none");
  });

  it("displays user-authored text as escaped content, never as executable markup", () => {
    const state = history();
    const dangerous: InfographicEditorHistory = {
      ...state,
      layer: {
        ...state.layer,
        nodes: state.layer.nodes.map((node) =>
          node.id === "lesson-heading" && node.kind === "text"
            ? { ...node, text: '<script>alert("x")</script>' }
            : node
        ),
      },
    };
    const rendered = panelMarkup(dangerous);
    expect(rendered).toContain("&lt;script&gt;");
    expect(rendered).not.toContain("<script>");
  });

  it("renders deterministically without calling the AI gateway or network", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(panelMarkup()).toBe(panelMarkup());
      expect(previewMarkup()).toBe(previewMarkup());
      expect(panelMarkup()).not.toContain("OPENAI_API_KEY");
      expect(panelMarkup()).not.toContain("/api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
