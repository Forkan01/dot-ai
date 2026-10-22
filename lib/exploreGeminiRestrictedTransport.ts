import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

/**
 * E4-B3C-I RED ONLY. Pure synthetic transport-plan/receipt contracts.
 *
 * NO HTTP CLIENT, NO URL, NO credentials, NO request dispatch, NO callback
 * receiving request body bytes. An offline plan is NOT live authorization.
 */
export interface GeminiRestrictedTransportPolicyV1 {
  readonly route: "interactions-v1";
  readonly timeoutMs: number;
  readonly maxAttempts: 1;
  readonly allowStreaming: false;
  readonly allowTools: false;
  readonly allowStorage: false;
  readonly allowBackground: false;
}

export interface GeminiRestrictedTransportPlanInputV1 {
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly identity: GeminiTrustedIdentityReviewV1;
  readonly projectClaim: GeminiDurableClaimReviewV1;
  readonly policy: GeminiRestrictedTransportPolicyV1;
}

export type GeminiRestrictedTransportPlanV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectBindingDigest: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "restricted-transport-plan-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly route: "interactions-v1";
      readonly timeoutMs: number;
      readonly maxAttempts: 1;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

export interface GeminiRestrictedTransportSimulatedOutcomeV1 {
  readonly httpStatus: number;
  readonly timedOut: boolean;
  readonly transportError: boolean;
  readonly responseFixture: unknown; // Injected mock ONLY, not provider data.
}

export interface GeminiRestrictedTransportReceiptInputV1 {
  readonly plan: GeminiRestrictedTransportPlanV1;
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly simulatedOutcome: GeminiRestrictedTransportSimulatedOutcomeV1;
}

export type GeminiRestrictedTransportReceiptV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "restricted-transport-receipt-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

export function prepareGeminiRestrictedTransportPlanOffline(
  input: GeminiRestrictedTransportPlanInputV1,
): GeminiRestrictedTransportPlanV1 {
  void input;
  return {
    status: "blocked", reason: "E4_B3C_I_RED_PLAN_NOT_IMPLEMENTED",
    requestDigest: null, projectBindingDigest: null,
    synthetic: true, dispatchAllowed: false,
    realIdentityVerified: false, durableStorageVerified: false,
  };
}

export function reviewGeminiRestrictedTransportReceiptOffline(
  input: GeminiRestrictedTransportReceiptInputV1,
): GeminiRestrictedTransportReceiptV1 {
  void input;
  return {
    status: "blocked", reason: "E4_B3C_I_RED_RECEIPT_NOT_IMPLEMENTED",
    requestDigest: null, synthetic: true,
    providerVerified: false, dispatchAllowed: false,
  };
}
