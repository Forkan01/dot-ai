import { describe, expect, it } from "vitest";
import { DOT_AI_BENCHMARK_V1 } from "@/lib/aiBenchmark";
import {
  collectDotAiExperiment, type DotAiCollectionProvider,
} from "@/lib/aiExperimentCollector";
import { prepareDotAiExperiment } from "@/lib/aiExperimentProtocol";
import { scoreDotAiCollection } from "@/lib/aiExperimentScoring";

const fixtures = new Map(DOT_AI_BENCHMARK_V1.map((f) => [f.id, f.exampleResponse]));
const referenceMock: DotAiCollectionProvider = async (task) =>
  fixtures.get(task.caseId);
const makeProtocol = (trials = 1) => prepareDotAiExperiment({
  model: "mock-research-v1", runId: "study-001", trials,
});
async function collect(provider = referenceMock, trials = 1) {
  const protocol = makeProtocol(trials);
  const result = await collectDotAiExperiment(protocol, {
    mode: "collect", provider, authorizeRequests: true,
  });
  return { protocol, result };
}

describe("T23-C RED — honest collection scoring", () => {
  it("does not invent accuracy for a zero-request dry run", async () => {
    const protocol = makeProtocol();
    const collected = await collectDotAiExperiment(protocol);
    const report = scoreDotAiCollection(protocol, collected);
    expect(report.provenance).toEqual({
      kind: "collected-provider-output", verification: "unverified",
      model: "mock-research-v1", runId: "study-001",
    });
    expect(report.mode).toBe("dry-run");
    expect(report.summary).toMatchObject({
      planned: 16, attempted: 0, received: 0, scored: 0,
      skipped: 16, passed: 0, collectionFailures: 0,
      coverageRate: 0, attemptedPassRate: null,
      planValidityRate: null, executableRate: null,
      meanIntentScore: null,
    });
  });

  it("scores 16 mocked generation cases without mixing T22's four rejections", async () => {
    const { protocol, result } = await collect();
    const report = scoreDotAiCollection(protocol, result);
    expect(report.summary).toMatchObject({
      planned: 16, attempted: 16, received: 16, scored: 16,
      passed: 14, planValid: 16, executable: 16,
      collectionFailures: 0, skipped: 0, coverageRate: 1,
      attemptedPassRate: 14 / 16, planValidityRate: 1,
      executableRate: 1, meanIntentScore: 14 / 16,
    });
    expect(report.samples).toHaveLength(16);
  });

  it("reports the four synthetic validator regressions outside accuracy", async () => {
    const protocol = makeProtocol();
    const collected = await collectDotAiExperiment(protocol);
    const report = scoreDotAiCollection(protocol, collected);
    expect(report.validatorRegression).toEqual({
      kind: "synthetic-validator-regression",
      total: 4, passed: 4, failed: 0,
      caseIds: protocol.validatorCaseIds,
    });
    expect(report.summary.passed).toBe(0);
    expect(report.summary.attemptedPassRate).toBeNull();
  });

  it("uses stable category order and separate category denominators", async () => {
    const { protocol, result } = await collect();
    const report = scoreDotAiCollection(protocol, result);
    expect(report.categories.map((c) => c.label)).toEqual([
      "creation", "transformation", "deletion", "composition", "semantic",
    ]);
    expect(report.categories.map((c) => c.planned)).toEqual([4, 4, 3, 3, 2]);
    expect(report.categories.map((c) => c.passed)).toEqual([4, 4, 3, 3, 0]);
  });

  it("keeps two trials separate while aggregating all 32 attempts", async () => {
    const { protocol, result } = await collect(referenceMock, 2);
    const report = scoreDotAiCollection(protocol, result);
    expect(report.trials).toBe(2);
    expect(report.summary).toMatchObject({
      planned: 32, attempted: 32, received: 32, passed: 28,
    });
    expect(report.byTrial.map((t) => t.label)).toEqual(["1", "2"]);
    expect(report.byTrial.map((t) => t.passed)).toEqual([14, 14]);
    expect(report.samples[16].sampleId).toBe("T22-V1-CREATE-01:r2");
  });

  it("counts a provider failure in attempts, not as an evaluated plan", async () => {
    let calls = 0;
    const { protocol, result } = await collect(async (task, signal) => {
      calls++;
      if (calls === 1) throw new Error("upstream failure");
      return referenceMock(task, signal);
    });
    const report = scoreDotAiCollection(protocol, result);
    expect(report.summary).toMatchObject({
      attempted: 16, received: 15, scored: 15,
      collectionFailures: 1, passed: 13,
      attemptedPassRate: 13 / 16,
    });
    expect(report.samples[0]).toMatchObject({
      status: "provider-error", actualOutcome: null,
      passed: null, planValid: null, executable: null,
    });
  });

  it("marks collected malformed text as an invalid plan, not provider failure", async () => {
    let calls = 0;
    const { protocol, result } = await collect(async (task, signal) => {
      calls++;
      return calls === 1 ? "unparseable plan" : referenceMock(task, signal);
    });
    const report = scoreDotAiCollection(protocol, result);
    expect(report.summary).toMatchObject({
      received: 16, collectionFailures: 0,
      planValid: 15, executable: 15, passed: 13,
    });
    expect(report.samples[0]).toMatchObject({
      status: "received", actualOutcome: "invalid-plan",
      planValid: false, executable: false, intentScore: 0, passed: false,
    });
  });

  it("rejects forged counters and changed case IDs", async () => {
    const { protocol, result } = await collect();
    const bad = [
      { ...result, attempted: 48 },
      { ...result, model: "different-model" },
      { ...result, samples: [...result.samples].reverse() },
      { ...result, samples: result.samples.map((s, i) =>
        i === 0 ? { ...s, caseId: "unknown-case" } : s) },
    ];
    for (const item of bad) {
      expect(() => scoreDotAiCollection(protocol, item)).toThrow();
    }
  });
});
