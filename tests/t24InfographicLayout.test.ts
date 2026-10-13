import { describe, expect, it, vi } from "vitest";
import {
  applyInfographicLayout,
  layoutInfographicLayer,
} from "@/lib/infographicLayout";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import {
  createInfographicEditor,
  applyInfographicEdit,
  undoInfographicEdit,
  redoInfographicEdit,
} from "@/lib/infographicEditor";
import { exportInfographicDemoJson, importInfographicDemoJson } from "@/lib/infographicPortableDemo";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

const W = 800;
const H = 600;
const source = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, W, H, source()).scene;
const arrange = (preset: "explainer" | "vertical-steps" = "explainer",
  width = W, height = H, layer = source()) =>
  layoutInfographicLayer(layer, scene(), preset, width, height);
const editor = () => createInfographicEditor(source(), scene());

function boxNodes(layer: DotInfographicLayerV1) {
  return layer.nodes.filter((node) => node.kind !== "primitive-ref");
}

describe("T24-I RED — semantic responsive infographic layouts", () => {
  it("makes a deterministic, deep-detached layout without mutating the input", () => {
    const input = source();
    const unchanged = JSON.stringify(input);
    const a = arrange("explainer", W, H, input);
    const b = arrange("explainer", W, H, input);
    expect(a).toEqual(b);
    expect(a).not.toBe(input);
    expect(a.nodes).not.toBe(input.nodes);
    expect(a.nodes[0]).not.toBe(input.nodes[0]);
    expect(JSON.stringify(input)).toBe(unchanged);
  });

  it("preserves every node ID, role, text, link, and primitive reference", () => {
    const input = source();
    const out = arrange("vertical-steps");
    expect(out.nodes.map((n) => n.id)).toEqual(input.nodes.map((n) => n.id));
    expect(out.nodes.map((n) => n.kind)).toEqual(input.nodes.map((n) => n.kind));
    expect(out.nodes.filter((n) => n.kind === "text")
      .map((n) => n.text)).toEqual(input.nodes.filter((n) => n.kind === "text")
        .map((n) => n.text));
    expect(out.links).toEqual(input.links);
    expect(out.nodes.find((n) => n.id === "earth-ref"))
      .toEqual(input.nodes.find((n) => n.id === "earth-ref"));
  });

  it("keeps all semantic boxes within the normalized canvas for common sizes", () => {
    for (const preset of ["explainer", "vertical-steps"] as const) {
      for (const [w, h] of [[320, 240], [390, 844], [800, 600], [1440, 900]]) {
        const out = arrange(preset, w, h);
        for (const node of boxNodes(out)) {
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

  it("positions the explainer heading above main body and caption", () => {
    const out = arrange();
    const heading = out.nodes.find((n) => n.id === "lesson-heading")!;
    const body = out.nodes.find((n) => n.id === "motion-note")!;
    const caption = out.nodes.find((n) => n.id === "scope-note")!;
    if (heading.kind !== "text" || body.kind !== "text" || caption.kind !== "text")
      throw new Error("Missing semantic lesson roles");
    expect(heading.box.y).toBeLessThan(body.box.y);
    expect(body.box.y).toBeLessThan(caption.box.y);
    expect(heading.box.x + heading.box.width).toBeLessThan(0.72);
  });

  it("produces a visibly different stacked arrangement for the same content", () => {
    const a = arrange("explainer");
    const b = arrange("vertical-steps");
    expect(a.nodes.map((n) => n.id)).toEqual(b.nodes.map((n) => n.id));
    expect(boxNodes(a).map((n) => n.box))
      .not.toEqual(boxNodes(b).map((n) => n.box));
  });

  it("orders explanatory text vertically for a compact portrait viewport", () => {
    const out = arrange("vertical-steps", 390, 844);
    const text = out.nodes.filter((n) => n.kind === "text");
    for (let i = 1; i < text.length; i++) {
      expect(text[i].box.y).toBeGreaterThan(text[i - 1].box.y);
    }
    expect(text.every((n) => n.box.width >= 0.45)).toBe(true);
  });

  it("keeps text boxes from overlapping other text boxes in the default lesson", () => {
    for (const preset of ["explainer", "vertical-steps"] as const) {
      const texts = arrange(preset).nodes.filter((n) => n.kind === "text");
      for (let i = 1; i < texts.length; i++) {
        expect(texts[i - 1].box.y + texts[i - 1].box.height)
          .toBeLessThanOrEqual(texts[i].box.y + 1e-9);
      }
    }
  });

  it("rejects unsupported presets and invalid viewport dimensions", () => {
    expect(() => layoutInfographicLayer(
      source(), scene(), "unknown" as "explainer", W, H
    )).toThrow(/preset|unsupported|layout/i);
    for (const width of [0, -10, Infinity, NaN]) {
      expect(() => arrange("explainer", width, H))
        .toThrow(/viewport|dimension|positive|finite/i);
    }
  });

  it("rejects unknown DOT primitive object references before reflow", () => {
    const layer = source();
    const invalid = {
      ...layer,
      nodes: [...layer.nodes, {
        id: "bad-ref", kind: "primitive-ref", role: "illustration",
        objectId: "missing-dot-object",
      }],
    } as DotInfographicLayerV1;
    expect(() => arrange("explainer", W, H, invalid))
      .toThrow(/object|reference|unknown|invalid/i);
  });

  it("applies a complete layout in one undoable history operation", () => {
    const state = editor();
    const changed = applyInfographicLayout(state, "vertical-steps", scene(), W, H);
    expect(changed.past).toHaveLength(1);
    expect(changed.future).toEqual([]);
    expect(changed.layer).toEqual(arrange("vertical-steps"));
    expect(state.layer).toEqual(source());
  });

  it("undoes and redoes all affected text and panel boxes as one unit", () => {
    const state = editor();
    const changed = applyInfographicLayout(state, "explainer", scene(), W, H);
    const back = undoInfographicEdit(changed, scene());
    const forward = redoInfographicEdit(back, scene());
    expect(back.layer).toEqual(state.layer);
    expect(forward.layer).toEqual(changed.layer);
    expect(back.future).toHaveLength(1);
  });

  it("does not record a redundant application of the same layout preset", () => {
    const once = applyInfographicLayout(editor(), "explainer", scene(), W, H);
    const twice = applyInfographicLayout(once, "explainer", scene(), W, H);
    expect(twice.layer).toEqual(once.layer);
    expect(twice.past).toHaveLength(once.past.length);
  });

  it("preserves selected nodes while clearing redo after a new layout change", () => {
    const selected = applyInfographicEdit(editor(), {
      type: "select-node", nodeId: "lesson-heading",
    }, scene());
    const first = applyInfographicLayout(selected, "explainer", scene(), W, H);
    const reverted = undoInfographicEdit(first, scene());
    const replaced = applyInfographicLayout(reverted, "vertical-steps", scene(), W, H);
    expect(replaced.selectedNodeId).toBe("lesson-heading");
    expect(replaced.future).toEqual([]);
  });

  it("round-trips arranged normalized boxes using the existing T24-G JSON", () => {
    const arranged = arrange("vertical-steps");
    const saved = exportInfographicDemoJson(arranged, W, H);
    const imported = importInfographicDemoJson(saved, W, H);
    expect(imported).toEqual(arranged);
    const before = createAuthoredInfographicFrame(1000, W, H, arranged);
    const after = createAuthoredInfographicFrame(1000, W, H, imported);
    expect(after.presentation).toEqual(before.presentation);
    expect(after.groups).toEqual(before.groups);
  });

  it("never changes DOT particles or calls the AI provider", () => {
    const orig = createAuthoredInfographicFrame(2000, W, H, source());
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const changed = arrange();
      const projection = createAuthoredInfographicFrame(2000, W, H, changed);
      expect(projection.scene).toEqual(orig.scene);
      expect(projection.groups).toEqual(orig.groups);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
