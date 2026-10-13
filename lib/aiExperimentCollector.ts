import type {
  DotAiExperimentProtocol,
  DotAiExperimentTask,
} from "@/lib/aiExperimentProtocol";

/**
 * T23-B — provider-independent controlled response collection.
 *
 * No built-in provider or API key exists here. The default is dry-run.
 * Injecting a provider callback is not sufficient to trigger any requests:
 * collection mode also requires an explicit authorization flag.
 * Responses are private, in-memory data for T23-C scoring, never exported
 * implicitly in the collection metadata.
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
  /** Exact opt-in needed before invoking an injected model provider. */
  readonly authorizeRequests?: boolean;
  /** Each request: 1..60000 ms. */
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

/**
 * RED: collect in a strict sequential loop with zero implicit network access.
 * Stop after cancellation or timeout, even if a provider ignores abort.
 */
export async function collectDotAiExperiment(
  _protocol: DotAiExperimentProtocol,
  _options: DotAiCollectionOptions = {}
): Promise<DotAiCollectionResult> {
  throw new Error("T23-B RED: implement controlled model collection");
}

/**
 * RED: deliberate access to a received response for T23-C scoring. Raw
 * model text must not appear when JSON.stringify is used on collection data.
 */
export function getDotAiCollectedResponse(
  _collection: DotAiCollectionResult,
  _sampleId: string
): string | undefined {
  throw new Error("T23-B RED: implement private response access");
}
