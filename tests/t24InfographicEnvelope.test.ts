import { describe, expect, it, vi } from "vitest";
import { addEditableObject, createEmptyEditableScene } from "@/lib/sceneEditor";
import {
  deserializeEditableScene,
  serializeEditableScene,
} from "@/lib/sceneSerialization";
import { createSceneTimeline } from "@/lib/sceneTimeline";
import { serializeSceneProject } from "@/lib/sceneProjectSerialization";
import { createSceneSequence } from "@/lib/sceneSequence";
import {
  serializeSequenceProject,
} from "@/lib/sceneSequencePersistence";
import {
  deserializeDotInfographicDocument,
  serializeDotInfographicDocument,
  type DotInfographicDocumentV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";

const W = 800;
const H = 600;
const empty = () => createEmptyEditableScene();
const legacy = () => serializeEditableScene(empty(), W, H);
const sourceV1 = () => serializeSceneProject(
  empty(), createSceneTimeline(4000), W, H
);
const sourceV2 = () => serializeSequenceProject(
  empty(), createSceneTimeline(4000), empty().scene,
  createSceneSequence(4000), W, H
);

function semantic(): DotInfographicLayerV1 {
  return {
    nodes: [
      {
        id: "title", kind: "text", role: "heading",
        text: "Electric circuits",
        box: { x: 0.08, y: 0.08, width: 0.84, height: 0.12 },
      },
      {
        id: "step", kind: "panel", role: "step",
        box: { x: 0.08, y: 0.25, width: 0.84, height: 0.55 },
      },
    ],
    links: [{
      id: "link1", from: "title", to: "step", relation: "explains",
    }],
  };
}

describe("T24-A RED — infographic envelope and legacy compatibility", () => {
  it("emits a separate versioned document instead of changing dot-scene v1", () => {
    const input = legacy();
    const before = JSON.parse(input);
    const result = serializeDotInfographicDocument(input, semantic(), W, H);
    const doc = JSON.parse(result) as DotInfographicDocumentV1;
    expect(doc.format).toBe("dot-infographic");
    expect(doc.version).toBe(1);
    expect(doc.baseProject).toEqual(before);
    expect(doc.infographic).toEqual(semantic());
    expect(JSON.parse(input)).toEqual(before);
  });

  it("round-trips a T16 scene while retaining its unmodified particle source", () => {
    const old = legacy();
    const doc = serializeDotInfographicDocument(old, semantic(), W, H);
    const restored = deserializeDotInfographicDocument(doc, W, H);
    expect(restored.sourceFormat).toBe("t16");
    expect(restored.base.sourceVersion).toBe("t16");
    expect(restored.layer).toEqual(semantic());
    expect(restored.base.editor).toEqual(deserializeEditableScene(old, W, H));
  });

  it("imports a T17 timeline without dropping its duration and legacy contents", () => {
    const input = sourceV1();
    const doc = serializeDotInfographicDocument(input, semantic(), W, H);
    const restored = deserializeDotInfographicDocument(doc, W, H);
    expect(restored.sourceFormat).toBe("t17");
    expect(restored.base.timeline).toEqual(createSceneTimeline(4000));
    expect(JSON.parse(doc).baseProject).toEqual(JSON.parse(input));
  });

  it("imports a T18 sequence project without discarding baseline or clips", () => {
    const input = sourceV2();
    const doc = serializeDotInfographicDocument(input, semantic(), W, H);
    const restored = deserializeDotInfographicDocument(doc, W, H);
    expect(restored.sourceFormat).toBe("t18");
    expect(restored.base.sequence).toEqual(createSceneSequence(4000));
    expect(restored.base.baseline).toEqual(empty().scene);
    expect(JSON.parse(doc).baseProject).toEqual(JSON.parse(input));
  });

  it("references a real particle object without allocating or moving its dots", () => {
    const editor = addEditableObject(
      empty(), { shape: "circle", position: { x: 0.3, y: 0.4 } }, W, H
    );
    const old = serializeEditableScene(editor, W, H);
    const annotated: DotInfographicLayerV1 = {
      nodes: [
        {
          id: "picture", kind: "primitive-ref",
          role: "illustration", objectId: editor.scene.objects[0].id,
        },
      ],
      links: [],
    };
    const wrapped = serializeDotInfographicDocument(old, annotated, W, H);
    const restored = deserializeDotInfographicDocument(wrapped, W, H);
    expect(restored.layer.nodes).toEqual(annotated.nodes);
    expect(restored.base.editor).toEqual(editor);
    expect(restored.base.editor.groups[0].dots.map((d) => d.id))
      .toEqual(editor.groups[0].dots.map((d) => d.id));
    expect(restored.base.editor.groups).toHaveLength(1);
  });

  it("produces byte-identical serialization for the same source and overlay", () => {
    const input = legacy();
    const layer = semantic();
    const first = serializeDotInfographicDocument(input, layer, W, H);
    const second = serializeDotInfographicDocument(input, layer, W, H);
    expect(first).toBe(second);
    expect(first).not.toMatch(/createdAt|timestamp|generatedAt/);
  });

  it("retains independent deep-copy semantics after deserialize", () => {
    const layer = semantic();
    const doc = serializeDotInfographicDocument(legacy(), layer, W, H);
    const first = deserializeDotInfographicDocument(doc, W, H);
    const second = deserializeDotInfographicDocument(doc, W, H);
    expect(first.layer).toEqual(second.layer);
    expect(first.layer).not.toBe(second.layer);
    expect(first.layer.nodes).not.toBe(second.layer.nodes);
    expect(first.layer.nodes[0]).not.toBe(second.layer.nodes[0]);
    expect(first.base.editor).not.toBe(second.base.editor);
  });

  it("keeps legacy-only readers strict and non-mutating", () => {
    const input = legacy();
    const wrapped = serializeDotInfographicDocument(input, semantic(), W, H);
    expect(() => deserializeEditableScene(wrapped, W, H))
      .toThrow(/scene|format|unexpected|unsupported/i);
    expect(deserializeEditableScene(input, W, H)).toEqual(empty());
  });

  it("does not require a provider or access the network", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const doc = serializeDotInfographicDocument(legacy(), semantic(), W, H);
      deserializeDotInfographicDocument(doc, W, H);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
