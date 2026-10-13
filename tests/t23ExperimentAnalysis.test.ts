import { describe, expect, it, vi } from "vitest";
import { DOT_AI_BENCHMARK_V1 } from "@/lib/aiBenchmark";
import {
  collectDotAiExperiment,
  type DotAiCollectionProvider,
} from "@/lib/aiExperimentCollector";
import { prepareDotAiExperiment } from "@/lib/aiExperimentProtocol";
import { analyzeDotAiExperiment } from "@/lib/aiExperimentAnalysis";

const references = new Map(
  DOT_AI_BENCHMARK_V1.map((fixture) => [fixture.id, fixture.exampleResponse])
);
const referenceMock: DotAiCollectionProvider = async (task) =>
  references.get(task.caseId);
const protocol = (trials = 1) => prepareDotAiExperiment({
  model: "mock-research-v1", runId: "t23-analysis-001", trials,
});
async function collect(provider = referenceMock, trials = 1) {
  const study = protocol(trials);
  const responses = await collectDotAiExperiment(study, {
    mode: "collect", authorizeRequests: true, provider,
  });
  return { study, responses };
}

describe("T23-D RED — academic experiment failure and consistency analysis", () => {
  it("distinguishes dry-run no-evidence from zero-percent model accuracy", async () => {
    const study = protocol();
    const responses = await collectDotAiExperiment(study);
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.schemaVersion).toBe("dot-ai-experiment-analysis-v1");
    expect(report.provenanceVerification).toBe("unverified");
    expect(report.summary.attemptedPassRate).toBeNull();
    expect(report.summary.planned).toBe(16);
    expect(report.failures.find((x) => x.kind === "skipped")?.count).toBe(16);
    expect(report.cases.every((x) => x.consistency === "no-evidence")).toBe(true);
    expect(report.caveats).toContain("no-model-responses");
    expect(report.evidence).toMatchObject({
      attemptedAll: false, receivedAll: false,
      repeatedTrials: false, verifiedModelIdentity: false,
      supportsVerifiedModelClaim: false,
    });
  });

  it("labels mocked reference responses as mock/unverified with honest failure counts", async () => {
    const { study, responses } = await collect();
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.summary).toMatchObject({
      planned: 16, attempted: 16, received: 16, passed: 14,
    });
    expect(report.failures.map((x) => x.kind)).toEqual([
      "passed", "invalid-plan", "invalid-operation", "semantic-miss",
      "provider-error", "invalid-response", "timed-out", "cancelled", "skipped",
    ]);
    expect(report.failures.find((x) => x.kind === "passed")?.count).toBe(14);
    expect(report.failures.find((x) => x.kind === "semantic-miss")?.count).toBe(2);
    expect(report.failures.reduce((n, x) => n + x.count, 0)).toBe(16);
    expect(report.evidence).toMatchObject({
      attemptedAll: true, receivedAll: true,
      verifiedModelIdentity: false, supportsVerifiedModelClaim: false,
    });
    expect(report.caveats).toContain("unverified-provider-identity");
    expect(report.caveats).toContain("small-hand-authored-benchmark");
    expect(report.caveats).toContain("single-trial-only");
  });

  it("does not call a single trial evidence of cross-trial consistency", async () => {
    const { study, responses } = await collect();
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.cases).toHaveLength(16);
    expect(report.cases.map((x) => x.caseId)).toEqual(
      DOT_AI_BENCHMARK_V1.filter((f) => f.expected.outcome === "accept")
        .map((f) => f.id)
    );
    expect(report.cases.every((x) => x.consistency === "single-trial")).toBe(true);
    expect(report.cases[0]).toMatchObject({
      caseId: "T22-V1-CREATE-01", trials: 1,
      received: 1, passes: 1, consistency: "single-trial",
    });
  });

  it("identifies 14 consistently passing and two consistently failing mock tasks", async () => {
    const { study, responses } = await collect(referenceMock, 2);
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.trials).toBe(2);
    expect(report.summary).toMatchObject({
      planned: 32, attempted: 32, received: 32, passed: 28,
    });
    expect(report.failures.find((x) => x.kind === "passed")?.count).toBe(28);
    expect(report.failures.find((x) => x.kind === "semantic-miss")?.count).toBe(4);
    expect(report.cases.filter((x) => x.consistency === "consistent-pass"))
      .toHaveLength(14);
    expect(report.cases.filter((x) => x.consistency === "consistent-fail"))
      .toHaveLength(2);
    expect(report.evidence.repeatedTrials).toBe(true);
    expect(report.caveats).not.toContain("single-trial-only");
  });

  it("identifies genuinely variable outcomes rather than averaging them away", async () => {
    const provider: DotAiCollectionProvider = async (task) =>
      task.trial === 2 && task.caseId === "T22-V1-CREATE-01"
        ? "invalid plan" : referenceMock(task, new AbortController().signal);
    const { study, responses } = await collect(provider, 2);
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.failures.find((x) => x.kind === "invalid-plan")?.count).toBe(1);
    expect(report.failures.find((x) => x.kind === "passed")?.count).toBe(27);
    expect(report.cases[0]).toMatchObject({
      trials: 2, received: 2, passes: 1, consistency: "mixed",
    });
    expect(report.cases.filter((x) => x.consistency === "mixed"))
      .toHaveLength(1);
  });

  it("separates collection failures from invalid scene proposals", async () => {
    let calls = 0;
    const { study, responses } = await collect(async (task, signal) => {
      calls++;
      if (calls === 1) throw new Error("private provider message");
      return referenceMock(task, signal);
    });
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.failures.find((x) => x.kind === "provider-error")?.count).toBe(1);
    expect(report.failures.find((x) => x.kind === "invalid-plan")?.count).toBe(0);
    expect(report.cases[0]).toMatchObject({
      received: 0, passes: 0, consistency: "incomplete",
    });
    expect(report.caveats).toContain("missing-provider-responses");
    expect(report.caveats).not.toContain("incomplete-collection");
  });

  it("classifies executable and syntactically valid-but-inapplicable plans separately", async () => {
    const badPlan = JSON.stringify({
      format: "dot-ai-plan", version: 1,
      summary: "move an absent object",
      script: "move absent-id to 0.5 0.5",
    });
    let calls = 0;
    const { study, responses } = await collect(async (task, signal) => {
      calls++;
      return calls === 1 ? badPlan : referenceMock(task, signal);
    });
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.failures.find((x) => x.kind === "invalid-operation")?.count)
      .toBe(1);
    expect(report.failures.find((x) => x.kind === "invalid-plan")?.count)
      .toBe(0);
  });

  it("treats cancelled and never-started tasks as collection incompleteness", async () => {
    const controller = new AbortController();
    const study = protocol();
    const responses = await collectDotAiExperiment(study, {
      mode: "collect", authorizeRequests: true,
      signal: controller.signal,
      provider: async () => {
        controller.abort();
        return "ignored";
      },
    });
    const report = analyzeDotAiExperiment(study, responses);
    expect(report.failures.find((x) => x.kind === "cancelled")?.count).toBe(1);
    expect(report.failures.find((x) => x.kind === "skipped")?.count).toBe(15);
    expect(report.failures.reduce((sum, x) => sum + x.count, 0)).toBe(16);
    expect(report.caveats).toContain("incomplete-collection");
    expect(report.caveats).toContain("no-model-responses");
  });

  it("rescores validated inputs without mutation or additional network activity", async () => {
    const { study, responses } = await collect();
    const snapshot = JSON.stringify(responses);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const first = analyzeDotAiExperiment(study, responses);
      const second = analyzeDotAiExperiment(study, responses);
      expect(first).toEqual(second);
      expect(JSON.stringify(responses)).toBe(snapshot);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    expect(() => analyzeDotAiExperiment(study, {
      ...responses, received: 999,
    })).toThrow();
  });
});
