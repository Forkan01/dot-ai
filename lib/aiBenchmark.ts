import type {
  DotAiEvaluationCase,
  DotAiEvaluationExpectation,
} from "@/lib/aiEvaluation";

/**
 * T22-B — curated, versioned offline fixtures.
 *
 * These are synthetic reference responses, NOT observed model outputs.
 * Never call providers or auto-apply a scene from the benchmark.
 */
export const DOT_AI_BENCHMARK_VERSION = "dot-ai-benchmark-v1" as const;

export type DotAiBenchmarkCategory =
  | "creation"
  | "transformation"
  | "deletion"
  | "composition"
  | "rejection"
  | "semantic";

export interface DotAiBenchmarkFixture {
  readonly id: string;
  readonly category: DotAiBenchmarkCategory;
  readonly startingScene: "empty" | "solar";
  readonly prompt: string;
  readonly exampleResponse: string;
  readonly expected: DotAiEvaluationExpectation;
  /** Is the curated reference response expected to pass the evaluator? */
  readonly examplePass: boolean;
}

/** T22-B RED: fixture definitions are added after test expectations are checked. */
export const DOT_AI_BENCHMARK_V1: readonly DotAiBenchmarkFixture[] = [];

/**
 * Create independent scenes for repeatable evaluation. Optional replacements
 * map fixture IDs to externally collected model responses (never model calls).
 */
export function createDotAiBenchmarkCases(
  _responses: Readonly<Record<string, string>> = {}
): readonly DotAiEvaluationCase[] {
  throw new Error("T22-B RED: implement versioned DOT evaluation fixtures");
}
