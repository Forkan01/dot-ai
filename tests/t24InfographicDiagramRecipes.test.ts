import { describe, expect, it, vi } from "vitest";
import {
  compileInfographicDiagram,
  insertInfographicDiagram,
  type InfographicDiagramSpec,
} from "@/lib/infographicDiagramRecipes";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import {
  applyInfographicEdit,
  createInfographicEditor,
  redoInfographicEdit,
  undoInfographicEdit,
} from "@/lib/infographicEditor";
import { exportInfographicDemoJson, importInfographicDemoJson } from "@/lib/infographicPortableDemo";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import type { DotInfographicLayerV1, InfographicTextNodeV1 } from "@/lib/infographicScene";

const W = 800;
const H = 600;
const source = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, W, H, source()).scene;
const flow: InfographicDiagramSpec = {
  kind: "process-flow",
  title: "How a signal travels",
  steps: ["Sense", "Process", "Respond"],
};
const comparison: InfographicDiagramSpec = {
  kind: "comparison",
  title: "Signal processing",
  left: "Analog input",
  right: "Digital input",
};
function compile(spec: InfographicDiagramSpec = flow, width = W, height = H,
  layer = source()) {
  return compileInfographicDiagram(layer, spec, scene(), width, height);
}
function generated(out: DotInfographicLayerV1, previous = source()) {
  return {
    nodes: out.nodes.slice(previous.nodes.length),
    links: out.links.slice(previous.links.length),
  };
}
const editor = () => createInfographicEditor(source(), scene());

describe("T24-J RED — reusable, editable semantic diagram recipes", () => {
  it("compiles a process flow with a heading and individual editable step text nodes", () => {
    const result = generated(compile());
    expect(result.nodes.some((node) =>
      node.kind === "text" && node.role === "heading" &&
      node.text === "How a signal travels"
    )).toBe(true);
    for (const step of ["Sense", "Process", "Respond"]) {
      expect(result.nodes.some((node) =>
        node.kind === "text" && node.role === "body" && node.text === step
      )).toBe(true);
    }
    expect(result.nodes.filter((node) =>
      node.kind === "panel" && node.role === "step"
    )).toHaveLength(3);
  });

  it("connects flow steps in source order using directed flows-to semantic links", () => {
    const result = generated(compile());
    const stepIds = result.nodes.filter((node) =>
      node.kind === "text" && node.role === "body"
    ).map((node) => node.id);
    expect(result.links).toHaveLength(2);
    expect(result.links).toMatchObject([
      { from: stepIds[0], to: stepIds[1], relation: "flows-to" },
      { from: stepIds[1], to: stepIds[2], relation: "flows-to" },
    ]);
  });

  it("compiles a comparison into two editable concepts linked as compares-with", () => {
    const result = generated(compile(comparison));
    const texts = result.nodes.filter((node) => node.kind === "text");
    expect(texts.map((node) => node.text)).toEqual([
      "Signal processing", "Analog input", "Digital input",
    ]);
    expect(result.nodes.filter((node) =>
      node.kind === "panel" && node.role === "group"
    )).toHaveLength(2);
    expect(result.links).toHaveLength(1);
    expect(result.links[0]).toMatchObject({
      from: texts[1].id, to: texts[2].id, relation: "compares-with",
    });
  });

  it("arranges comparisons side-by-side on desktop and stacked on portrait screens", () => {
    const desktop = generated(compile(comparison, 960, 540)).nodes
      .filter((node): node is InfographicTextNodeV1 =>
        node.kind === "text" && node.role === "body");
    const portrait = generated(compile(comparison, 390, 844)).nodes
      .filter((node): node is InfographicTextNodeV1 =>
        node.kind === "text" && node.role === "body");
    expect(desktop).toHaveLength(2);
    expect(portrait).toHaveLength(2);
    expect(desktop[0].box.x).toBeLessThan(desktop[1].box.x);
    expect(portrait[0].box.y).toBeLessThan(portrait[1].box.y);
  });

  it("keeps all generated boxes inside the normalized viewport on common screens", () => {
    for (const spec of [flow, comparison]) {
      for (const [width, height] of [[320, 240], [390, 844], [800, 600], [1440, 900]]) {
        const out = generated(compile(spec, width, height));
        for (const node of out.nodes) {
          if (node.kind === "primitive-ref") continue;
          expect(node.box.x).toBeGreaterThanOrEqual(0);
          expect(node.box.y).toBeGreaterThanOrEqual(0);
          expect(node.box.width).toBeGreaterThan(0);
          expect(node.box.height).toBeGreaterThan(0);
          expect(node.box.x + node.box.width).toBeLessThanOrEqual(1);
          expect(node.box.y + node.box.height).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("does not overlap the generated flow step text boxes", () => {
    const steps = generated(compile()).nodes.filter(
      (node): node is InfographicTextNodeV1 =>
        node.kind === "text" && node.role === "body"
    );
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i - 1].box.y + steps[i - 1].box.height)
        .toBeLessThanOrEqual(steps[i].box.y + 1e-9);
    }
  });

  it("preserves the original semantic layer, animated DOT references and links", () => {
    const original = source();
    const snapshot = JSON.stringify(original);
    const compiled = compile(flow, W, H, original);
    expect(compiled.nodes.slice(0, original.nodes.length)).toEqual(original.nodes);
    expect(compiled.links.slice(0, original.links.length)).toEqual(original.links);
    expect(compiled.nodes.find((n) => n.id === "earth-ref"))
      .toEqual(original.nodes.find((n) => n.id === "earth-ref"));
    expect(JSON.stringify(original)).toBe(snapshot);
  });

  it("returns independent validated structures with deterministic IDs", () => {
    const first = compile();
    const second = compile();
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.nodes).not.toBe(second.nodes);
    const nodeIds = first.nodes.map((node) => node.id);
    const linkIds = first.links.map((link) => link.id);
    expect(new Set(nodeIds).size).toBe(nodeIds.length);
    expect(new Set(linkIds).size).toBe(linkIds.length);
  });

  it("allocates collision-free IDs on repeated diagram insertion", () => {
    const first = compile();
    const second = compile(flow, W, H, first);
    const nodeIds = second.nodes.map((node) => node.id);
    const linkIds = second.links.map((link) => link.id);
    expect(second.nodes.length).toBeGreaterThan(first.nodes.length);
    expect(new Set(nodeIds).size).toBe(nodeIds.length);
    expect(new Set(linkIds).size).toBe(linkIds.length);
  });

  it("applies an inserted diagram as a single undoable editor action", () => {
    const original = editor();
    const changed = insertInfographicDiagram(original, flow, scene(), W, H);
    expect(changed.past).toHaveLength(1);
    expect(changed.future).toEqual([]);
    expect(changed.layer).toEqual(compile());
    expect(original.layer).toEqual(source());
  });

  it("undoes and redoes the entire diagram without partial leftover links", () => {
    const start = editor();
    const inserted = insertInfographicDiagram(start, comparison, scene(), W, H);
    const undone = undoInfographicEdit(inserted, scene());
    const redone = redoInfographicEdit(undone, scene());
    expect(undone.layer).toEqual(start.layer);
    expect(redone.layer).toEqual(inserted.layer);
  });

  it("remains editable with T24-E text updates, selection and panel dragging", () => {
    const inserted = insertInfographicDiagram(editor(), flow, scene(), W, H);
    const newText = generated(inserted.layer).nodes.find((node) =>
      node.kind === "text" && node.role === "body"
    );
    if (!newText || newText.kind !== "text") {
      throw new Error("Missing generated step");
    }
    const selected = applyInfographicEdit(inserted, {
      type: "select-node", nodeId: newText.id,
    }, scene());
    const edited = applyInfographicEdit(selected, {
      type: "edit-text", nodeId: newText.id, text: "Calibrate",
    }, scene());
    expect(edited.selectedNodeId).toBe(newText.id);
    expect(edited.layer.nodes.find((n) => n.id === newText.id))
      .toMatchObject({ text: "Calibrate" });
  });

  it("round-trips both diagram structures and links through existing v1 JSON", () => {
    const compiled = compile(comparison);
    const saved = exportInfographicDemoJson(compiled, W, H);
    const restored = importInfographicDemoJson(saved, W, H);
    expect(restored).toEqual(compiled);
    const frame = createAuthoredInfographicFrame(2000, W, H, restored);
    expect(frame.groups.flatMap((g) => g.dots)).toHaveLength(100);
    expect(frame.presentation.links.some((l) =>
      l.relation === "compares-with"
    )).toBe(true);
  });

  it("projects generated relationships and text using existing presentation engine", () => {
    const output = compile();
    const presentation = buildInfographicPresentation(output, scene(), W, H);
    const appended = presentation.links.slice(source().links.length);
    expect(appended).toHaveLength(2);
    for (const link of appended) {
      expect(Number.isFinite(link.start.x)).toBe(true);
      expect(Number.isFinite(link.end.y)).toBe(true);
    }
  });

  it("rejects invalid recipes and viewports without mutating the previous layer", () => {
    const original = source();
    const before = JSON.stringify(original);
    const invalid: InfographicDiagramSpec[] = [
      { kind: "process-flow", title: "", steps: ["A", "B"] },
      { kind: "process-flow", title: "Bad", steps: ["One"] },
      { kind: "process-flow", title: "Bad", steps: ["A", ""] },
      { kind: "process-flow", title: "Bad", steps: Array(8).fill("Step") },
      { kind: "comparison", title: "Bad", left: "   ", right: "B" },
      { kind: "comparison", title: "X".repeat(2100), left: "A", right: "B" },
      { kind: "arbitrary" } as unknown as InfographicDiagramSpec,
    ];
    for (const spec of invalid) {
      expect(() => compile(spec, W, H, original)).toThrow();
    }
    expect(() => compile(flow, 0, H, original))
      .toThrow(/viewport|dimension|positive|finite/i);
    expect(JSON.stringify(original)).toBe(before);
  });

  it("rejects exceeding the bounded v1 node capacity atomically", () => {
    const original = source();
    const nearFull: DotInfographicLayerV1 = {
      nodes: [...original.nodes, ...Array.from({ length: 122 }, (_, i) => ({
        id: "filler-" + i,
        kind: "panel" as const,
        role: "group" as const,
        box: { x: 0.01, y: 0.01, width: 0.02, height: 0.02 },
      }))],
      links: original.links,
    };
    expect(nearFull.nodes).toHaveLength(127);
    const unchanged = JSON.stringify(nearFull);
    expect(() => compile(flow, W, H, nearFull)).toThrow(/limit|nodes|invalid|capacity/i);
    expect(JSON.stringify(nearFull)).toBe(unchanged);
  });

  it("retains DOT animation and never calls a model or external network", () => {
    const before = createAuthoredInfographicFrame(2000, W, H, source());
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const arranged = compile();
      const after = createAuthoredInfographicFrame(2000, W, H, arranged);
      expect(after.scene).toEqual(before.scene);
      expect(after.groups).toEqual(before.groups);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
