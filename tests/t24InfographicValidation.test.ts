import { describe, expect, it } from "vitest";
import { createEmptyEditableScene } from "@/lib/sceneEditor";
import { serializeEditableScene } from "@/lib/sceneSerialization";
import {
  deserializeDotInfographicDocument,
  serializeDotInfographicDocument,
  type DotInfographicDocumentV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";

const W = 800;
const H = 600;
const base = () => serializeEditableScene(createEmptyEditableScene(), W, H);
const valid: DotInfographicLayerV1 = {
  nodes: [
    {
      id: "heading", kind: "text", text: "Why circuits matter", role: "heading",
      box: { x: 0, y: 0, width: 0.5, height: 0.2 },
    },
    {
      id: "panel", kind: "panel", role: "callout",
      box: { x: 0.5, y: 0.2, width: 0.5, height: 0.8 },
    },
  ],
  links: [{ id: "explains", from: "heading", to: "panel", relation: "explains" }],
};
function modified(
  change: (nodes: Array<Record<string, unknown>>,
    links: Array<Record<string, unknown>>) => void
): DotInfographicLayerV1 {
  const copied = JSON.parse(JSON.stringify(valid)) as {
    nodes: Array<Record<string, unknown>>;
    links: Array<Record<string, unknown>>;
  };
  change(copied.nodes, copied.links);
  return copied as unknown as DotInfographicLayerV1;
}
function wrap(): DotInfographicDocumentV1 {
  return JSON.parse(
    serializeDotInfographicDocument(base(), valid, W, H)
  ) as DotInfographicDocumentV1;
}

describe("T24-A RED — bounded semantic schema, links and atomic validation", () => {
  it("rejects an unwrapped legacy document in the new infographic loader", () => {
    expect(() => deserializeDotInfographicDocument(base(), W, H))
      .toThrow(/infographic|format|version/i);
  });

  it("rejects unknown top-level fields instead of modifying legacy parsers", () => {
    const doc = wrap() as unknown as Record<string, unknown>;
    doc.autoApply = true;
    expect(() => deserializeDotInfographicDocument(JSON.stringify(doc), W, H))
      .toThrow(/unexpected|unsupported|field/i);
  });

  it("rejects unsupported future versions and undocumented overlay fields", () => {
    const doc = wrap() as unknown as Record<string, unknown>;
    doc.version = 3;
    expect(() => deserializeDotInfographicDocument(JSON.stringify(doc), W, H))
      .toThrow(/version|unsupported/i);
    const nodes = modified((items) => {
      items[0].html = "<script>alert(1)</script>";
    });
    expect(() => serializeDotInfographicDocument(base(), nodes, W, H))
      .toThrow(/field|unexpected|unsupported/i);
  });

  it("rejects duplicate, empty and unsafe node IDs across node types", () => {
    const duplicates = modified((nodes) => { nodes[1].id = "heading"; });
    const blank = modified((nodes) => { nodes[0].id = ""; });
    const unsafe = modified((nodes) => { nodes[0].id = "../outside"; });
    for (const layer of [duplicates, blank, unsafe]) {
      expect(() => serializeDotInfographicDocument(base(), layer, W, H))
        .toThrow(/node|id|duplicate|invalid/i);
    }
  });

  it("rejects duplicate link IDs, dangling endpoints and self-links", () => {
    const duplicate = modified((_, links) => {
      links.push({ ...links[0] });
    });
    const missing = modified((_, links) => { links[0].to = "missing"; });
    const self = modified((_, links) => { links[0].to = "heading"; });
    for (const layer of [duplicate, missing, self]) {
      expect(() => serializeDotInfographicDocument(base(), layer, W, H))
        .toThrow(/link|duplicate|endpoint|self|reference/i);
    }
  });

  it("rejects unknown node kinds, roles and relationship relations", () => {
    const badKind = modified((nodes) => { nodes[0].kind = "script"; });
    const badRole = modified((nodes) => { nodes[0].role = "javascript"; });
    const badRelation = modified((_, links) => { links[0].relation = "eval"; });
    for (const layer of [badKind, badRole, badRelation]) {
      expect(() => serializeDotInfographicDocument(base(), layer, W, H))
        .toThrow(/kind|role|relation|unsupported|invalid/i);
    }
  });

  it("rejects invalid boxes, negative positions and overflow past canvas", () => {
    const bad = [
      modified((nodes) => {
        (nodes[0].box as Record<string, unknown>).width = 0;
      }),
      modified((nodes) => {
        (nodes[0].box as Record<string, unknown>).x = -0.1;
      }),
      modified((nodes) => {
        (nodes[0].box as Record<string, unknown>).width = 1.01;
      }),
      modified((nodes) => {
        (nodes[0].box as Record<string, unknown>).height = Infinity;
      }),
      modified((nodes) => {
        (nodes[0].box as Record<string, unknown>).x = NaN;
      }),
    ];
    for (const layer of bad) {
      expect(() => serializeDotInfographicDocument(base(), layer, W, H))
        .toThrow(/box|position|finite|dimension|coordinate|invalid/i);
    }
  });

  it("bounds textual explanations while permitting real Unicode", () => {
    const unicode = modified((nodes) => { nodes[0].text = "বাংলা • ΔV = IR"; });
    const doc = serializeDotInfographicDocument(base(), unicode, W, H);
    expect(deserializeDotInfographicDocument(doc, W, H).layer.nodes[0])
      .toMatchObject({ text: "বাংলা • ΔV = IR" });
    for (const badText of ["", " ", "x".repeat(2049)]) {
      const invalid = modified((nodes) => { nodes[0].text = badText; });
      expect(() => serializeDotInfographicDocument(base(), invalid, W, H))
        .toThrow(/text|length|invalid/i);
    }
  });

  it("rejects references to non-existent legacy visual objects", () => {
    const refLayer: DotInfographicLayerV1 = {
      nodes: [{
        id: "illustration", kind: "primitive-ref", role: "illustration",
        objectId: "object-does-not-exist",
      }],
      links: [],
    };
    expect(() => serializeDotInfographicDocument(base(), refLayer, W, H))
      .toThrow(/object|reference|unknown/i);
  });

  it("enforces 128 node and 256 link limits without silent truncation", () => {
    const manyNodes: DotInfographicLayerV1 = {
      nodes: Array.from({ length: 129 }, (_, i) => ({
        id: "item" + i, kind: "panel", role: "group",
        box: { x: 0, y: 0, width: 1, height: 1 },
      })),
      links: [],
    };
    expect(() => serializeDotInfographicDocument(base(), manyNodes, W, H))
      .toThrow(/node|limit|128/i);
    const manyLinks: DotInfographicLayerV1 = {
      ...valid,
      links: Array.from({ length: 257 }, (_, i) => ({
        id: "edge" + i, from: "heading", to: "panel",
        relation: "explains",
      })),
    };
    expect(() => serializeDotInfographicDocument(base(), manyLinks, W, H))
      .toThrow(/link|limit|256/i);
  });

  it("rejects corrupted legacy nested scenes and unexpected particle data", () => {
    const doc = wrap() as unknown as { baseProject: Record<string, unknown> };
    doc.baseProject.nextDotId = -10;
    expect(() => deserializeDotInfographicDocument(JSON.stringify(doc), W, H))
      .toThrow(/particle|dot|serial|invalid|id/i);
    const other = wrap() as unknown as { baseProject: Record<string, unknown> };
    other.baseProject.unknownField = "injection";
    expect(() => deserializeDotInfographicDocument(JSON.stringify(other), W, H))
      .toThrow(/field|unexpected|unsupported/i);
  });

  it("enforces document size and viewport validation without side effects", () => {
    expect(() => deserializeDotInfographicDocument(" ".repeat(2_000_001), W, H))
      .toThrow(/size|large|length|limit/i);
    expect(() => serializeDotInfographicDocument(base(), valid, 0, H))
      .toThrow(/viewport|positive|dimension|invalid/i);
    expect(() => serializeDotInfographicDocument(base(), valid, W, NaN))
      .toThrow(/viewport|finite|dimension|invalid/i);
  });
});
