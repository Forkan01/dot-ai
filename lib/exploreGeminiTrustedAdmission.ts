import type {
  GeminiRestrictedTransportPlanV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

/**
 * E4-B3C-J RED: inert, offline-only admission readiness contracts.
 * Do not interpret caller-injected fixtures as authenticated identity,
 * a crash-safe one-shot claim, real quota, or permission for live dispatch.
 * GREEN behavior, if separately approved, MUST preserve false trust flags.
 */

export interface GeminiAdmissionMockSessionV1 {
  readonly verification: "injected-offline-only";
  readonly scope: "one-shot-local-gemini";
  readonly issuer: string;
  readonly audience: string;
  readonly subjectDigest: string;
  readonly sessionDigest: string;
  readonly nonceDigest: string;
  readonly projectBindingDigest: string;
  readonly requestDigest: string;
  readonly issuedAtEpochMs: number;
  readonly expiresAtEpochMs: number;
}

export interface GeminiAdmissionMockPolicyV1 {
  readonly expectedIssuer: string;
  readonly expectedAudience: string;
  readonly authorizedSubjectDigest: string;
  readonly expectedSessionDigest: string;
  readonly expectedNonceDigest: string;
  readonly nowEpochMs: number;
  readonly maxSessionAgeMs: number;
  readonly developerOnly: true;
  readonly requireLocalContext: true;
  readonly maxAttempts: 1;
}

export interface GeminiTrustedAdmissionEvidenceInputV1 {
  readonly plan: GeminiRestrictedTransportPlanV1;
  readonly identity: GeminiTrustedIdentityReviewV1;
  readonly projectClaim: GeminiDurableClaimReviewV1;
  readonly session: GeminiAdmissionMockSessionV1;
  readonly policy: GeminiAdmissionMockPolicyV1;
}

export type GeminiTrustedAdmissionEvidenceReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectBindingDigest: null;
      readonly admissionBindingDigest: null;
      readonly expiresAtEpochMs: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "admission-evidence-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly admissionBindingDigest: string;
      readonly expiresAtEpochMs: number;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

export interface GeminiAdmissionClaimKeyV1 {
  readonly projectBindingDigest: string;
  readonly requestDigest: string;
  readonly admissionBindingDigest: string;
}

export interface GeminiAdmissionOneUseStoreV1 {
  /**
   * Caller-injected mock only. A production store must enforce an atomic
   * UNIQUE project-wide key across processes and restarts; this module does not.
   */
  claimOnce(key: GeminiAdmissionClaimKeyV1):
    Promise<"claimed" | "duplicate" | "uncertain">;
}

export type GeminiAdmissionOneUseReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly projectBindingDigest: null;
      readonly requestDigest: null;
      readonly admissionBindingDigest: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "claimed-injected-store-offline";
      readonly reason: null;
      readonly projectBindingDigest: string;
      readonly requestDigest: string;
      readonly admissionBindingDigest: string;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

/** RED only. No trust root, verifier or dispatch is implemented. */
export function reviewGeminiTrustedAdmissionEvidenceOffline(
  _input: GeminiTrustedAdmissionEvidenceInputV1,
): GeminiTrustedAdmissionEvidenceReviewV1 {
  void _input;
  return {
    status: "blocked",
    reason: "E4_B3C_J_RED_ADMISSION_NOT_IMPLEMENTED",
    requestDigest: null,
    projectBindingDigest: null,
    admissionBindingDigest: null,
    expiresAtEpochMs: null,
    synthetic: true,
    dispatchAllowed: false,
    realIdentityVerified: false,
    durableStorageVerified: false,
  };
}

/** RED only. Never calls even a caller-supplied fake store adapter. */
export async function claimGeminiTrustedAdmissionOnceOffline(
  _review: GeminiTrustedAdmissionEvidenceReviewV1,
  _store: GeminiAdmissionOneUseStoreV1,
): Promise<GeminiAdmissionOneUseReviewV1> {
  void _review;
  void _store;
  return {
    status: "blocked",
    reason: "E4_B3C_J_RED_CLAIM_NOT_IMPLEMENTED",
    projectBindingDigest: null,
    requestDigest: null,
    admissionBindingDigest: null,
    synthetic: true,
    dispatchAllowed: false,
    realIdentityVerified: false,
    durableStorageVerified: false,
  };
}
