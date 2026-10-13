import {
  prepareDotAiExperiment,
  type DotAiExperimentProtocol,
  type DotAiExperimentTask,
} from "@/lib/aiExperimentProtocol";

/**
 * T23-B — provider-independent controlled response collection.
 *
 * There is no built-in API provider or credential handling here. The default
 * is dry-run, and an injected callback cannot run without explicit opt-in.
 * Actual provider use requires separate user approval, credentials, and
 * provider-level spending limits. Nothing in this module applies scene edits.
 */
export type DotAiCollectionStatus =
  | "skipped"
  | "received"
  | "provider-error"
  | "invalid-response"
  | "timed-out"
  | "cancelled";

export type DotAiCollectionProvider = (
  task: DotAiExperimentTask,
  signal: AbortSignal
) => Promise<unknown>;

export interface DotAiCollectionOptions {
  readonly mode?: "dry-run" | "collect";
  readonly provider?: DotAiCollectionProvider;
  /** An explicit flag required to invoke an injected provider callback. */
  readonly authorizeRequests?: boolean;
  /** Per-request timeout, 1–60000 milliseconds. */
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export interface DotAiCollectedSample {
  readonly caseId: string;
  readonly trial: number;
  readonly sampleId: string;
  readonly status: DotAiCollectionStatus;
}

export interface DotAiCollectionResult {
  readonly schemaVersion: "dot-ai-collection-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly model: string;
  readonly runId: string;
  readonly mode: "dry-run" | "collect";
  readonly planned: number;
  readonly attempted: number;
  readonly received: number;
  readonly failed: number;
  readonly skipped: number;
  readonly samples: readonly DotAiCollectedSample[];
}

const MAX_RESPONSE_CHARS = 16_384;
const DEFAULT_TIMEOUT_MS = 20_000;
const MAX_TIMEOUT_MS = 60_000;
const ALLOWED_OPTION_KEYS = new Set([
  "mode", "provider", "authorizeRequests", "timeoutMs", "signal",
]);

// Private, non-enumerable raw response data is retained only by reference
// to the returned collection object, never as a JSON-serializable property.
// Callers can deliberately access individual samples through the accessor.
const responseStore = new WeakMap<
  DotAiCollectionResult,
  ReadonlyMap<string, string>
>();

function validateCollectionOptions(
  options: DotAiCollectionOptions
): { mode: "dry-run" | "collect"; timeoutMs: number } {
  if (options === null || typeof options !== "object" ||
      Array.isArray(options)) {
    throw new RangeError("Invalid T23 collection options");
  }
  if (Object.keys(options).some((key) => !ALLOWED_OPTION_KEYS.has(key))) {
    throw new RangeError("Unsupported T23 collection option field");
  }
  const mode = options.mode ?? "dry-run";
  if (mode !== "dry-run" && mode !== "collect") {
    throw new RangeError("Invalid T23 collection mode");
  }
  if (options.authorizeRequests !== undefined &&
      typeof options.authorizeRequests !== "boolean") {
    throw new RangeError("Invalid T23 collection authorization flag");
  }
  if (options.provider !== undefined &&
      typeof options.provider !== "function") {
    throw new RangeError("T23 collection provider must be a callback");
  }
  if (options.signal !== undefined &&
      !(options.signal instanceof AbortSignal)) {
    throw new RangeError("Invalid T23 collection AbortSignal");
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isSafeInteger(timeoutMs) ||
      timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) {
    throw new RangeError("T23 collection timeout must be 1–60000 ms");
  }
  return { mode, timeoutMs };
}

function validateProtocol(protocol: DotAiExperimentProtocol): void {
  if (!protocol || typeof protocol !== "object" ||
      Array.isArray(protocol)) {
    throw new RangeError("Invalid T23 experiment protocol");
  }
  try {
    // A caller cannot replace individual tasks, weaken the budget, inject
    // additional instructions or hide rejection cases behind a forged study.
    const expected = prepareDotAiExperiment({
      model: protocol.model,
      runId: protocol.runId,
      trials: protocol.trials,
      maxRequests: protocol.maxRequests,
    });
    if (JSON.stringify(protocol) !== JSON.stringify(expected)) {
      throw new Error("Manifest differs from frozen reference");
    }
  } catch {
    throw new RangeError("Invalid or tampered T23 experiment protocol");
  }
}

type ProviderOutcome =
  | { readonly status: "received"; readonly text: string }
  | { readonly status: "provider-error" | "invalid-response" |
      "timed-out" | "cancelled" };

/**
 * Invoke one callback with a request-local signal. Cancellation and timeouts
 * settle even if a broken mock/provider ignores its AbortSignal.
 * A hung provider is not retried; no further requests are started.
 */
function collectSingle(
  task: DotAiExperimentTask,
  provider: DotAiCollectionProvider,
  timeoutMs: number,
  parentSignal?: AbortSignal
): Promise<ProviderOutcome> {
  return new Promise<ProviderOutcome>((resolve) => {
    const requestController = new AbortController();
    let settled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined = undefined;

    const complete = (outcome: ProviderOutcome): void => {
      if (settled) return;
      settled = true;
      if (timeout !== undefined) clearTimeout(timeout);
      parentSignal?.removeEventListener("abort", cancel);
      resolve(outcome);
    };

    const cancel = (): void => {
      requestController.abort();
      complete({ status: "cancelled" });
    };

    if (parentSignal?.aborted) {
      complete({ status: "cancelled" });
      return;
    }

    parentSignal?.addEventListener("abort", cancel, { once: true });
    timeout = setTimeout(() => {
      requestController.abort();
      complete({ status: "timed-out" });
    }, timeoutMs);

    // Wrapping execution in a promise turns synchronous callback exceptions
    // into bounded provider-error statuses without exposing exception text.
    void Promise.resolve()
      .then(() => provider(task, requestController.signal))
      .then((value: unknown) => {
        if (parentSignal?.aborted) {
          complete({ status: "cancelled" });
        } else if (
          typeof value !== "string" ||
          value.trim().length === 0 ||
          value.length > MAX_RESPONSE_CHARS
        ) {
          complete({ status: "invalid-response" });
        } else {
          complete({ status: "received", text: value });
        }
      })
      .catch(() => {
        complete({ status: "provider-error" });
      });
  });
}

function sample(
  task: DotAiExperimentTask,
  status: DotAiCollectionStatus
): DotAiCollectedSample {
  return {
    caseId: task.caseId,
    trial: task.trial,
    sampleId: task.sampleId,
    status,
  };
}

/**
 * Run a strictly bounded, sequential, in-memory experiment. The collect
 * mode has no default provider and requires explicit authorization.
 *
 * Timeouts and cancellation halt the study; individual provider exceptions
 * and malformed outputs are recorded without automatic retry.
 */
export async function collectDotAiExperiment(
  protocol: DotAiExperimentProtocol,
  options: DotAiCollectionOptions = {}
): Promise<DotAiCollectionResult> {
  validateProtocol(protocol);
  const { mode, timeoutMs } = validateCollectionOptions(options);

  if (mode === "collect" && options.authorizeRequests !== true) {
    throw new RangeError(
      "Explicit authorization required for T23 model collection"
    );
  }
  if (mode === "collect" && !options.provider) {
    throw new RangeError(
      "T23 collect mode requires an injected provider callback"
    );
  }

  const samples: DotAiCollectedSample[] = [];
  const responses = new Map<string, string>();
  let attempted = 0;
  let received = 0;
  let failed = 0;
  let stopped = mode === "dry-run" || options.signal?.aborted === true;

  for (const task of protocol.tasks) {
    if (stopped || options.signal?.aborted) {
      samples.push(sample(task, "skipped"));
      stopped = true;
      continue;
    }

    // This non-null assertion is safe after the explicit collect-mode guard.
    const provider = options.provider!;
    attempted++;
    const result = await collectSingle(
      task, provider, timeoutMs, options.signal
    );

    samples.push(sample(task, result.status));
    if (result.status === "received") {
      received++;
      responses.set(task.sampleId, result.text);
    } else {
      failed++;
    }
    if (result.status === "timed-out" || result.status === "cancelled" ||
        options.signal?.aborted) {
      stopped = true;
    }
  }

  const collection: DotAiCollectionResult = {
    schemaVersion: "dot-ai-collection-v1",
    benchmarkVersion: protocol.benchmarkVersion,
    model: protocol.model,
    runId: protocol.runId,
    mode,
    planned: protocol.plannedRequests,
    attempted,
    received,
    failed,
    skipped: protocol.plannedRequests - attempted,
    samples,
  };

  responseStore.set(collection, responses);
  return collection;
}

/**
 * Intentionally retrieve exactly one raw provider response for T23-C.
 * This is unavailable in serialized metadata, and no copy is persisted.
 */
export function getDotAiCollectedResponse(
  collection: DotAiCollectionResult,
  sampleId: string
): string | undefined {
  if (typeof sampleId !== "string") return undefined;
  return responseStore.get(collection)?.get(sampleId);
}
