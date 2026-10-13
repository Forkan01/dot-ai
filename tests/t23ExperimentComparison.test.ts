import { describe, expect, it } from "vitest";
import { DOT_AI_BENCHMARK_V1 } from "@/lib/aiBenchmark";
import {
  collectDotAiExperiment,
  type DotAiCollectionProvider,
} from "@/lib/aiExperimentCollector";
import { prepareDotAiExperiment } from "@/lib/aiExperimentProtocol";
import {
  analyzeDotAiExperiment,
  compareDotAiExperiments,
  formatDotAiAnalysisMarkdown,
  serializeDotAiAnalysisJson,
} from "@/lib/aiExperimentAnalysis";

const examples = new Map(
  DOT_AI_BENCHMARK_V1.map((f) => [f.id, f.exampleResponse])
);
const mock: DotAiCollectionProvider = async (task) => examples.get(task.caseId);
const protocol = (id: string, trials = 1) => prepareDotAiExperiment({
  model: "research-mock-v1", runId: id, trials,
});
async function complete(id: string, provider: DotAiCollectionProvider = mock) {
  const study = protocol(id);
  const result = await collectDotAiExperiment(study, {
    mode: "collect", authorizeRequests: true, provider,
  });
  return { study, result };
}

describe("T23-D RED — transparent comparisons and academic analysis output", () => {
  it("pairs two independent runs by exact case and trial rather than reference index", async () => {
    const left = await complete("run-left");
    const right = await complete("run-right");
    const paired = compareDotAiExperiments(
      left.study, left.result, right.study, right.result
    );
    expect(paired).toMatchObject({
      schemaVersion: "dot-ai-paired-comparison-v1",
      benchmarkVersion: "dot-ai-benchmark-v1",
      trials: 1, plannedPairs: 16, scoredPairs: 16,
      bothPassed: 14, leftOnly: 0, rightOnly: 0,
      neitherPassed: 2, unscoredPairs: 0,
      provenanceVerification: "unverified",
      supportsStatisticalSignificanceClaim: false,
    });
    expect(paired.left.runId).toBe("run-left");
    expect(paired.right.runId).toBe("run-right");
  });

  it("counts left-only improvements without declaring a winner", async () => {
    const left = await complete("comparison-good");
    const right = await complete("comparison-bad", async () => "invalid JSON");
    const paired = compareDotAiExperiments(
      left.study, left.result, right.study, right.result
    );
    expect(paired).toMatchObject({
      scoredPairs: 16, bothPassed: 0, leftOnly: 14,
      rightOnly: 0, neitherPassed: 2, unscoredPairs: 0,
      supportsStatisticalSignificanceClaim: false,
    });
    expect(JSON.stringify(paired)).not.toMatch(/winner|pValue|significant/i);
  });

  it("does not substitute synthetic references into missing comparison pairs", async () => {
    const left = await complete("comparison-present");
    const rightProtocol = protocol("comparison-no-responses");
    const right = await collectDotAiExperiment(rightProtocol);
    const paired = compareDotAiExperiments(
      left.study, left.result, rightProtocol, right
    );
    expect(paired).toMatchObject({
      plannedPairs: 16, scoredPairs: 0, bothPassed: 0,
      leftOnly: 0, rightOnly: 0, neitherPassed: 0,
      unscoredPairs: 16,
    });
  });

  it("refuses incompatible trial counts and tampered collection counters", async () => {
    const left = await complete("comparison-valid");
    const right = protocol("comparison-two-trials", 2);
    const rightCollected = await collectDotAiExperiment(right);
    expect(() => compareDotAiExperiments(
      left.study, left.result, right, rightCollected
    )).toThrow(/trial|incompatible|benchmark|comparison/i);
    expect(() => compareDotAiExperiments(
      left.study, { ...left.result, received: 200 },
      left.study, left.result
    )).toThrow();
  });

  it("serializes deterministic JSON without raw provider payloads", async () => {
    const privateText = "CONFIDENTIAL_PROVIDER_TEXT_NO_EXPORT_937";
    const example = await complete("report-json", async () => privateText);
    const analysis = analyzeDotAiExperiment(example.study, example.result);
    const json = serializeDotAiAnalysisJson(analysis);
    expect(json).toBe(JSON.stringify(analysis, null, 2) + "\n");
    expect(JSON.parse(json)).toEqual(analysis);
    expect(json).not.toContain(privateText);
    expect(json).not.toContain("Reference DOT scene proposal");
    expect(json).not.toContain("add dot at 0.5 0.5");
    expect(json).not.toContain("systemInstruction");
  });

  it("renders academic caveats and clear experiment scope without pretending model verification", async () => {
    const left = await complete("report-markdown");
    const analysis = analyzeDotAiExperiment(left.study, left.result);
    const markdown = formatDotAiAnalysisMarkdown(analysis).toLowerCase();
    for (const piece of [
      "# dot ai", "unverified", "benchmark", "research",
      "16", "14", "87.5%", "semantic-miss",
      "trial", "single-trial", "small-hand-authored-benchmark",
      "synthetic", "no verified model", "limitation",
    ]) {
      expect(markdown).toContain(piece);
    }
    expect(markdown).not.toContain("reference dot scene proposal");
    expect(markdown).not.toContain("place one dot at the center");
  });

  it("does not render a dry-run as an empirical result or invent timestamps", async () => {
    const study = protocol("report-dry-run");
    const responses = await collectDotAiExperiment(study);
    const analysis = analyzeDotAiExperiment(study, responses);
    const markdown = formatDotAiAnalysisMarkdown(analysis).toLowerCase();
    expect(markdown).toContain("dry-run");
    expect(markdown).toContain("no model responses");
    expect(markdown).toContain("n/a");
    expect(markdown).not.toContain("0% accuracy");
    expect(serializeDotAiAnalysisJson(analysis))
      .not.toMatch(/createdAt|timestamp|generatedAt/);
  });
});
