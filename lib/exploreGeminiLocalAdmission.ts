import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B3C-B RED ONLY. Inert, local, injected fake-dispatch admission contract.
 * No Gemini HTTP, real credentials, environment, Node route or browser wiring.
 */
export interface ExploreGeminiQuotaSnapshotV1 {
  readonly tier: "free";
  readonly requestsPerMinuteRemaining: number;
  readonly requestsPerDayRemaining: number;
  readonly inputTokensPerMinuteRemaining: number;
}

export interface ExploreGeminiLocalPolicyV1 {
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly maxRequestBytes: number;
  readonly timeoutMs: number;
}

export interface ExploreGeminiLocalUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface ExploreGeminiLocalDispatchResultV1 {
  readonly response: unknown;
  readonly usage: ExploreGeminiLocalUsageV1;
}

export type ExploreGeminiLocalDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal,
  allowedOutputTokens: number,
) => Promise<ExploreGeminiLocalDispatchResultV1>;

export interface ExploreGeminiLocalAdmissionOptionsV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly serverAuthorizedOneCall: boolean;
  readonly userReviewedOutboundContext: boolean;
  readonly model: string;
  readonly quota?: ExploreGeminiQuotaSnapshotV1;
  readonly policy?: ExploreGeminiLocalPolicyV1;
  readonly resolveLesson?: (lessonId: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreGeminiLocalDispatchV1;
}

export interface ExploreGeminiLocalReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly quotaChecked: boolean;
}

export interface ExploreGeminiLocalAdmissionV1 {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreGeminiLocalReceiptV1 | null;
}

export function createExploreGeminiLocalAdmission(
  options: ExploreGeminiLocalAdmissionOptionsV1,
): ExploreGeminiLocalAdmissionV1 {
  return {
    async handle(request: Request): Promise<Response> {
      void request;
      if (!options?.enabled || !options.isDevelopment) {
        return Response.json(
          { error: "Offline Gemini admission is disabled" },
          { status: 403, headers: {
            "Cache-Control": "no-store",
            "Vary": "Origin",
            "X-Content-Type-Options": "nosniff",
          } },
        );
      }
      throw new Error("E4-B3C-B RED placeholder: offline Gemini admission not implemented");
    },
    readPrivateReceipt(): ExploreGeminiLocalReceiptV1 | null {
      return null;
    },
  };
}
