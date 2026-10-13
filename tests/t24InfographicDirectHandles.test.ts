import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicDirectHandles from "@/components/InfographicDirectHandles";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import DotWorkspace from "@/components/DotWorkspace";
import { createInfographicEditor, applyInfographicEdit } from "@/lib/infographicEditor";
import { createEditableInfographicDemoLayer, createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";

const WIDTH = 800;
const HEIGHT = 600;
const frame = () => createAuthoredInfographicFrame(0, WIDTH, HEIGHT, createEditableInfographicDemoLayer());
function markup(selectedNodeId: string | null = null) {
  const current = frame();
  let editor = createInfographicEditor(createEditableInfographicDemoLayer(), current.scene);
  if (selectedNodeId !== null) {
    editor = applyInfographicEdit(editor, {
      type: "select-node", nodeId: selectedNodeId,
    }, current.scene);
  }
  return renderToStaticMarkup(createElement(InfographicDirectHandles, {
    history: editor,
    presentation: current.presentation,
    onSelect: vi.fn(),
    onPreview: vi.fn(),
    onCommit: vi.fn(),
  }));
}
const demoMarkup = () => renderToStaticMarkup(createElement(InfographicLivePreview));

describe("T24-H RED — opt-in direct infographic manipulation surface", () => {
  it("keeps Shape Morph as the initial workspace, with no direct editing overlay", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain("Sun &amp; Earth");
    expect(html).toContain("Infographic Demo");
    expect(html).not.toContain('aria-label="Infographic direct manipulation"');
  });

  it("keeps the Infographic Demo read-only before opening the authoring panel", () => {
    const html = demoMarkup();
    expect(html).toContain('aria-label="Open infographic editor"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('aria-label="Infographic direct manipulation"');
  });

  it("renders an accessible and independently pointer-enabled direct-edit overlay", () => {
    const html = markup();
    expect(html).toContain('aria-label="Infographic direct manipulation"');
    expect(html).toContain("pointer-events-none");
    expect(html).toContain("pointer-events-auto");
    expect(html).toContain("touch-none");
  });

  it("exposes separate explicit Move and Resize controls for each text node", () => {
    const html = markup();
    for (const id of ["lesson-heading", "motion-note", "scope-note"]) {
      expect(html).toContain('aria-label="Move infographic node ' + id + '"');
      expect(html).toContain('aria-label="Resize infographic node ' + id + '"');
    }
  });

  it("offers move and resize handles for semantic panels", () => {
    const html = markup("lesson-panel");
    expect(html).toContain('aria-label="Move infographic node lesson-panel"');
    expect(html).toContain('aria-label="Resize infographic node lesson-panel"');
    expect(html).toContain('aria-pressed="true"');
  });

  it("does not expose DOT primitive references as draggable semantic boxes", () => {
    const html = markup();
    expect(html).not.toContain('aria-label="Move infographic node earth-ref"');
    expect(html).not.toContain('aria-label="Resize infographic node earth-ref"');
    expect(html).not.toContain('aria-label="Drag DOT Earth"');
  });

  it("positions box handles using projected pixel coordinates", () => {
    const html = markup();
    expect(html).toContain('data-node-id="lesson-heading"');
    expect(html).toContain("left:56");
    expect(html).toContain("top:96");
  });

  it("remains a semantic HTML layer and does not create additional particle canvases", () => {
    const html = markup();
    expect(html).not.toContain("<canvas");
    expect(demoMarkup().match(/<canvas\b/g)).toHaveLength(2);
  });

  it("does not remove playback, save or import controls from the original demo", () => {
    const html = demoMarkup();
    expect(html).toContain('aria-label="Play infographic animation"');
    expect(html).toContain('aria-label="Seek infographic timeline"');
    expect(html).toContain('aria-label="Export infographic JSON"');
    expect(html).toContain('aria-label="Import infographic JSON"');
  });

  it("is deterministic and does not invoke the AI gateway or network", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(markup()).toBe(markup());
      expect(markup("lesson-heading")).toBe(markup("lesson-heading"));
      expect(markup()).not.toContain("/api/ai/plan");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
