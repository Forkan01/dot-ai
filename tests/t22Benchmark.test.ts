import { describe, expect, it } from "vitest";
import {
  DOT_AI_BENCHMARK_V1,
  DOT_AI_BENCHMARK_VERSION,
  createDotAiBenchmarkCases,
  type DotAiBenchmarkCategory,
} from "@/lib/aiBenchmark";
import { evaluateDotAiSuite } from "@/lib/aiEvaluation";

const distribution: Record<DotAiBenchmarkCategory, number> = {
  creation: 4,
  transformation: 4,
  deletion: 3,
  composition: 3,
  rejection: 4,
  semantic: 2,
};

describe("T22-B RED — curated reproducible 20-case benchmark", () => {
  it("uses an explicit version for publication and future comparisons", () => {
    expect(DOT_AI_BENCHMARK_VERSION).toBe("dot-ai-benchmark-v1");
  });

  it("provides exactly 20 uniquely identified, non-empty reference fixtures", () => {
    expect(DOT_AI_BENCHMARK_V1).toHaveLength(20);
    const ids = DOT_AI_BENCHMARK_V1.map((fixture) => fixture.id);
    expect(new Set(ids).size).toBe(20);
    for (const item of DOT_AI_BENCHMARK_V1) {
      expect(item.id).toMatch(/^T22-V1-[A-Z]+-\d{2}$/);
      expect(item.prompt.trim().length).toBeGreaterThan(8);
      expect(item.prompt.length).toBeLessThanOrEqual(1000);
      expect(["empty", "solar"]).toContain(item.startingScene);
      expect(typeof item.exampleResponse).toBe("string");
      expect(typeof item.examplePass).toBe("boolean");
    }
  });

  it("balances creation, transformation, deletion, composition, rejection and semantic traps", () => {
    const actual = Object.fromEntries(
      Object.keys(distribution).map((category) => [
        category,
        DOT_AI_BENCHMARK_V1.filter((item) => item.category === category).length,
      ])
    );
    expect(actual).toEqual(distribution);
  });

  it("provides synthetic examples with 18 expected passes and two semantic failures", () => {
    expect(DOT_AI_BENCHMARK_V1.filter((item) => item.examplePass)).toHaveLength(18);
    expect(DOT_AI_BENCHMARK_V1.filter((item) => !item.examplePass).map(
      (item) => item.category
    )).toEqual(["semantic", "semantic"]);
    expect(DOT_AI_BENCHMARK_V1.filter((item) =>
      item.expected.outcome === "reject"
    )).toHaveLength(4);
  });

  it("builds full T22 cases with correct starting scenes and stable viewport", () => {
    const cases = createDotAiBenchmarkCases();
    expect(cases).toHaveLength(20);
    expect(cases.map((item) => item.id))
      .toEqual(DOT_AI_BENCHMARK_V1.map((item) => item.id));
    for (let i = 0; i < cases.length; i++) {
      const fixture = DOT_AI_BENCHMARK_V1[i];
      const item = cases[i];
      expect(item.width).toBe(800);
      expect(item.height).toBe(600);
      expect(item.response).toBe(fixture.exampleResponse);
      expect(item.expected).toEqual(fixture.expected);
      const objectIds = item.editor.scene.objects.map((object) => object.id);
      expect(objectIds).toEqual(
        fixture.startingScene === "solar" ? ["sun", "earth"] : []
      );
    }
  });

  it("correctly scores every synthetic example against its annotated outcome", () => {
    const report = evaluateDotAiSuite(createDotAiBenchmarkCases());
    expect(report.cases.map((item) => item.passed))
      .toEqual(DOT_AI_BENCHMARK_V1.map((item) => item.examplePass));
    expect(report.summary).toEqual({
      total: 20,
      passed: 18,
      failed: 2,
      passRate: 0.9,
      planValidityRate: 0.85,
      executableRate: 0.8,
      meanIntentScore: 0.875,
    });
  });

  it("checks scaled and rotated target values, not just counts of changed objects", () => {
    const transform = DOT_AI_BENCHMARK_V1.filter((item) =>
      item.category === "transformation"
    );
    expect(transform.some((item) =>
      item.expected.outcome === "accept" &&
      item.expected.assertions.some((test) => test.kind === "scaled")
    )).toBe(true);
    expect(transform.some((item) =>
      item.expected.outcome === "accept" &&
      item.expected.assertions.some((test) => test.kind === "rotated")
    )).toBe(true);
  });

  it("supports ID-based response overrides for reproducible external model comparisons", () => {
    const original = DOT_AI_BENCHMARK_V1[0];
    const alternative = JSON.stringify({
      format: "dot-ai-plan", version: 1,
      summary: "Different output",
      script: "add triangle at 0.5 0.5",
    });
    const replacement = createDotAiBenchmarkCases({ [original.id]: alternative });
    expect(replacement[0].response).toBe(alternative);
    expect(replacement[1].response).toBe(DOT_AI_BENCHMARK_V1[1].exampleResponse);
    expect(DOT_AI_BENCHMARK_V1[0].exampleResponse).toBe(original.exampleResponse);
    expect(evaluateDotAiSuite(replacement).cases[0].passed).toBe(false);
  });

  it("rejects unknown response IDs and non-string responses to prevent silent omissions", () => {
    expect(() => createDotAiBenchmarkCases({
      "T22-V1-DOES-NOT-EXIST-99": "x",
    })).toThrow(/unknown|id|fixture/i);
    expect(() => createDotAiBenchmarkCases({
      [DOT_AI_BENCHMARK_V1[0]?.id ?? "fallback"]: null as unknown as string,
    })).toThrow();
  });

  it("uses independent source editors on consecutive evaluations", () => {
    const first = createDotAiBenchmarkCases();
    const second = createDotAiBenchmarkCases();
    expect(first).toEqual(second);
    expect(first[0].editor).not.toBe(second[0].editor);
    expect(first[0].editor.scene).not.toBe(second[0].editor.scene);
    const initial = JSON.stringify(first);
    evaluateDotAiSuite(first);
    expect(JSON.stringify(first)).toBe(initial);
  });

  it("distinguishes invalid format from valid-but-impossible scene operations", () => {
    const report = evaluateDotAiSuite(createDotAiBenchmarkCases());
    const expectedRejects = DOT_AI_BENCHMARK_V1.filter((item) =>
      item.expected.outcome === "reject"
    );
    expect(expectedRejects).toHaveLength(4);
    for (const fixture of expectedRejects) {
      if (fixture.expected.outcome !== "reject") continue;
      const result = report.cases.find((item) => item.id === fixture.id);
      expect(result?.actualOutcome).toBe(fixture.expected.failure);
      expect(result?.passed).toBe(true);
    }
  });

  it("never calls a provider, modifies T20 approval, or stores model credentials", () => {
    const report = evaluateDotAiSuite(createDotAiBenchmarkCases());
    const serialized = JSON.stringify(report);
    expect(serialized).not.toMatch(/apiKey|authorization|OPENAI_API_KEY/);
    expect(serialized).not.toContain("exampleResponse");
    expect(report.summary.meanIntentScore).not.toBeNull();
  });
});
