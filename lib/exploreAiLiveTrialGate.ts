import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B3B RED-only in-memory contract. No route, provider HTTP client,
 * real secret, environment variable, SDK or globally available network.
 */
export interface ExploreAiLiveTrialUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface ExploreAiLiveTrialDispatchResultV1 {
  readonly response: unknown;
  readonly usage: ExploreAiLiveTrialUsageV1;
}

export type ExploreAiLiveTrialDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal
) => Promise<ExploreAiLiveTrialDispatchResultV1>;

export interface ExploreAiLiveTrialPolicyV1 {
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly maxCostMicroUsd: number;
  readonly inputPriceMicroUsdPerMillion: number;
  readonly outputPriceMicroUsdPerMillion: number;
  readonly timeoutMs: number;
}

export interface ExploreAiLiveTrialDependenciesV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly authorizedForOneCall: boolean;
  readonly providerHardLimitConfirmed: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly policy?: ExploreAiLiveTrialPolicyV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreAiLiveTrialDispatchV1;
}

export interface ExploreAiLiveTrialPrivateReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly estimatedCostMicroUsd: number | null;
}

export interface ExploreAiLiveTrialGateV1 {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreAiLiveTrialPrivateReceiptV1 | null;
}

/**
 * An intentionally incomplete fail-closed RED placeholder.
 * GREEN handling is not authorized yet. Never dispatch even a fake request.
 */
export function createExploreAiLiveTrialGate(
  dependencies: ExploreAiLiveTrialDependenciesV1
): ExploreAiLiveTrialGateV1 {
  return {
    async handle(request: Request): Promise<Response> {
      void request;
      if (!dependencies?.enabled || !dependencies.isDevelopment) {
        return Response.json(
          { error: "Live Explore trial is disabled" },
          { status: 403, headers: {
            "Cache-Control": "no-store",
            "Vary": "Origin",
            "X-Content-Type-Options": "nosniff",
          } }
        );
      }
      throw new Error("E4-B3B RED placeholder: live trial safeguards are not implemented");
    },
    readPrivateReceipt(): ExploreAiLiveTrialPrivateReceiptV1 | null {
      return null;
    },
  };
}
