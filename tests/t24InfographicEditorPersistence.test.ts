import { describe, expect, it } from "vitest";
import {
  applyInfographicEdit,
  createInfographicEditor,
  redoInfographicEdit,
  undoInfographicEdit,
} from "@/lib/infographicEditor";
import {
  deserializeDotInfographicDocument,
  serializeDotInfographicDocument,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";
import { createEditableSceneFromPreview } from "@/lib/sceneEditor";
import { serializeEditableScene } from "@/lib/sceneSerialization";
import { serializeSequenceProject } from "@/lib/sceneSequencePersistence";
import { createSceneTimeline } from "@/lib/sceneTimeline";
import { createSceneSequence } from "@/lib/sceneSequence";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const W = 800;
const H = 600;
const source = () => createEditableSceneFromPreview(createSolarSystemPreview(W, H));
function layer(): DotInfographicLayerV1 {
  return {
    nodes: [{
      id: "title", kind: "text", role: "heading", text: "Original lesson",
      box: { x: 0.1, y: 0.1, width: 0.6, height: 0.15 },
    }, {
      id: "earth-ref", kind: "primitive-ref", role: "example",
      objectId: "earth",
    }],
    links: [{ id: "explain", from: "title", to: "earth-ref", relation: "explains" }],
  };
}

describe("T24-E RED — portable infographic authoring and project preservation", () => {
  it("exports an edited infographic while preserving the exact T16 scene data", () => {
    const base = serializeEditableScene(source(), W, H);
    const original = createInfographicEditor(layer(), source().scene);
    const edited = applyInfographicEdit(original, {
      type: "edit-text", nodeId: "title", text: "Updated lesson",
    }, source().scene);
    const json = serializeDotInfographicDocument(base, edited.layer, W, H);
    const document = JSON.parse(json);
    expect(document.baseProject).toEqual(JSON.parse(base));
    expect(document.infographic.nodes[0].text).toBe("Updated lesson");
    expect(document.format).toBe("dot-infographic");
  });

  it("imports an edited overlay independently without changing T18 baseline and clips", () => {
    const editor = source();
    const baseline = editor.scene;
    const timeline = createSceneTimeline(4000);
    const sequence = createSceneSequence(4000);
    const base = serializeSequenceProject(
      editor, timeline, baseline, sequence, W, H
    );
    const changed = applyInfographicEdit(
      createInfographicEditor(layer(), editor.scene),
      { type: "add-node",
        node: { id: "callout", kind: "panel", role: "callout",
          box: { x: 0.05, y: 0.5, width: 0.25, height: 0.25 } } },
      editor.scene
    );
    const json = serializeDotInfographicDocument(base, changed.layer, W, H);
    const restored = deserializeDotInfographicDocument(json, W, H);
    const reopened = createInfographicEditor(restored.layer, restored.base.editor.scene);
    expect(restored.sourceFormat).toBe("t18");
    expect(reopened.layer).toEqual(changed.layer);
    expect(restored.base.sequence).toEqual(sequence);
    expect(restored.base.baseline).toEqual(baseline);
    expect(restored.base.editor.groups.map((g) => g.objectId))
      .toEqual(editor.groups.map((g) => g.objectId));
    expect(JSON.parse(json).baseProject).toEqual(JSON.parse(base));
  });

  it("exports the exact undone or redone explanation state deterministically", () => {
    const base = serializeEditableScene(source(), W, H);
    const original = createInfographicEditor(layer(), source().scene);
    const edited = applyInfographicEdit(original, {
      type: "edit-text", nodeId: "title", text: "Version B",
    }, source().scene);
    const undone = undoInfographicEdit(edited, source().scene);
    const redone = redoInfographicEdit(undone, source().scene);
    expect(serializeDotInfographicDocument(base, undone.layer, W, H))
      .toBe(serializeDotInfographicDocument(base, original.layer, W, H));
    expect(serializeDotInfographicDocument(base, redone.layer, W, H))
      .toBe(serializeDotInfographicDocument(base, edited.layer, W, H));
  });

  it("rejects an invalid relationship edit without corrupting a valid saved document", () => {
    const base = serializeEditableScene(source(), W, H);
    const original = createInfographicEditor(layer(), source().scene);
    const saved = serializeDotInfographicDocument(base, original.layer, W, H);
    expect(() => applyInfographicEdit(original, {
      type: "add-link",
      link: { id: "bad", from: "title", to: "nonexistent",
        relation: "explains" },
    }, source().scene)).toThrow(/link|endpoint|reference/i);
    expect(serializeDotInfographicDocument(base, original.layer, W, H))
      .toBe(saved);
  });
});
