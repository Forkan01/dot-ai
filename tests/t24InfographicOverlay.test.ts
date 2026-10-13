import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicOverlay from "@/components/InfographicOverlay";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import {
  buildInfographicPresentation,
  type InfographicPresentation,
} from "@/lib/infographicPresentation";
import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import { createVisualObject } from "@/lib/visualObjects";

function input(label = "Sun", text = "Power & current"): InfographicPresentation {
  const scene = createMultiObjectScene({
    id: "circuit", name: "Circuit",
    objects: [
      createVisualObject({
        id: "sun", label, shape: "circle",
        position: { x: 0.3, y: 0.5 }, scale: 0.25,
      }),
    ],
  });
  const layer: DotInfographicLayerV1 = {
    nodes: [
      {
        id: "title", kind: "text", text, role: "heading",
        box: { x: 0.1, y: 0.05, width: 0.8, height: 0.12 },
      },
      {
        id: "step", kind: "panel", role: "step",
        box: { x: 0.1, y: 0.3, width: 0.45, height: 0.5 },
      },
      {
        id: "body", kind: "text", role: "body",
        text: "The moving dots illustrate the flow.",
        box: { x: 0.12, y: 0.37, width: 0.4, height: 0.18 },
      },
      {
        id: "caption", kind: "text", role: "caption",
        text: "Example circuit",
        box: { x: 0.1, y: 0.85, width: 0.5, height: 0.08 },
      },
      {
        id: "illustration", kind: "primitive-ref",
        role: "illustration", objectId: "sun",
      },
    ],
    links: [
      { id: "cause", from: "body", to: "illustration", relation: "explains" },
    ],
  };
  return buildInfographicPresentation(layer, scene, 800, 600);
}

function html(presentation = input()): string {
  return renderToStaticMarkup(
    createElement(InfographicOverlay, { presentation })
  );
}

describe("T24-C RED — accessible read-only visual explanation HTML", () => {
  it("renders a labeled infographic region without injecting a second particle canvas", () => {
    const rendered = html();
    expect(rendered).toContain('aria-label="Infographic explanation"');
    expect(rendered).toContain("Power &amp; current");
    expect(rendered).not.toContain("<canvas");
    expect(rendered).not.toContain("<button");
  });

  it("provides real semantic headings, paragraphs and captions", () => {
    const rendered = html();
    expect(rendered).toContain("<h2");
    expect(rendered).toContain("<p");
    expect(rendered).toContain("<small");
    expect(rendered).toContain("The moving dots illustrate the flow.");
    expect(rendered).toContain("Example circuit");
  });

  it("preserves the original semantic node order for reading accessibility", () => {
    const rendered = html();
    const ids = ["title", "step", "body", "caption", "illustration"];
    const offsets = ids.map((id) =>
      rendered.indexOf('data-node-id="' + id + '"')
    );
    expect(offsets.every((offset) => offset >= 0)).toBe(true);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
  });

  it("exposes a panel as a labeled read-only structural grouping", () => {
    const rendered = html();
    expect(rendered).toContain('data-node-id="step"');
    expect(rendered).toContain('aria-label="Step panel"');
    expect(rendered).toContain('data-role="step"');
  });

  it("identifies referenced DOT primitives by their current scene label", () => {
    const rendered = html(input("Bulb"));
    expect(rendered).toContain("Bulb");
    expect(rendered).toContain('data-object-id="sun"');
    expect(rendered).toContain('aria-label="DOT visual: Bulb"');
  });

  it("makes semantic links readable without depending on colored lines", () => {
    const rendered = html();
    expect(rendered).toContain('aria-label="Concept relationships"');
    expect(rendered).toContain("explains");
    expect(rendered).toContain('data-link-id="cause"');
    expect(rendered.indexOf('data-node-id="illustration"'))
      .toBeLessThan(rendered.indexOf('data-link-id="cause"'));
  });

  it("scales overlay geometry from the calculated viewport in pixel units", () => {
    const rendered = html();
    expect(rendered).toContain("80px");
    expect(rendered).toContain("30px");
    expect(rendered).toContain("640px");
    expect(rendered).toContain("72px");
  });

  it("escapes user text and remains network-free during server rendering", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const rendered = html(input("Bulb", '<script>alert("x")</script>'));
      expect(rendered).toContain("&lt;script&gt;");
      expect(rendered).not.toContain("<script>");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it("provides a safe empty explanation state", () => {
    const empty = buildInfographicPresentation(
      { nodes: [], links: [] },
      createMultiObjectScene({ id: "empty", name: "Empty", objects: [] }),
      640, 480
    );
    const rendered = html(empty);
    expect(rendered).toContain('aria-label="Infographic explanation"');
    expect(rendered).toContain("No explanation content yet");
  });
});
