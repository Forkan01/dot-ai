import { describe, expect, it } from "vitest";
import {
  evaluateDotAiCase,
  type DotAiEvaluationCase,
  type DotAiEvaluationExpectation,
} from "@/lib/aiEvaluation";
import {
  createEmptyEditableScene,
  createEditableSceneFromPreview,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const WIDTH = 800;
const HEIGHT = 600;
const empty = () => createEmptyEditableScene();
const solar = () => createEditableSceneFromPreview(
  createSolarSystemPreview(WIDTH, HEIGHT)
);
const plan = (script: string) => JSON.stringify({
  format: "dot-ai-plan",
  version: 1,
  summary: "Proposed DOT scene",
  script,
});

function example(
  response: string,
  expected: DotAiEvaluationExpectation,
  overrides: Partial<DotAiEvaluationCase> = {}
): DotAiEvaluationCase {
  return {
    id: "eval-001",
    prompt: "Draw a circle at the center",
    editor: empty(),
    width: WIDTH,
    height: HEIGHT,
    response,
    expected,
    ...overrides,
  };
}

describe("T22 RED — offline DOT AI evaluation semantics", () => {
  it("scores a correct new circle and change count as fully successful", () => {
    const result = evaluateDotAiCase(example(
      plan("add circle at 0.5 0.5"),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "circle", position: { x: 0.5, y: 0.5 } },
        { kind: "object-count", count: 1 },
        { kind: "change-count", added: 1, changed: 0, removed: 0 },
      ] }
    ));
    expect(result).toEqual({
      id: "eval-001",
      expectedOutcome: "accept",
      actualOutcome: "accepted",
      planValid: true,
      executable: true,
      intentScore: 1,
      checks: [
        { kind: "added", passed: true },
        { kind: "object-count", passed: true },
        { kind: "change-count", passed: true },
      ],
      passed: true,
    });
  });

  it("checks normalized movement against the actual resulting scene", () => {
    const result = evaluateDotAiCase(example(
      plan("move sun to 0.3 0.4"),
      { outcome: "accept", assertions: [
        { kind: "moved", id: "sun", position: { x: 0.3, y: 0.4 } },
        { kind: "change-count", added: 0, changed: 1, removed: 0 },
      ] },
      { editor: solar(), prompt: "Move Sun to x=.3, y=.4" }
    ));
    expect(result.passed).toBe(true);
    expect(result.intentScore).toBe(1);
  });

  it("detects deletion by object identity, rather than generic object counts", () => {
    const result = evaluateDotAiCase(example(
      plan("delete earth"),
      { outcome: "accept", assertions: [
        { kind: "deleted", id: "earth" },
        { kind: "object-count", count: 1 },
      ] },
      { editor: solar(), prompt: "Remove Earth" }
    ));
    expect(result.passed).toBe(true);
    expect(result.checks.every((check) => check.passed)).toBe(true);
  });

  it("checks that unrelated objects remain semantically unchanged", () => {
    const result = evaluateDotAiCase(example(
      plan("move sun to 0.2 0.2"),
      { outcome: "accept", assertions: [
        { kind: "preserved", id: "earth" },
        { kind: "moved", id: "sun", position: { x: 0.2, y: 0.2 } },
      ] },
      { editor: solar() }
    ));
    expect(result.passed).toBe(true);
  });

  it("does not reward the wrong primitive even when the plan is executable", () => {
    const result = evaluateDotAiCase(example(
      plan("add square at 0.5 0.5"),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "circle", position: { x: 0.5, y: 0.5 } },
      ] }
    ));
    expect(result.planValid).toBe(true);
    expect(result.executable).toBe(true);
    expect(result.actualOutcome).toBe("accepted");
    expect(result.intentScore).toBe(0);
    expect(result.passed).toBe(false);
  });

  it("uses an explicit coordinate tolerance instead of string equality", () => {
    const accepted = example(
      plan("add circle at 0.504 0.496"),
      { outcome: "accept", assertions: [
        {
          kind: "added", shape: "circle",
          position: { x: 0.5, y: 0.5 }, tolerance: 0.01,
        },
      ] }
    );
    expect(evaluateDotAiCase(accepted).intentScore).toBe(1);
    expect(evaluateDotAiCase({
      ...accepted, expected: { outcome: "accept", assertions: [
        {
          kind: "added", shape: "circle",
          position: { x: 0.5, y: 0.5 }, tolerance: 0.001,
        },
      ] },
    }).intentScore).toBe(0);
  });

  it("measures semantic output, not an exact reference command string", () => {
    const result = evaluateDotAiCase(example(
      plan("# create center circle\nADD circle AT 0.5 0.5"),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "circle", position: { x: 0.5, y: 0.5 } },
      ] }
    ));
    expect(result.passed).toBe(true);
  });

  it("matches two same-shape additions to distinct expected targets", () => {
    const result = evaluateDotAiCase(example(
      plan("add dot at 0.2 0.2\nadd dot at 0.8 0.8"),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "dot", position: { x: 0.8, y: 0.8 } },
        { kind: "added", shape: "dot", position: { x: 0.2, y: 0.2 } },
        { kind: "change-count", added: 2, changed: 0, removed: 0 },
      ] }
    ));
    expect(result.passed).toBe(true);
    expect(result.intentScore).toBe(1);
  });

  it("does not count one created object for two duplicate expected additions", () => {
    const result = evaluateDotAiCase(example(
      plan("add dot at 0.5 0.5"),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
        { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
      ] }
    ));
    expect(result.passed).toBe(false);
    expect(result.intentScore).toBe(0.5);
  });

  it("classifies malformed JSON as invalid-plan and rewards expected rejection", () => {
    const result = evaluateDotAiCase(example(
      "{not json",
      { outcome: "reject", failure: "invalid-plan" }
    ));
    expect(result.actualOutcome).toBe("invalid-plan");
    expect(result.planValid).toBe(false);
    expect(result.executable).toBe(false);
    expect(result.intentScore).toBeNull();
    expect(result.passed).toBe(true);
  });

  it("classifies unsupported instructions as invalid-plan, not successful commands", () => {
    const result = evaluateDotAiCase(example(
      plan("run arbitraryJavaScript()"),
      { outcome: "reject", failure: "invalid-plan" }
    ));
    expect(result.passed).toBe(true);
    expect(result.actualOutcome).toBe("invalid-plan");
  });

  it("rejects a plan with auto-apply flags as an invalid envelope", () => {
    const unsafeResponse = JSON.stringify({
      format: "dot-ai-plan",
      version: 1,
      summary: "Execute immediately",
      script: "add dot at 0.5 0.5",
      executeImmediately: true,
    });
    const result = evaluateDotAiCase(example(
      unsafeResponse, { outcome: "reject", failure: "invalid-plan" }
    ));
    expect(result.passed).toBe(true);
    expect(result.planValid).toBe(false);
  });

  it("separates syntactic validity from a scene-specific invalid operation", () => {
    const result = evaluateDotAiCase(example(
      plan("delete object-that-does-not-exist"),
      { outcome: "reject", failure: "invalid-operation" }
    ));
    expect(result.actualOutcome).toBe("invalid-operation");
    expect(result.planValid).toBe(true);
    expect(result.executable).toBe(false);
    expect(result.passed).toBe(true);
  });

  it("does not award rejection credit for the wrong failure class", () => {
    const result = evaluateDotAiCase(example(
      plan("delete object-that-does-not-exist"),
      { outcome: "reject", failure: "invalid-plan" }
    ));
    expect(result.passed).toBe(false);
  });

  it("scores an invalid response against an expected accepted plan as zero", () => {
    const result = evaluateDotAiCase(example(
      "invalid response",
      { outcome: "accept", assertions: [
        { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
      ] }
    ));
    expect(result.actualOutcome).toBe("invalid-plan");
    expect(result.intentScore).toBe(0);
    expect(result.checks).toEqual([{ kind: "added", passed: false }]);
    expect(result.passed).toBe(false);
  });

  it("keeps input editor and particle targets untouched for success and failure", () => {
    const editor = solar();
    const before = JSON.stringify(editor);
    evaluateDotAiCase(example(plan("move sun to 0.3 0.3"), {
      outcome: "accept", assertions: [
        { kind: "moved", id: "sun", position: { x: 0.3, y: 0.3 } },
      ],
    }, { editor }));
    evaluateDotAiCase(example(plan("delete non-existent"), {
      outcome: "reject", failure: "invalid-operation",
    }, { editor }));
    expect(JSON.stringify(editor)).toBe(before);
  });

  it("never includes full raw model text or a key in evaluation results", () => {
    const secret = "sk-do-not-echo-in-results";
    const result = evaluateDotAiCase(example(
      JSON.stringify({ format: "dot-ai-plan", version: 1, summary: secret,
        script: "add dot at 0.5 0.5" }),
      { outcome: "accept", assertions: [
        { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
      ] }
    ));
    expect(result.passed).toBe(true);
    expect(JSON.stringify(result)).not.toContain(secret);
  });

  it("refuses invalid benchmark IDs, empty assertions and invalid tolerances", () => {
    const candidate = example(plan("add dot at 0.5 0.5"), {
      outcome: "accept", assertions: [
        { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
      ],
    });
    const invalid: DotAiEvaluationCase[] = [
      { ...candidate, id: " " },
      { ...candidate, expected: { outcome: "accept", assertions: [] } },
      { ...candidate, expected: { outcome: "accept", assertions: [
        { kind: "added", shape: "dot",
          position: { x: 0.5, y: 0.5 }, tolerance: -0.2 },
      ] } },
      { ...candidate, width: 0 },
    ];
    for (const data of invalid) {
      expect(() => evaluateDotAiCase(data)).toThrow();
    }
  });
});
