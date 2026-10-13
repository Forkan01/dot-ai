import { describe, expect, it, vi } from "vitest";
import { DOT_AI_BENCHMARK_V1 } from "@/lib/aiBenchmark";
import {
  collectDotAiExperiment, type DotAiCollectionProvider,
} from "@/lib/aiExperimentCollector";
import { prepareDotAiExperiment } from "@/lib/aiExperimentProtocol";
import {
  scoreDotAiCollection,
  serializeDotAiCollectedReport,
  formatDotAiCollectedMarkdown,
} from "@/lib/aiExperimentScoring";

const fixtureMap = new Map(DOT_AI_BENCHMARK_V1.map((x) => [
  x.id, x.exampleResponse,
]));
const mock: DotAiCollectionProvider = async (task) => fixtureMap.get(task.caseId);
const study = () => prepareDotAiExperiment({
  model: "mock-research-v1", runId: "study-report-001",
});
async function run(provider: DotAiCollectionProvider = mock) {
  const protocol = study();
  const collection = await collectDotAiExperiment(protocol, {
    mode: "collect", authorizeRequests: true, provider,
  });
  return { protocol, collection, report: scoreDotAiCollection(protocol, collection) };
}

describe("T23-C RED — privacy-conscious academic reports", () => {
  it("serializes a versioned report to stable, readable JSON", async () => {
    const { report } = await run();
    const json = serializeDotAiCollectedReport(report);
    expect(report.schemaVersion).toBe("dot-ai-collected-evaluation-v1");
    expect(report.benchmarkVersion).toBe("dot-ai-benchmark-v1");
    expect(json).toBe(JSON.stringify(report, null, 2) + "\n");
    expect(JSON.parse(json)).toEqual(report);
  });

  it("never leaks raw reference scripts or user prompts into JSON", async () => {
    const { report } = await run();
    const json = serializeDotAiCollectedReport(report);
    expect(json).not.toContain("Reference DOT scene proposal");
    expect(json).not.toContain("add dot at 0.5 0.5");
    expect(json).not.toContain('"userRequest"');
    expect(json).not.toContain('"systemInstruction"');
    expect(json).toContain('"verification": "unverified"');
  });

  it("renders categories, trial counts, limitations and synthetic validator labels", async () => {
    const { report } = await run();
    const md = formatDotAiCollectedMarkdown(report).toLowerCase();
    for (const label of [
      "# dot ai", "dot-ai-benchmark-v1", "unverified",
      "16", "14", "87.5%", "creation", "transformation",
      "deletion", "composition", "semantic", "trial",
      "synthetic-validator-regression",
    ]) {
      expect(md).toContain(label);
    }
    expect(md).not.toContain("reference dot scene proposal");
  });

  it("does not present a dry run as measured model accuracy", async () => {
    const protocol = study();
    const collection = await collectDotAiExperiment(protocol);
    const report = scoreDotAiCollection(protocol, collection);
    const md = formatDotAiCollectedMarkdown(report).toLowerCase();
    expect(md).toContain("dry-run");
    expect(md).toContain("no model responses");
    expect(md).toContain("n/a");
    expect(md).toContain("unverified");
    expect(md).not.toContain("0% accuracy");
  });

  it("keeps a full received provider string out of reports", async () => {
    const marker = "UNTRUSTED_MODEL_TEXT_MARKER_7263";
    const { report } = await run(async () => marker);
    expect(serializeDotAiCollectedReport(report)).not.toContain(marker);
    expect(formatDotAiCollectedMarkdown(report)).not.toContain(marker);
    expect(Object.keys(report.samples[0]).sort()).toEqual([
      "actualOutcome", "caseId", "category", "executable", "failedChecks",
      "intentScore", "passed", "planValid", "sampleId", "status", "trial",
    ]);
  });

  it("does not convert rejected nontext responses into scored plans", async () => {
    let index = 0;
    const { report } = await run(async (task, signal) => {
      index++;
      return index === 1 ? { unexpected: true } : mock(task, signal);
    });
    expect(report.summary).toMatchObject({
      attempted: 16, received: 15, scored: 15,
      collectionFailures: 1, passed: 13,
    });
    expect(report.samples[0]).toMatchObject({
      status: "invalid-response", actualOutcome: null,
      intentScore: null, passed: null, failedChecks: [],
    });
  });

  it("distinguishes an aborted experiment from 16 scene failures", async () => {
    const controller = new AbortController();
    const protocol = study();
    const collection = await collectDotAiExperiment(protocol, {
      mode: "collect", authorizeRequests: true, signal: controller.signal,
      provider: async () => {
        controller.abort();
        return "ignored";
      },
    });
    const report = scoreDotAiCollection(protocol, collection);
    expect(report.summary).toMatchObject({
      planned: 16, attempted: 1, skipped: 15, received: 0,
      passed: 0, collectionFailures: 1,
      coverageRate: 1 / 16, attemptedPassRate: 0,
      planValidityRate: null, meanIntentScore: null,
    });
    expect(report.samples[0].status).toBe("cancelled");
  });

  it("produces identical results without network calls or mutating input", async () => {
    const { protocol, collection } = await run();
    const before = JSON.stringify(collection);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const first = scoreDotAiCollection(protocol, collection);
      const second = scoreDotAiCollection(protocol, collection);
      expect(serializeDotAiCollectedReport(first))
        .toBe(serializeDotAiCollectedReport(second));
      expect(formatDotAiCollectedMarkdown(first))
        .toBe(formatDotAiCollectedMarkdown(second));
      expect(JSON.stringify(collection)).toBe(before);
      expect(spy).not.toHaveBeenCalled();
      expect(serializeDotAiCollectedReport(first))
        .not.toMatch(/createdAt|timestamp|generatedAt/);
    } finally {
      spy.mockRestore();
    }
  });
});
