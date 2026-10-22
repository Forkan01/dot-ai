import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import {
  prepareGeminiRestrictedTransportPlanOffline,
  reviewGeminiRestrictedTransportReceiptOffline,
  type GeminiRestrictedTransportPolicyV1,
  type GeminiRestrictedTransportSimulatedOutcomeV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import {
  reviewGeminiTrustedAdmissionEvidenceOffline,
  claimGeminiTrustedAdmissionOnceOffline,
  type GeminiAdmissionMockSessionV1,
  type GeminiAdmissionMockPolicyV1,
  type GeminiAdmissionOneUseStoreV1,
} from "@/lib/exploreGeminiTrustedAdmission";

/**
 * E4-B3C-K OFFLINE GREEN: composed, synthetic-only E/H/I/J journey.
 * This does not implement provider transport, verified identity, real
 * project claim durability, server authorization or billable dispatch.
 * All earlier E–J modules remain exactly as previously accepted.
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
 * Compose already-accepted offline I and J validators in a fail-closed chain.
 *
 * Staging deliberately consumes a caller-provided fake one-use claim BEFORE
 * assessing the synthetic provider-shaped response, without retries/refunds.
 * Every result remains incapable of authorizing a real provider operation.
 */
export async function runGeminiOfflineJourney(
  input: GeminiOfflineJourneyInputV1,
  mockStore: GeminiAdmissionOneUseStoreV1,
): Promise<GeminiOfflineJourneyReviewV1> {
  try {
    // The root packet is also untrusted, despite its TypeScript interface.
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return deniedJourney("OFFLINE_K_INPUT_INVALID");
    }
    const root = input as unknown as Record<string, unknown>;
    const expected = [
      "wire", "identity", "projectClaim", "transportPolicy",
      "session", "admissionPolicy", "simulatedOutcome",
    ] as const;
    if (Object.keys(root).length !== expected.length ||
        !expected.every(key => Object.hasOwn(root, key))) {
      return deniedJourney("OFFLINE_K_INPUT_SHAPE_INVALID");
    }

    // Step I: derive a strictly bounded transport plan WITHOUT transporting.
    const plan = prepareGeminiRestrictedTransportPlanOffline({
      wire: input.wire,
      identity: input.identity,
      projectClaim: input.projectClaim,
      policy: input.transportPolicy,
    });
    if (plan.status !== "restricted-transport-plan-reviewed-offline" ||
        plan.synthetic !== true || plan.dispatchAllowed !== false ||
        plan.realIdentityVerified !== false ||
        plan.durableStorageVerified !== false) {
      return deniedJourney("OFFLINE_K_PLAN_DENIED");
    }

    // Step J: correlate I/H request, project, mock identity and fixture time.
    const admission = reviewGeminiTrustedAdmissionEvidenceOffline({
      plan,
      identity: input.identity,
      projectClaim: input.projectClaim,
      session: input.session,
      policy: input.admissionPolicy,
    });
    if (admission.status !== "admission-evidence-reviewed-offline" ||
        admission.synthetic !== true || admission.dispatchAllowed !== false ||
        admission.realIdentityVerified !== false ||
        admission.durableStorageVerified !== false ||
        admission.requestDigest !== plan.requestDigest ||
        admission.projectBindingDigest !== plan.projectBindingDigest) {
      return deniedJourney("OFFLINE_K_ADMISSION_DENIED");
    }

    // Exactly one injected mock claim; the store alone simulates atomicity.
    const claim = await claimGeminiTrustedAdmissionOnceOffline(admission, mockStore);
    if (claim.status !== "claimed-injected-store-offline" ||
        claim.synthetic !== true || claim.dispatchAllowed !== false ||
        claim.realIdentityVerified !== false ||
        claim.durableStorageVerified !== false ||
        claim.projectBindingDigest !== plan.projectBindingDigest ||
        claim.requestDigest !== plan.requestDigest ||
        claim.admissionBindingDigest !== admission.admissionBindingDigest) {
      return deniedJourney("OFFLINE_K_MOCK_CLAIM_DENIED");
    }

    // The HTTP-like outcome and response are caller-injected fakes ONLY.
    const receipt = reviewGeminiRestrictedTransportReceiptOffline({
      plan,
      wire: input.wire,
      simulatedOutcome: input.simulatedOutcome,
    });
    if (receipt.status !== "restricted-transport-receipt-reviewed-offline" ||
        receipt.synthetic !== true || receipt.dispatchAllowed !== false ||
        receipt.providerVerified !== false ||
        receipt.requestDigest !== plan.requestDigest ||
        receipt.projectBindingDigest !== plan.projectBindingDigest) {
      return deniedJourney("OFFLINE_K_SYNTHETIC_RECEIPT_DENIED");
    }

    return {
      status: "offline-journey-completed",
      reason: null,
      requestDigest: plan.requestDigest,
      projectBindingDigest: plan.projectBindingDigest,
      admissionBindingDigest: admission.admissionBindingDigest,
      inputTokens: receipt.inputTokens,
      outputTokens: receipt.outputTokens,
      thoughtTokens: receipt.thoughtTokens,
      cachedTokens: receipt.cachedTokens,
      totalTokens: receipt.totalTokens,
      synthetic: true,
      dispatchAllowed: false,
      realIdentityVerified: false,
      durableStorageVerified: false,
      providerVerified: false,
    };
  } catch {
    // No sensitive exception data can escape the synthetic journey.
    return deniedJourney("OFFLINE_K_JOURNEY_UNAVAILABLE");
  }
}

/** Uniform redacted blocked receipt with no private data or token counts. */
function deniedJourney(reason: string): GeminiOfflineJourneyReviewV1 {
  return {
    status: "blocked",
    reason,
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
