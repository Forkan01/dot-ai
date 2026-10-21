import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";

/**
 * E4-B3C-C RED ONLY — inert contract scaffold for offline live-readiness tests.
 * This file cannot send a request, read a credential or authorize a live trial.
 * Its two functions intentionally fail closed until separately approved GREEN.
 */
export interface GeminiDeveloperAccountReviewV1 {
  readonly manuallyReviewedAiStudio: boolean;
  readonly model: string;
  readonly tier: "unknown" | "free" | "paid";
  readonly remainingRequestsPerMinute: number;
  readonly remainingRequestsPerDay: number;
  readonly remainingInputTokensPerMinute: number;
  readonly billingReviewed: boolean;
  readonly termsReviewed: boolean;
  readonly dataUseReviewed: boolean;
  readonly adultDeveloperOnly: boolean;
  readonly publicEeaClient: boolean;
  readonly mayReachUnder18: boolean;
}

export interface GeminiLiveReviewOptionsV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly model: string;
  readonly account: GeminiDeveloperAccountReviewV1 | null;
  readonly countedInputTokens: number;
  readonly maxInputTokens: number;
  readonly maxNativeOutputTokens: number;
}

export type GeminiLiveReviewResultV1 =
  | {
      readonly status: "blocked";
      readonly blockers: readonly string[];
      readonly requestBody: null;
      readonly requestDigest: null;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "reviewable";
      readonly blockers: readonly [];
      readonly requestBody: Record<string, unknown>;
      readonly requestDigest: string;
      readonly dispatchAllowed: false;
    };

/** Future success means reviewable OFFLINE only, never permission to transmit. */
export function prepareGeminiLiveTrialReview(
  _payload: ExploreAiMockProviderPayloadV1,
  _options: GeminiLiveReviewOptionsV1,
): GeminiLiveReviewResultV1 {
  // RED-only placeholders deliberately ignore inputs; preserve signatures.
  void _payload;
  void _options;
  return {
    status: "blocked",
    blockers: ["E4_B3C_C_RED_NOT_IMPLEMENTED"],
    requestBody: null,
    requestDigest: null,
    dispatchAllowed: false,
  };
}

export interface GeminiAtomicOneShotLedgerV1 {
  /**
   * An eventual production implementation MUST provide durable atomic
   * compare-and-consume semantics across process restarts/workers.
   * Test fakes cannot establish real durability.
   */
  consumeOnce(digest: string): Promise<boolean>;
}

export interface GeminiLiveApprovalReviewV1 {
  readonly developerExplicitOnePotentialCallConsent: boolean;
  readonly reviewedRequestDigest: string;
  readonly nowEpochMs: number;
  readonly expiresAtEpochMs: number;
}

export type GeminiOfflineReservationV1 =
  | { readonly status: "blocked"; readonly reason: string; readonly dispatchAllowed: false }
  | { readonly status: "reserved-offline"; readonly digest: string; readonly dispatchAllowed: false };

/**
 * RED only. Even a future "reserved-offline" response must NOT dispatch.
 * An actual provider call requires fresh, separate explicit permission.
 */
export async function reserveGeminiTrialOffline(
  _preview: GeminiLiveReviewResultV1,
  _approval: GeminiLiveApprovalReviewV1,
  _ledger: GeminiAtomicOneShotLedgerV1,
): Promise<GeminiOfflineReservationV1> {
  // No persisted claim or dispatch is performed by this inert RED scaffold.
  void _preview;
  void _approval;
  void _ledger;
  return { status: "blocked", reason: "E4_B3C_C_RED_NOT_IMPLEMENTED", dispatchAllowed: false };
}
