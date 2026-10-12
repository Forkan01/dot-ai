import type { DotAiBenchmarkCategory } from "@/lib/aiBenchmark";
import type { DotAiRequest } from "@/lib/aiCommandAdapter";

/**
 * T23-A — controlled AI experiment protocol.
 *
 * T22's 20 cases are not 20 interchangeable generation prompts:
 * 16 cases expect a generated plan and four test rejection of adversarial
 * outputs. Keep those populations separate in all real-model studies.
 *
 * This module must stay provider-independent and must never call a model.
 */
export type DotAiGenerationCategory = Exclude<
  DotAiBenchmarkCategory,
  "rejection"
>;

export interface DotAiExperimentOptions {
  readonly model: string;
  readonly runId: string;
  /** Repeats the 16 generation prompts independently, 1..3. Default 1. */
  readonly trials?: number;
  /** Hard maximum number of planned requests. Default 16 * trials. */
  readonly maxRequests?: number;
}

export interface DotAiExperimentTask {
  /** Stable original benchmark ID; used to look up its sealed oracle later. */
  readonly caseId: string;
  readonly trial: number;
  /** Unique run-local sample ID, e.g. T22-V1-CREATE-01:r1. */
  readonly sampleId: string;
  readonly category: DotAiGenerationCategory;
  /** Includes instructions and semantic scene context but never oracle data. */
  readonly request: DotAiRequest;
}

export interface DotAiExperimentProtocol {
  readonly schemaVersion: "dot-ai-experiment-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly model: string;
  readonly runId: string;
  readonly trials: number;
  readonly generationCaseCount: number;
  readonly plannedRequests: number;
  readonly maxRequests: number;
  readonly tasks: readonly DotAiExperimentTask[];
  /** Deliberately withheld; exercised separately as validator regression. */
  readonly validatorCaseIds: readonly string[];
}

/**
 * RED: construct deterministic, bounded generation requests from T22's
 * frozen fixtures, excluding adversarial validator-only cases.
 *
 * No network calls, raw reference responses, approval or scene mutations.
 */
export function prepareDotAiExperiment(
  _options: DotAiExperimentOptions
): DotAiExperimentProtocol {
  throw new Error("T23-A RED: implement controlled study protocol");
}
