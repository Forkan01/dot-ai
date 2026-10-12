import { describe, expect, it } from "vitest";
import {
  createDotAiEvaluationReport,
  formatDotAiEvaluationMarkdown,
  serializeDotAiEvaluationJson,
} from "@/lib/aiEvaluationReport";
import {
  DOT_AI_BENCHMARK_V1,
  DOT_AI_BENCHMARK_VERSION,
} from "@/lib/aiBenchmark";

const external = {
  kind: "external-model",
  model: "gpt-4o-mini",
  runId: "local-experiment-001",
} as const;

function completeResponses(): Record<string, string> {
  return Object.fromEntries(
    DOT_AI_BENCHMARK_V1.map((fixture) => [fixture.id, fixture.exampleResponse])
  );
}

describe("T22-C RED — reproducible, provenance-aware evaluation reports", () => {
  it("labels the reference run as synthetic, never as measured AI accuracy", () => {
    const report = createDotAiEvaluationReport();
    expect(report.schemaVersion).toBe("dot-ai-evaluation-report-v1");
    expect(report.benchmarkVersion).toBe(DOT_AI_BENCHMARK_VERSION);
    expect(report.provenance).toEqual({ kind: "synthetic-reference" });
  });

  it("preserves the 20-case fixture scores without recomputing fake metrics", () => {
    const report = createDotAiEvaluationReport();
    expect(report.summary).toEqual({
      total: 20, passed: 18, failed: 2, passRate: 0.9,
      planValidityRate: 0.85, executableRate: 0.8,
      meanIntentScore: 0.875,
    });
  });

  it("provides all six fixed categories in stable order", () => {
    const report = createDotAiEvaluationReport();
    expect(report.categories.map((category) => category.category)).toEqual([
      "creation", "transformation", "deletion",
      "composition", "rejection", "semantic",
    ]);
    expect(report.categories.map((category) => category.total))
      .toEqual([4, 4, 3, 3, 4, 2]);
    expect(report.categories.map((category) => category.passed))
      .toEqual([4, 4, 3, 3, 4, 0]);
  });

  it("isolates invalid-plan cases and excludes rejection cases from intent scores", () => {
    const report = createDotAiEvaluationReport();
    const rejection = report.categories.find((item) => item.category === "rejection");
    expect(rejection).toEqual({
      category: "rejection",
      total: 4, passed: 4, failed: 0, passRate: 1,
      planValidityRate: 0.25, executableRate: 0,
      meanIntentScore: null,
    });
    const semantic = report.categories.find((item) => item.category === "semantic");
    expect(semantic?.meanIntentScore).toBe(0);
    expect(semantic?.planValidityRate).toBe(1);
    expect(semantic?.executableRate).toBe(1);
  });

  it("includes only stable case IDs, outcome classifications and failed check kinds", () => {
    const report = createDotAiEvaluationReport();
    expect(report.cases).toHaveLength(20);
    expect(report.cases.map((item) => item.id))
      .toEqual(DOT_AI_BENCHMARK_V1.map((fixture) => fixture.id));
    const failed = report.cases.filter((item) => !item.passed);
    expect(failed.map((item) => item.id)).toEqual([
      "T22-V1-SEMANTIC-01", "T22-V1-SEMANTIC-02",
    ]);
    expect(failed.map((item) => item.failedChecks))
      .toEqual([["added"], ["moved"]]);
    expect(failed.every((item) =>
      item.actualOutcome === "accepted" && item.intentScore === 0
    )).toBe(true);
  });

  it("is reproducible byte for byte across consecutive offline runs", () => {
    const first = createDotAiEvaluationReport();
    const second = createDotAiEvaluationReport();
    expect(first).toEqual(second);
    expect(serializeDotAiEvaluationJson(first))
      .toBe(serializeDotAiEvaluationJson(second));
    expect(formatDotAiEvaluationMarkdown(first))
      .toBe(formatDotAiEvaluationMarkdown(second));
  });

  it("produces parseable, pretty machine-readable JSON with a terminal newline", () => {
    const report = createDotAiEvaluationReport();
    const json = serializeDotAiEvaluationJson(report);
    expect(json).toContain("\n");
    expect(json.endsWith("\n")).toBe(true);
    expect(JSON.parse(json)).toEqual(report);
    expect(json).not.toContain("undefined");
  });

  it("produces self-explanatory academic Markdown with category score breakdown", () => {
    const report = createDotAiEvaluationReport();
    const markdown = formatDotAiEvaluationMarkdown(report);
    expect(markdown).toContain("# DOT AI Evaluation Report");
    expect(markdown).toContain(DOT_AI_BENCHMARK_VERSION);
    expect(markdown).toContain("synthetic");
    expect(markdown).toContain("90%");
    expect(markdown).toContain("85%");
    expect(markdown).toContain("80%");
    expect(markdown).toContain("87.5%");
    expect(markdown).toContain("| creation |");
    expect(markdown).toContain("| rejection |");
    expect(markdown).toContain("| semantic |");
    expect(markdown).toContain("T22-V1-SEMANTIC-01");
    expect(markdown).toContain("T22-V1-SEMANTIC-02");
    expect(markdown).toMatch(/not.*model.*performance|not.*measured.*accuracy/i);
  });

  it("uses explicit external provenance only with all 20 case responses", () => {
    const report = createDotAiEvaluationReport({
      provenance: external,
      responses: completeResponses(),
    });
    expect(report.provenance).toEqual(external);
    expect(report.summary).toEqual(createDotAiEvaluationReport().summary);
    expect(formatDotAiEvaluationMarkdown(report)).toContain("gpt-4o-mini");
    expect(formatDotAiEvaluationMarkdown(report)).toContain("local-experiment-001");
    expect(formatDotAiEvaluationMarkdown(report)).not.toContain(
      "synthetic-reference run"
    );
  });

  it("does not pretend that partial response replacement is a full model run", () => {
    const override = {
      [DOT_AI_BENCHMARK_V1[0].id]: DOT_AI_BENCHMARK_V1[0].exampleResponse,
    };
    expect(() => createDotAiEvaluationReport({ responses: override }))
      .toThrow(/provenance|external|complete/i);
    expect(() => createDotAiEvaluationReport({
      provenance: external, responses: override,
    })).toThrow(/complete|20|missing/i);
    expect(() => createDotAiEvaluationReport({
      provenance: external,
    })).toThrow(/complete|response|missing/i);
  });

  it("rejects synthetic labels for externally replaced model responses", () => {
    expect(() => createDotAiEvaluationReport({
      provenance: { kind: "synthetic-reference" },
      responses: completeResponses(),
    })).toThrow(/synthetic|provenance|external/i);
  });

  it("rejects unknown IDs, missing responses, and malformed provenance", () => {
    const full = completeResponses();
    expect(() => createDotAiEvaluationReport({
      provenance: external,
      responses: { ...full, "T22-V1-UNKNOWN-99": "{}" },
    })).toThrow(/unknown|id/i);
    const { [DOT_AI_BENCHMARK_V1[0].id]: omitted, ...remaining } = full;
    expect(omitted).toBeDefined();
    expect(() => createDotAiEvaluationReport({
      provenance: external, responses: remaining,
    })).toThrow(/complete|missing/i);
    expect(() => createDotAiEvaluationReport({
      provenance: { ...external, model: "" },
      responses: full,
    })).toThrow(/model|provenance/i);
    expect(() => createDotAiEvaluationReport({
      provenance: { ...external, runId: "a".repeat(130) },
      responses: full,
    })).toThrow(/run|provenance/i);
  });

  it("scores an actual external replacement against the same immutable oracle", () => {
    const replacements = completeResponses();
    replacements[DOT_AI_BENCHMARK_V1[0].id] = JSON.stringify({
      format: "dot-ai-plan", version: 1, summary: "Wrong primitive",
      script: "add triangle at 0.5 0.5",
    });
    const report = createDotAiEvaluationReport({
      provenance: external, responses: replacements,
    });
    expect(report.summary.passed).toBe(17);
    expect(report.cases[0].passed).toBe(false);
    expect(report.cases[0].failedChecks).toContain("added");
    expect(report.benchmarkVersion).toBe("dot-ai-benchmark-v1");
  });

  it("never serializes prompts, raw model responses, credentials or generated time", () => {
    const responses = completeResponses();
    const sensitive = "sk-local-example-secret-DO-NOT-RECORD";
    responses[DOT_AI_BENCHMARK_V1[0].id] = JSON.stringify({
      format: "dot-ai-plan", version: 1, summary: sensitive,
      script: "add dot at 0.5 0.5",
    });
    const report = createDotAiEvaluationReport({
      provenance: external, responses,
    });
    const combined =
      serializeDotAiEvaluationJson(report) + formatDotAiEvaluationMarkdown(report);
    expect(combined).not.toContain(sensitive);
    expect(combined).not.toContain("Reference DOT scene proposal");
    expect(combined).not.toContain("Place one dot at the center");
    expect(combined).not.toMatch(/OPENAI_API_KEY|authorization|nextDotId|targetX/);
    expect(combined).not.toMatch(/generatedAt|timestamp/i);
  });
});
