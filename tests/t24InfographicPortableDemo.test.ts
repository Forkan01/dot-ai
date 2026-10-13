import { describe, expect, it, vi } from "vitest";
import {
  exportInfographicDemoJson,
  importInfographicDemoJson,
} from "@/lib/infographicPortableDemo";
import {
  createEditableInfographicDemoLayer,
  createAuthoredInfographicFrame,
} from "@/lib/infographicAuthoringDemo";
import { createInfographicEditor, applyInfographicEdit } from "@/lib/infographicEditor";
import { deserializeDotInfographicDocument } from "@/lib/infographicScene";
import { serializeSceneProject } from "@/lib/sceneProjectSerialization";
import { createSceneTimeline } from "@/lib/sceneTimeline";
import { createEditableSceneFromPreview } from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const W = 800;
const H = 600;
const layer = () => createEditableInfographicDemoLayer();
const save = (semantic = layer(), width = W, height = H) =>
  exportInfographicDemoJson(semantic, width, height);

describe("T24-G RED — portable complete demo documents", () => {
  it("exports a separate dot-infographic v1 envelope containing an actual T17 project", () => {
    const json = save();
    const doc = JSON.parse(json);
    expect(doc).toMatchObject({
      format: "dot-infographic",
      version: 1,
      baseProject: { format: "dot-project", version: 1 },
    });
    expect(deserializeDotInfographicDocument(json, W, H).sourceFormat).toBe("t17");
  });

  it("preserves 100 distinct particle IDs, original ownership and counters", () => {
    const doc = JSON.parse(save());
    const groups = doc.baseProject.scene.groups as Array<{
      objectId: string; dots: Array<{ id: number }>;
    }>;
    expect(groups.map((g) => g.objectId)).toEqual(["sun", "earth"]);
    const ids = groups.flatMap((g) => g.dots.map((d) => d.id));
    expect(ids).toHaveLength(100);
    expect(new Set(ids).size).toBe(100);
    expect(doc.baseProject.scene.nextDotId).toBeGreaterThan(Math.max(...ids));
  });

  it("saves the complete authored T17 Earth keyframes, not just the current animation pose", () => {
    const doc = JSON.parse(save());
    const timeline = doc.baseProject.timeline;
    expect(timeline.durationMs).toBe(4000);
    const track = timeline.tracks.find((t: { objectId: string }) => t.objectId === "earth");
    expect(track.keyframes.map((k: { timeMs: number }) => k.timeMs))
      .toEqual([0, 2000, 4000]);
    expect(track.keyframes.map((k: { position: unknown }) => k.position))
      .toEqual([
        { x: 0.72, y: 0.53 },
        { x: 0.56, y: 0.3 },
        { x: 0.72, y: 0.53 },
      ]);
  });

  it("writes the latest edited text and relationships, never a stale default", () => {
    const first = createInfographicEditor(layer(), createAuthoredInfographicFrame(
      0, W, H, layer()
    ).scene);
    const changed = applyInfographicEdit(first, {
      type: "edit-text", nodeId: "lesson-heading", text: "My saved explanation",
    }, createAuthoredInfographicFrame(0, W, H, layer()).scene);
    const doc = JSON.parse(save(changed.layer));
    expect(doc.infographic.nodes[0].text).toBe("My saved explanation");
    expect(doc.infographic.links).toEqual(changed.layer.links);
  });

  it("produces identical bytes for the same source and edited layer", () => {
    const semantic = layer();
    expect(save(semantic)).toBe(save(semantic));
    expect(save(semantic)).not.toMatch(/generatedAt|createdAt|timestamp/);
  });

  it("imports a downloaded document into a fresh detached semantic layer", () => {
    const before = layer();
    const json = save(before);
    const restored = importInfographicDemoJson(json, W, H);
    const again = importInfographicDemoJson(json, W, H);
    expect(restored).toEqual(before);
    expect(restored).not.toBe(before);
    expect(restored).not.toBe(again);
    expect(restored.nodes[0]).not.toBe(before.nodes[0]);
  });

  it("preserves edited meaning and DOT motion after import", () => {
    const changed = layer();
    const modified = {
      ...changed,
      nodes: changed.nodes.map((n) => n.kind === "text" && n.id === "lesson-heading"
        ? { ...n, text: "Solar motion diagram" } : n),
    };
    const restored = importInfographicDemoJson(save(modified), W, H);
    const frame = createAuthoredInfographicFrame(2000, W, H, restored);
    expect(frame.presentation.nodes[0]).toMatchObject({
      text: "Solar motion diagram",
    });
    expect(frame.groups.flatMap((g) => g.dots.map((d) => d.id))).toHaveLength(100);
    const link = frame.presentation.links.find((l) => l.to === "earth-ref")!;
    expect(link.end).toEqual({ x: 0.56 * W, y: 0.3 * H });
  });

  it("supports importing a valid demo document saved at a different viewport", () => {
    const input = save(layer(), 320, 240);
    const restored = importInfographicDemoJson(input, W, H);
    expect(restored).toEqual(layer());
    expect(createAuthoredInfographicFrame(0, W, H, restored)
      .presentation.width).toBe(W);
  });

  it("rejects invalid JSON, unwrapped legacy formats and oversized input", () => {
    for (const input of ["{", "", "[]", "{}",
      JSON.stringify(JSON.parse(save()).baseProject),
      "x".repeat(2_000_001)]) {
      expect(() => importInfographicDemoJson(input, W, H))
        .toThrow(/format|invalid|json|document|large|limit|size|object|length/i);
    }
  });

  it("rejects a T17 document containing a foreign DOT scene rather than silently replacing it", () => {
    const otherEditor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
    const projectJson = serializeSceneProject(
      otherEditor, createSceneTimeline(4000), W, H
    );
    const foreign = JSON.parse(save());
    foreign.baseProject = JSON.parse(projectJson);
    expect(() => importInfographicDemoJson(JSON.stringify(foreign), W, H))
      .toThrow(/incompatible|demo|source|project|timeline/i);
  });

  it("rejects a valid but differently keyed timeline to protect imported animation content", () => {
    const foreign = JSON.parse(save());
    foreign.baseProject.timeline.tracks[0].keyframes[1].position = {
      x: 0.61, y: 0.34,
    };
    expect(() => importInfographicDemoJson(JSON.stringify(foreign), W, H))
      .toThrow(/incompatible|demo|source|project|timeline/i);
  });

  it("rejects invalid references without mutating the previous live editor state or contacting a provider", () => {
    const semantic = layer();
    const doc = JSON.parse(save(semantic));
    doc.infographic.nodes.push({
      id: "unknown-ref", kind: "primitive-ref",
      role: "illustration", objectId: "not-present",
    });
    const json = JSON.stringify(semantic);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      expect(() => importInfographicDemoJson(JSON.stringify(doc), W, H))
        .toThrow(/object|reference|unknown|missing/i);
      expect(JSON.stringify(semantic)).toBe(json);
      save(semantic);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
