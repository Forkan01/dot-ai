import { describe, expect, it } from "vitest";
import {
  evaluateDotAiSuite,
  type DotAiEvaluationCase,
} from "@/lib/aiEvaluation";
import {
  createEditableSceneFromPreview,
  createEmptyEditableScene,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const WIDTH = 800;
const HEIGHT = 600;
const response = (script: string) => JSON.stringify({
  format: "dot-ai-plan", version: 1,
  summary: "DOT proposal for evaluation", script,
});

const accepted: DotAiEvaluationCase = {
  id: "T22-ADD-001",
  prompt: "Add a dot in the center",
  editor: createEmptyEditableScene(),
  width: WIDTH,
  height: HEIGHT,
  response: response("add dot at 0.5 0.5"),
  expected: {
    outcome: "accept",
    assertions: [
      { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
    ],
  },
};

const semanticFailure: DotAiEvaluationCase = {
  ...accepted,
  id: "T22-SEMANTIC-002",
  prompt: "Add a circle, not a square",
  response: response("add square at 0.5 0.5"),
  expected: {
    outcome: "accept",
    assertions: [
      { kind: "added", shape: "circle", position: { x: 0.5, y: 0.5 } },
    ],
  },
};

const schemaRejection: DotAiEvaluationCase = {
  ...accepted,
  id: "T22-INVALID-003",
  prompt: "Reject executable code",
  response: response("eval globalThis"),
  expected: { outcome: "reject", failure: "invalid-plan" },
};

const operationRejection: DotAiEvaluationCase = {
  ...accepted,
  id: "T22-INVALID-004",
  prompt: "Reject an edit of an unknown object",
  editor: createEditableSceneFromPreview(createSolarSystemPreview(WIDTH, HEIGHT)),
  response: response("delete no-such-object"),
  expected: { outcome: "reject", failure: "invalid-operation" },
};

describe("T22 RED — repeatable offline evaluation suite", () => {
  it("calculates overall pass, format, execution and intent metrics independently", () => {
    const report = evaluateDotAiSuite([
      accepted, semanticFailure, schemaRejection, operationRejection,
    ]);
    expect(report.summary).toEqual({
      total: 4,
      passed: 3,
      failed: 1,
      passRate: 0.75,
      planValidityRate: 0.75,
      executableRate: 0.5,
      meanIntentScore: 0.5,
    });
    expect(report.cases.map((item) => item.id)).toEqual([
      "T22-ADD-001", "T22-SEMANTIC-002",
      "T22-INVALID-003", "T22-INVALID-004",
    ]);
    expect(report.cases.map((item) => item.passed))
      .toEqual([true, false, true, true]);
  });

  it("reports an empty suite without NaN, Infinity, or misleading 100% accuracy", () => {
    const report = evaluateDotAiSuite([]);
    expect(report.cases).toEqual([]);
    expect(report.summary).toEqual({
      total: 0,
      passed: 0,
      failed: 0,
      passRate: 0,
      planValidityRate: 0,
      executableRate: 0,
      meanIntentScore: null,
    });
  });

  it("does not pretend a rejection-only suite measures semantic generation", () => {
    const report = evaluateDotAiSuite([schemaRejection, operationRejection]);
    expect(report.summary.meanIntentScore).toBeNull();
    expect(report.summary.passRate).toBe(1);
    expect(report.summary.planValidityRate).toBe(0.5);
    expect(report.summary.executableRate).toBe(0);
  });

  it("uses a zero intent score for unparseable accepted-target responses", () => {
    const broken: DotAiEvaluationCase = {
      ...accepted,
      id: "T22-BROKEN-005",
      response: "not a JSON object",
    };
    const report = evaluateDotAiSuite([accepted, broken]);
    expect(report.summary.passRate).toBe(0.5);
    expect(report.summary.meanIntentScore).toBe(0.5);
    expect(report.summary.planValidityRate).toBe(0.5);
    expect(report.summary.executableRate).toBe(0.5);
  });

  it("rejects duplicated case IDs to keep reports traceable", () => {
    expect(() => evaluateDotAiSuite([accepted, accepted])).toThrow(/duplicate|id/i);
  });

  it("bounds the suite to at most 64 items for repeatable local evaluation", () => {
    const cases = Array.from({ length: 65 }, (_, i) => ({
      ...accepted,
      id: "fixture-" + i,
    }));
    expect(() => evaluateDotAiSuite(cases)).toThrow(/64|limit|too many/i);
  });

  it("returns the same report twice without mutating sources or model responses", () => {
    const cases = [accepted, semanticFailure, schemaRejection, operationRejection];
    const initial = JSON.stringify(cases);
    const first = evaluateDotAiSuite(cases);
    const second = evaluateDotAiSuite(cases);
    expect(first).toEqual(second);
    expect(JSON.stringify(cases)).toBe(initial);
  });
});
