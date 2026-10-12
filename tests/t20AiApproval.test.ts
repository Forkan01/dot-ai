import { describe, expect, it } from "vitest";
import {
  prepareAiProposal,
  confirmAiProposal,
} from "@/lib/aiPlanApproval";
import {
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  addEditableObject,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { setPreviewObjectProperties } from "@/lib/objectProperties";

const W = 800;
const H = 600;
const json = (script: string) => JSON.stringify({
  format: "dot-ai-plan", version: 1,
  summary: "A proposed change", script,
});

describe("T20 RED — explicit AI proposal approval", () => {
  it("prepares only a change summary without modifying the current scene", () => {
    const editor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
    const before = JSON.stringify(editor);
    const pending = prepareAiProposal(
      editor, json("add dot at 0.2 0.3\nmove sun to 0.3 0.4"), W, H
    );
    expect(JSON.stringify(editor)).toBe(before);
    expect(pending.summary).toBe("A proposed change");
    expect(pending.script).toContain("move sun");
    expect(pending.changes.addedObjectIds).toEqual(["dot-1"]);
    expect(pending.changes.changedObjectIds).toEqual(["sun"]);
    expect(pending.changes.removedObjectIds).toEqual([]);
  });

  it("approval returns only validated T19 text for explicit execution", () => {
    const editor = createEmptyEditableScene();
    const pending = prepareAiProposal(editor, json("add circle at 0.5 0.5"), W, H);
    expect(confirmAiProposal(editor, pending, W, H))
      .toBe("add circle at 0.5 0.5");
    expect(editor.scene.objects).toHaveLength(0);
  });

  it("refuses approval if an object was moved after preview", () => {
    const editor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
    const pending = prepareAiProposal(editor, json("delete earth"), W, H);
    const moved = setPreviewObjectProperties(
      editor, "sun", { x: 0.3 }, W, H
    );
    expect(() => confirmAiProposal(
      { ...editor, scene: moved.scene, groups: moved.groups },
      pending, W, H
    )).toThrow(/changed|preview|stale/i);
    expect(editor.scene.objects).toHaveLength(2);
  });

  it("refuses approval if object serial counters changed since preview", () => {
    const editor = createEmptyEditableScene();
    const pending = prepareAiProposal(editor, json("add dot at 0.5 0.5"), W, H);
    const updated = addEditableObject(editor, { shape: "circle" }, W, H);
    expect(() => confirmAiProposal(updated, pending, W, H))
      .toThrow(/changed|preview|stale/i);
  });

  it("refuses approval if the viewport changes", () => {
    const editor = createEmptyEditableScene();
    const pending = prepareAiProposal(editor, json("add dot at 0.5 0.5"), W, H);
    expect(() => confirmAiProposal(editor, pending, 400, 300))
      .toThrow(/changed|preview|stale/i);
  });

  it("rejects invalid model JSON before creating a proposal", () => {
    const editor = createEmptyEditableScene();
    expect(() => prepareAiProposal(
      editor, JSON.stringify({ script: "delete sun" }), W, H
    )).toThrow();
  });

  it("rejects tampered scripts at approval, even with the original scene", () => {
    const editor = createEmptyEditableScene();
    const pending = prepareAiProposal(editor, json("add dot at 0.5 0.5"), W, H);
    expect(() => confirmAiProposal(
      editor, { ...pending, script: "delete sun" }, W, H
    )).toThrow(/changed|preview|stale/i);
  });
});
