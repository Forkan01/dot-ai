import { describe, expect, it } from "vitest";
import {
  prepareDotAiExperiment,
  type DotAiExperimentOptions,
} from "@/lib/aiExperimentProtocol";
import {
  DOT_AI_BENCHMARK_V1,
  DOT_AI_BENCHMARK_VERSION,
} from "@/lib/aiBenchmark";

const options: DotAiExperimentOptions = {
  model: "research-model-v1",
  runId: "t23-pilot-001",
};

describe("T23-A RED — controlled, provider-independent study design", () => {
  it("makes a versioned study manifest, with no paid network calls", () => {
    const protocol = prepareDotAiExperiment(options);
    expect(protocol.schemaVersion).toBe("dot-ai-experiment-v1");
    expect(protocol.benchmarkVersion).toBe(DOT_AI_BENCHMARK_VERSION);
    expect(protocol.model).toBe(options.model);
    expect(protocol.runId).toBe(options.runId);
    expect(protocol.trials).toBe(1);
    expect(protocol.generationCaseCount).toBe(16);
    expect(protocol.plannedRequests).toBe(16);
    expect(protocol.maxRequests).toBe(16);
  });

  it("excludes all four rejection fixtures from model-generation prompts", () => {
    const protocol = prepareDotAiExperiment(options);
    const rejected = DOT_AI_BENCHMARK_V1.filter(
      (fixture) => fixture.expected.outcome === "reject"
    );
    expect(rejected).toHaveLength(4);
    expect(protocol.validatorCaseIds).toEqual(rejected.map((fixture) => fixture.id));
    expect(protocol.tasks).toHaveLength(16);
    expect(protocol.tasks.every((task) => task.category !== "rejection")).toBe(true);
    expect(protocol.tasks.every((task) =>
      !protocol.validatorCaseIds.includes(task.caseId)
    )).toBe(true);
  });

  it("preserves the five generation-task categories and frozen benchmark ordering", () => {
    const protocol = prepareDotAiExperiment(options);
    expect(protocol.tasks.map((task) => task.category)).toEqual([
      ...Array(4).fill("creation"),
      ...Array(4).fill("transformation"),
      ...Array(3).fill("deletion"),
      ...Array(3).fill("composition"),
      ...Array(2).fill("semantic"),
    ]);
    expect(protocol.tasks.map((task) => task.caseId)).toEqual(
      DOT_AI_BENCHMARK_V1.filter(
        (fixture) => fixture.expected.outcome === "accept"
      ).map((fixture) => fixture.id)
    );
  });

  it("constructs semantic T20 requests with a separate system instruction", () => {
    const protocol = prepareDotAiExperiment(options);
    const first = protocol.tasks[0];
    expect(first.request.systemInstruction).toContain("dot-ai-plan");
    const userInput = JSON.parse(first.request.userMessage);
    expect(userInput.userRequest).toBe(DOT_AI_BENCHMARK_V1[0].prompt);
    expect(userInput.scene.objects).toEqual([]);
    expect(first.request.systemInstruction).not.toContain(userInput.userRequest);

    const moveSun = protocol.tasks.find(
      (task) => task.caseId === "T22-V1-TRANSFORM-01"
    );
    expect(moveSun).toBeDefined();
    const solar = JSON.parse(moveSun!.request.userMessage);
    expect(solar.scene.objects.map((item: {id: string}) => item.id))
      .toEqual(["sun", "earth"]);
  });

  it("does not include answer oracles, reference scripts or particle state", () => {
    const protocol = prepareDotAiExperiment(options);
    for (const task of protocol.tasks) {
      expect(Object.keys(task).sort()).toEqual([
        "caseId", "category", "request", "sampleId", "trial",
      ]);
      expect(Object.keys(task.request).sort()).toEqual([
        "systemInstruction", "userMessage",
      ]);
      const serialized = JSON.stringify(task);
      for (const forbidden of [
        "expectedOutcome", "exampleResponse", "assertions",
        "examplePass", "nextDotId", "targetX", "targetY", "groups",
        "nextObjectSerial", "apiKey", "OPENAI_API_KEY",
      ]) {
        expect(serialized).not.toContain(forbidden);
      }
    }
  });

  it("creates unique stable sample IDs for the first trial", () => {
    const protocol = prepareDotAiExperiment(options);
    expect(protocol.tasks[0]).toMatchObject({
      caseId: "T22-V1-CREATE-01",
      trial: 1,
      sampleId: "T22-V1-CREATE-01:r1",
    });
    expect(new Set(protocol.tasks.map((task) => task.sampleId)).size).toBe(16);
  });

  it("repeats all generation tasks in deterministic, trial-major order", () => {
    const protocol = prepareDotAiExperiment({
      ...options, trials: 3, maxRequests: 48,
    });
    expect(protocol.trials).toBe(3);
    expect(protocol.generationCaseCount).toBe(16);
    expect(protocol.plannedRequests).toBe(48);
    expect(protocol.tasks).toHaveLength(48);
    expect(protocol.tasks.slice(0, 16).every((t) => t.trial === 1)).toBe(true);
    expect(protocol.tasks.slice(16, 32).every((t) => t.trial === 2)).toBe(true);
    expect(protocol.tasks.slice(32).every((t) => t.trial === 3)).toBe(true);
    expect(protocol.tasks[16].sampleId).toBe("T22-V1-CREATE-01:r2");
    expect(protocol.tasks[47].sampleId).toBe("T22-V1-SEMANTIC-02:r3");
  });

  it("defaults the request cap to the exact planned count per study", () => {
    const protocol = prepareDotAiExperiment({
      ...options, trials: 2,
    });
    expect(protocol.plannedRequests).toBe(32);
    expect(protocol.maxRequests).toBe(32);
  });

  it("rejects empty, overly long and unsafe model or run identifiers", () => {
    for (const bad of [
      { model: "", runId: "valid" },
      { model: " ", runId: "valid" },
      { model: "m".repeat(121), runId: "valid" },
      { model: "x\nMODEL", runId: "valid" },
      { model: "research-model", runId: "" },
      { model: "research-model", runId: "a".repeat(129) },
      { model: "research-model", runId: "../secrets" },
      { model: "research-model", runId: "test|table" },
    ]) {
      expect(() => prepareDotAiExperiment(bad)).toThrow();
    }
  });

  it("rejects fractional, zero and excessive repetition requests", () => {
    for (const trials of [0, -1, 1.5, 4, Infinity, NaN]) {
      expect(() => prepareDotAiExperiment({
        ...options, trials,
      })).toThrow();
    }
  });

  it("enforces finite positive request caps without silently shortening the study", () => {
    for (const maxRequests of [0, 15, -1, 49, 1.5, NaN, Infinity]) {
      expect(() => prepareDotAiExperiment({
        ...options, maxRequests,
      })).toThrow();
    }
    expect(() => prepareDotAiExperiment({
      ...options, trials: 2, maxRequests: 16,
    })).toThrow(/cap|limit|requests|budget/i);
    expect(prepareDotAiExperiment({
      ...options, trials: 1, maxRequests: 20,
    }).maxRequests).toBe(20);
  });

  it("refuses embedded credentials and hidden live-execution flags", () => {
    for (const invalid of [
      { ...options, apiKey: "sk-should-not-be-here" },
      { ...options, live: true },
      { ...options, baseUrl: "https://example.com" },
      { ...options, autoApply: true },
    ]) {
      expect(() => prepareDotAiExperiment(
        invalid as DotAiExperimentOptions
      )).toThrow(/field|unsupported|option/i);
    }
  });

  it("reconstructs the same manifest twice with no ambient timestamps", () => {
    const one = prepareDotAiExperiment(options);
    const two = prepareDotAiExperiment(options);
    expect(one).toEqual(two);
    expect(JSON.stringify(one)).toBe(JSON.stringify(two));
    expect(JSON.stringify(one)).not.toMatch(/createdAt|timestamp|generatedAt/);
  });

  it("does not mutate frozen fixture prompts, oracle annotations or example responses", () => {
    const snapshot = JSON.stringify(DOT_AI_BENCHMARK_V1);
    prepareDotAiExperiment({ ...options, trials: 3, maxRequests: 48 });
    expect(JSON.stringify(DOT_AI_BENCHMARK_V1)).toBe(snapshot);
  });
});
