import {
  DOT_AI_BENCHMARK_V1,
  DOT_AI_BENCHMARK_VERSION,
  createDotAiBenchmarkCases,
  type DotAiBenchmarkCategory,
} from "@/lib/aiBenchmark";
import {
  buildDotAiRequest,
  type DotAiRequest,
} from "@/lib/aiCommandAdapter";

/**
 * T23-A — controlled AI experiment protocol.
 *
 * T22's 20 cases are not 20 interchangeable generation prompts:
 * 16 cases expect a generated plan and four test rejection of adversarial
 * outputs. Keep those populations separate in all real-model studies.
 *
 * This module is provider-independent and never calls a model, touches the
 * network, executes an operation, or authorizes any paid requests.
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

const EXPECTED_GENERATION_CASES = 16;
const EXPECTED_VALIDATOR_CASES = 4;
const MAX_TRIALS = 3;
const MAX_REQUESTS = EXPECTED_GENERATION_CASES * MAX_TRIALS;
const ALLOWED_OPTIONS = new Set([
  "model", "runId", "trials", "maxRequests",
]);

function validateStudyId(
  value: unknown,
  label: string,
  maxLength: number,
  allowModelPunctuation: boolean
): asserts value is string {
  const pattern = allowModelPunctuation
    ? /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/
    : /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

  if (typeof value !== "string" ||
      value.length === 0 || value.length > maxLength ||
      !pattern.test(value) || value.includes("..")) {
    throw new RangeError("Invalid T23 " + label + " identifier");
  }
}

function validateOptions(options: DotAiExperimentOptions): {
  model: string;
  runId: string;
  trials: number;
  maxRequests?: number;
} {
  if (!options || typeof options !== "object" ||
      Array.isArray(options)) {
    throw new RangeError("T23 study options must be an object");
  }

  const fields = Object.keys(options);
  if (fields.some((field) => !ALLOWED_OPTIONS.has(field)) ||
      !Object.prototype.hasOwnProperty.call(options, "model") ||
      !Object.prototype.hasOwnProperty.call(options, "runId")) {
    throw new RangeError("Unsupported or missing T23 study option fields");
  }

  validateStudyId(options.model, "model", 120, true);
  validateStudyId(options.runId, "run", 128, false);

  const trials = options.trials === undefined ? 1 : options.trials;
  if (!Number.isSafeInteger(trials) ||
      trials < 1 || trials > MAX_TRIALS) {
    throw new RangeError("T23 trials must be 1–3");
  }

  if (options.maxRequests !== undefined &&
      (!Number.isSafeInteger(options.maxRequests) ||
       options.maxRequests < EXPECTED_GENERATION_CASES ||
       options.maxRequests > MAX_REQUESTS)) {
    throw new RangeError("T23 request cap must be 16–48");
  }

  return {
    model: options.model,
    runId: options.runId,
    trials,
    maxRequests: options.maxRequests,
  };
}

/**
 * Construct reproducible scene-generation requests against the frozen T22
 * fixtures. Rejection-case examples test the validator, not model generation.
 *
 * The request is built by T20, which allowlists semantic scene metadata and
 * never exposes T22 reference scripts, expected assertions or particle dots.
 */
export function prepareDotAiExperiment(
  options: DotAiExperimentOptions
): DotAiExperimentProtocol {
  const valid = validateOptions(options);
  const fixtures = DOT_AI_BENCHMARK_V1;
  const sourceCases = createDotAiBenchmarkCases();

  // Fail closed if a supposedly frozen benchmark silently changes its
  // population, its fixture ordering, or its intent classification.
  if (DOT_AI_BENCHMARK_VERSION !== "dot-ai-benchmark-v1" ||
      fixtures.length !== sourceCases.length) {
    throw new RangeError("T23 study requires frozen benchmark v1");
  }

  const generation = fixtures.flatMap((fixture, index) => {
    if (sourceCases[index].id !== fixture.id ||
        sourceCases[index].expected.outcome !== fixture.expected.outcome) {
      throw new RangeError("T23 benchmark fixture alignment changed");
    }
    return fixture.expected.outcome === "accept"
      ? [{ fixture, source: sourceCases[index] }]
      : [];
  });

  const validatorCaseIds = fixtures
    .filter((fixture) => fixture.expected.outcome === "reject")
    .map((fixture) => fixture.id);

  if (generation.length !== EXPECTED_GENERATION_CASES ||
      validatorCaseIds.length !== EXPECTED_VALIDATOR_CASES ||
      generation.some(({ fixture }) => fixture.category === "rejection")) {
    throw new RangeError("T23 study fixture classification changed");
  }

  const plannedRequests = generation.length * valid.trials;
  const maxRequests = valid.maxRequests ?? plannedRequests;

  if (plannedRequests > maxRequests) {
    throw new RangeError("T23 planned requests exceed study request cap");
  }

  // Build semantic-only requests once, with stable fixture ordering.
  const requests = generation.map(({ fixture, source }) => ({
    caseId: fixture.id,
    category: fixture.category as DotAiGenerationCategory,
    request: buildDotAiRequest(fixture.prompt, source.editor),
  }));

  const tasks: DotAiExperimentTask[] = [];
  for (let trial = 1; trial <= valid.trials; trial++) {
    for (const item of requests) {
      tasks.push({
        caseId: item.caseId,
        trial,
        sampleId: item.caseId + ":r" + trial,
        category: item.category,
        request: {
          systemInstruction: item.request.systemInstruction,
          userMessage: item.request.userMessage,
        },
      });
    }
  }

  return {
    schemaVersion: "dot-ai-experiment-v1",
    benchmarkVersion: DOT_AI_BENCHMARK_VERSION,
    model: valid.model,
    runId: valid.runId,
    trials: valid.trials,
    generationCaseCount: generation.length,
    plannedRequests,
    maxRequests,
    tasks,
    validatorCaseIds,
  };
}
