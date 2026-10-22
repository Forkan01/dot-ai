import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import type {
  GeminiRestrictedTransportPolicyV1,
  GeminiRestrictedTransportSimulatedOutcomeV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiAdmissionMockSessionV1,
  GeminiAdmissionMockPolicyV1,
  GeminiAdmissionOneUseStoreV1,
} from "@/lib/exploreGeminiTrustedAdmission";

/**
 * E4-B3C-K RED: inert contract for a single purely offline end-to-end
 * Gemini-shaped lesson journey. This is NOT an HTTP or provider adapter.
 * No frozen E–J module is modified or invoked by this RED placeholder.
 */
export interface GeminiOfflineJourneyInputV1 {
  /** Caller-injected, already-synthetic E-stage request body; not a UI request. */
  readonly wire: GeminiNativeTrialWireReviewV1;
  /** H-stage mock results, NOT authenticated identity or real durability. */
  readonly identity: GeminiTrustedIdentityReviewV1;
  readonly projectClaim: GeminiDurableClaimReviewV1;
  /** I-stage offline-only one-attempt policy. */
  readonly transportPolicy: GeminiRestrictedTransportPolicyV1;
  /** J-stage mock session and policy; neither is server-trusted. */
  readonly session: GeminiAdmissionMockSessionV1;
  readonly admissionPolicy: GeminiAdmissionMockPolicyV1;
  /** Caller-injected fake HTTP status and Gemini-shaped response. */
  readonly simulatedOutcome: GeminiRestrictedTransportSimulatedOutcomeV1;
}

export type GeminiOfflineJourneyReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectBindingDigest: null;
      readonly admissionBindingDigest: null;
      readonly inputTokens: null;
      readonly outputTokens: null;
      readonly thoughtTokens: null;
      readonly cachedTokens: null;
      readonly totalTokens: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
      readonly providerVerified: false;
    }
  | {
      readonly status: "offline-journey-completed";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly admissionBindingDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
      readonly providerVerified: false;
    };

/**
 * RED-only: no stage invocation, fake store calls, transport, retry,
 * credentials or logging. Every return is fail-closed until a separate
 * user-approved OFFLINE GREEN implementation.
 */
export async function runGeminiOfflineJourney(
  _input: GeminiOfflineJourneyInputV1,
  _mockStore: GeminiAdmissionOneUseStoreV1,
): Promise<GeminiOfflineJourneyReviewV1> {
  void _input;
  void _mockStore;
  return {
    status: "blocked",
    reason: "E4_B3C_K_RED_JOURNEY_NOT_IMPLEMENTED",
    requestDigest: null,
    projectBindingDigest: null,
    admissionBindingDigest: null,
    inputTokens: null,
    outputTokens: null,
    thoughtTokens: null,
    cachedTokens: null,
    totalTokens: null,
    synthetic: true,
    dispatchAllowed: false,
    realIdentityVerified: false,
    durableStorageVerified: false,
    providerVerified: false,
  };
}
