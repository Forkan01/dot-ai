import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  acSyntheticPhotosynthesisEnvelope,
  extractGeminiTeachingText,
  parseGeminiThreeSteps,
  previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import { createExploreLesson, createExploreLessonPreview } from "@/lib/exploreLessonContract";
import { createExploreViewpointSet } from "@/lib/exploreViewpointContract";
import { createExploreTeachingSequence, createExploreTeachingStepPreview } from "@/lib/exploreTeachingSequence";
import { approveInfographicAiPreview } from "@/lib/infographicAiPlanning";
import { undoInfographicEdit } from "@/lib/infographicEditor";
import { validateDotInfographicLayerV1 } from "@/lib/infographicScene";

type Envelope = {
  candidates: Array<{
    content: { role: string; parts: Array<Record<string, unknown>> };
    finishReason: string;
  }>;
};
const w = 800, h = 600;
const source = () => acSyntheticPhotosynthesisEnvelope() as Envelope;
const review = () => previewGeminiAsDotLessons(source(), w, h);
const teachingText = () => extractGeminiTeachingText(source());
const changed = (fn: (e: Envelope) => void): Envelope => {
  const copy = structuredClone(source());
  fn(copy);
  return copy;
};

describe("E4-B3C-AC — offline Gemini text to DOT Explore and Infographic", () => {
  it("extracts only one finished text response, not provider metadata", () => {
    const t = teachingText();
    expect(t).toContain("1. **Capture:**");
    expect(t).toContain("2. **Mix:**");
    expect(t).toContain("3. **Make:**");
  });
  it("parses exactly three ordered teaching steps", () => {
    const steps = parseGeminiThreeSteps(teachingText());
    expect(steps.map(s => [s.index, s.heading]))
      .toEqual([[1, "Capture"], [2, "Mix"], [3, "Make"]]);
    expect(steps[0].explanation).toContain("sunlight");
  });
  it("returns preview-only Explore and Infographic proposals", () => {
    const r = review();
    expect(r.status).toBe("offline-review-only");
    expect(r.source).toBe("gemini-generateContent-text");
    expect(r.evidenceStatus).toBe("unverified");
    expect(r.requiresApproval).toBe(true);
    expect(r.explore.preview.requiresApproval).toBe(true);
    expect(r.infographic.preview.plan.format).toBe("dot-infographic-ai-plan");
    expect(r.providerRequests).toBe(0);
    expect(r.dispatchAllowed).toBe(false);
  });
  it("conforms to existing E1 Explore lesson V1 contract", () => {
    const p = review().explore.preview.proposal;
    expect(p.kind).toBe("propose-lesson");
    if (p.kind !== "propose-lesson") throw Error("Not a lesson");
    expect(createExploreLesson(p.lesson)).toEqual(p.lesson);
    expect(p.lesson.scene.objects.map(o => o.label))
      .toEqual(["Capture", "Mix", "Make"]);
  });
  it("produces actual DOT groups and 72 uniquely identified particles", () => {
    const groups = review().explore.dots.groups;
    expect(groups.map(g => g.objectId))
      .toEqual(["stage-one", "stage-two", "stage-three"]);
    expect(groups.map(g => g.dots.length)).toEqual([24, 24, 24]);
    const ids = groups.flatMap(g => g.dots.map(d => d.id));
    expect(new Set(ids).size).toBe(72);
  });
  it("recreates original targets deterministically", () => {
    const r = review(), p = r.explore.preview.proposal;
    if (p.kind !== "propose-lesson") throw Error("Not a lesson");
    expect(createExploreLessonPreview(p.lesson, w, h)).toEqual(r.explore.dots);
  });
  it("validates existing E2 viewpoints and guided teaching choreography", () => {
    const p = review().explore.preview.proposal;
    if (p.kind !== "propose-lesson") throw Error("Not a lesson");
    expect(createExploreViewpointSet(p.viewpoints, p.lesson)).toEqual(p.viewpoints);
    expect(createExploreTeachingSequence(p.sequence, p.lesson, p.viewpoints))
      .toEqual(p.sequence);
    expect(p.sequence.steps.map(s => s.objectId))
      .toEqual([null, "stage-one", "stage-two", "stage-three"]);
  });
  it("offers a genuine camera focus on the first step", () => {
    const r = review(), p = r.explore.preview.proposal;
    if (p.kind !== "propose-lesson") throw Error("Not a lesson");
    expect(r.explore.firstFocus).toEqual(createExploreTeachingStepPreview(
      p.sequence, p.lesson, p.viewpoints,
      r.explore.dots.scene.objects, 1, w, h
    ));
    expect(r.explore.firstFocus.objectId).toBe("stage-one");
    expect(r.explore.firstFocus.stepCount).toBe(4);
  });
  it("creates a process-flow using the existing T24 recipe contract", () => {
    const r = review(), v = r.infographic.preview;
    expect(v.plan.diagram.kind).toBe("process-flow");
    if (v.plan.diagram.kind !== "process-flow") throw Error("Not a flow");
    expect(v.plan.diagram.steps).toHaveLength(3);
    expect(v.addedNodeIds.length).toBeGreaterThan(3);
    expect(v.addedLinkIds).toHaveLength(2);
  });
  it("validates editable semantic infographic nodes against the same scene", () => {
    const r = review(), ids = new Set(r.explore.dots.scene.objects.map(o => o.id));
    expect(validateDotInfographicLayerV1(
      r.infographic.preview.proposedLayer, ids
    )).toEqual(r.infographic.preview.proposedLayer);
    expect(r.infographic.preview.sourceSnapshot)
      .toBe(JSON.stringify(r.infographic.sourceHistory.layer));
  });
  it("does not edit, approve, or mutate editor history by default", () => {
    const r = review(), history = r.infographic.sourceHistory;
    expect(history.layer.nodes).toHaveLength(0);
    expect(history.past).toHaveLength(0);
    expect(history.future).toHaveLength(0);
    expect(r.explore.preview).not.toHaveProperty("approved");
    expect(r).not.toHaveProperty("executed");
  });
  it("preserves manual Infographic approve and Undo semantics", () => {
    const r = review(), history = r.infographic.sourceHistory;
    const before = JSON.stringify(history);
    const approved = approveInfographicAiPreview(
      r.infographic.preview, history, r.explore.dots.scene, w, h
    );
    expect(approved.past).toHaveLength(1);
    expect(approved.layer).toEqual(r.infographic.preview.proposedLayer);
    expect(undoInfographicEdit(approved, r.explore.dots.scene).layer)
      .toEqual(history.layer);
    expect(JSON.stringify(history)).toBe(before);
  });
  it("returns detached, independent results with no fixture edits", () => {
    const a = review(), b = review();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.explore.dots.scene).not.toBe(b.explore.dots.scene);
    expect(a.explore.dots.scene.id).not.toBe("circuit-components");
    expect(a.explore.dots.scene.id).not.toBe("sun-earth-motion");
  });
  it("never mutates the original provider envelope", () => {
    const v = source(), snapshot = JSON.stringify(v);
    previewGeminiAsDotLessons(v);
    expect(JSON.stringify(v)).toBe(snapshot);
  });
  it("rejects missing, multiple, unfinished and nontext candidates", () => {
    for (const invalid of [
      null, {}, { candidates: [] },
      changed(e => { e.candidates.push(structuredClone(e.candidates[0])); }),
      changed(e => { e.candidates[0].finishReason = "MAX_TOKENS"; }),
      changed(e => { e.candidates[0].content.role = "user"; }),
      changed(e => { e.candidates[0].content.parts.push({ text: "more" }); }),
      changed(e => { e.candidates[0].content.parts[0].inlineData = { mimeType: "image/png" }; }),
    ]) expect(() => previewGeminiAsDotLessons(invalid)).toThrow();
  });
  it("does not evaluate getters in untrusted input", () => {
    const getter = vi.fn(() => { throw Error("GETTER RAN"); });
    const o = Object.defineProperty({}, "candidates", { get: getter });
    expect(() => extractGeminiTeachingText(o)).toThrow();
    expect(getter).not.toHaveBeenCalled();
    const e = source() as unknown as Record<string, unknown>;
    const metadata = vi.fn(() => { throw Error("METADATA RAN"); });
    Object.defineProperty(e, "unusedMetadata", { get: metadata });
    // Top-level getters must be rejected, never evaluated.
    expect(() => extractGeminiTeachingText(e)).toThrow();
    expect(metadata).not.toHaveBeenCalled();
  });
  it("rejects unsupported markup, step order and free-form output", () => {
    const tick = String.fromCharCode(96).repeat(3);
    for (const bad of [
      "Just a paragraph", "Introduction: " + teachingText(),
      teachingText().replace("2. **Mix:**", "4. **Mix:**"),
      teachingText().replace("3. **Make:**", "2. **Make:**"),
      teachingText().replace("1. **Capture:**", "1. Capture:"),
      teachingText() + " <script>alert(1)</script>",
      teachingText() + "\u0000",
      teachingText().replace("sunlight", tick + "evil" + tick),
    ]) expect(() => parseGeminiThreeSteps(bad)).toThrow();
  });
  it("rejects short, oversized or invalid teaching content", () => {
    expect(() => parseGeminiThreeSteps(teachingText().replace(
      "The plant traps sunlight using green leaves.", "No."
    ))).toThrow();
    expect(() => parseGeminiThreeSteps(teachingText().replace(
      "The plant traps sunlight using green leaves.", "x".repeat(190)
    ))).toThrow();
    expect(() => parseGeminiThreeSteps("x".repeat(1001))).toThrow();
  });
  it("rejects unsupported preview sizes before rendering", () => {
    for (const [width, height] of [[0, 600], [319, 600], [800, 239],
      [3000, 600], [800, Number.NaN]]) {
      expect(() => previewGeminiAsDotLessons(source(), width, height)).toThrow();
    }
  });
  it("never forwards provider usage, key metadata or reaches existing routes", () => {
    const e = source() as Envelope & Record<string, unknown>;
    e.usageMetadata = { privateId: "PRIVATE_USAGE" };
    e.modelVersion = "PRIVATE_MODEL";
    const net = vi.spyOn(globalThis, "fetch");
    try {
      const r = previewGeminiAsDotLessons(e);
      const json = JSON.stringify(r);
      for (const forbidden of ["PRIVATE_USAGE", "PRIVATE_MODEL",
        "x-goog-api-key", "credentialTarget", "usageMetadata"]) {
        expect(json).not.toContain(forbidden);
      }
      expect(r.credentialRead).toBe(false);
      expect(r.providerRequests).toBe(0);
      expect(net).not.toHaveBeenCalled();
      for (const path of [
        "app/api/ai/explore/route.ts",
        "app/api/ai/infographic/route.ts",
        "app/api/ai/plan/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const accepted = readFileSync(resolve(process.cwd(), path), "utf8");
        expect(accepted).not.toContain("geminiDotOfflineBridge");
      }
    } finally {
      net.mockRestore();
    }
  });
});
