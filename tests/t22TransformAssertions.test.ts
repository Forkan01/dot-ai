import { describe, expect, it } from "vitest";
import {
  evaluateDotAiCase,
  type DotAiEvaluationAssertion,
  type DotAiEvaluationCase,
} from "@/lib/aiEvaluation";
import { createEditableSceneFromPreview } from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const W = 800;
const H = 600;
const plan = (script: string) => JSON.stringify({
  format: "dot-ai-plan",
  version: 1,
  summary: "Transform an existing scene object",
  script,
});
function scenario(
  script: string,
  assertion: DotAiEvaluationAssertion
): DotAiEvaluationCase {
  return {
    id: "T22-TRANSFORM-TEST",
    prompt: "Transform the Sun or Earth",
    editor: createEditableSceneFromPreview(createSolarSystemPreview(W, H)),
    width: W,
    height: H,
    response: plan(script),
    expected: { outcome: "accept", assertions: [assertion] },
  };
}

describe("T22-B RED — exact transform semantics", () => {
  it("recognizes correct target scale from the resulting scene", () => {
    const result = evaluateDotAiCase(scenario(
      "scale sun to 1.4",
      { kind: "scaled", id: "sun", scale: 1.4 }
    ));
    expect(result.passed).toBe(true);
    expect(result.intentScore).toBe(1);
    expect(result.checks).toEqual([{ kind: "scaled", passed: true }]);
  });

  it("does not reward a valid command which scales to the wrong value", () => {
    const result = evaluateDotAiCase(scenario(
      "scale sun to 1.6",
      { kind: "scaled", id: "sun", scale: 1.4 }
    ));
    expect(result.actualOutcome).toBe("accepted");
    expect(result.planValid).toBe(true);
    expect(result.executable).toBe(true);
    expect(result.intentScore).toBe(0);
    expect(result.passed).toBe(false);
  });

  it("supports an explicit finite scale tolerance", () => {
    const reference = scenario(
      "scale sun to 1.405",
      { kind: "scaled", id: "sun", scale: 1.4, tolerance: 0.01 }
    );
    expect(evaluateDotAiCase(reference).passed).toBe(true);
    expect(evaluateDotAiCase({
      ...reference,
      expected: { outcome: "accept", assertions: [
        { kind: "scaled", id: "sun", scale: 1.4, tolerance: 0.001 },
      ] },
    }).intentScore).toBe(0);
  });

  it("checks rotation in degrees rather than internally stored radians", () => {
    const result = evaluateDotAiCase(scenario(
      "rotate earth to 90",
      { kind: "rotated", id: "earth", degrees: 90 }
    ));
    expect(result.passed).toBe(true);
    expect(result.checks).toEqual([{ kind: "rotated", passed: true }]);
  });

  it("handles equivalent full-turn rotations and explicit degree tolerance", () => {
    const caseData = scenario(
      "rotate earth to 450",
      { kind: "rotated", id: "earth", degrees: 90 }
    );
    expect(evaluateDotAiCase(caseData).passed).toBe(true);
    expect(evaluateDotAiCase({
      ...caseData,
      response: plan("rotate earth to 91.5"),
      expected: { outcome: "accept", assertions: [
        { kind: "rotated", id: "earth", degrees: 90, toleranceDegrees: 2 },
      ] },
    }).passed).toBe(true);
    expect(evaluateDotAiCase({
      ...caseData,
      response: plan("rotate earth to 100"),
    }).intentScore).toBe(0);
  });

  it("rejects malformed transform expectations rather than silently scoring them", () => {
    const invalid: DotAiEvaluationAssertion[] = [
      { kind: "scaled", id: "sun", scale: 0 },
      { kind: "scaled", id: "sun", scale: Number.NaN },
      { kind: "scaled", id: "sun", scale: 1.4, tolerance: -0.01 },
      { kind: "scaled", id: "?", scale: 1.4 },
      { kind: "rotated", id: "sun", degrees: Number.POSITIVE_INFINITY },
      { kind: "rotated", id: "sun", degrees: 90, toleranceDegrees: -1 },
      { kind: "rotated", id: "?", degrees: 90 },
    ];
    for (const assertion of invalid) {
      expect(() => evaluateDotAiCase(scenario(
        "scale sun to 1.4", assertion
      ))).toThrow();
    }
  });

  it("never mutates existing particle positions while measuring transforms", () => {
    const item = scenario(
      "scale sun to 1.4\nrotate earth to 90",
      { kind: "scaled", id: "sun", scale: 1.4 }
    );
    const before = JSON.stringify(item.editor);
    evaluateDotAiCase(item);
    expect(JSON.stringify(item.editor)).toBe(before);
  });
});
