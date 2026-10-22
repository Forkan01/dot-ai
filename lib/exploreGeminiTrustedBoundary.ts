import type { GeminiTrialAuthorityReviewV1 } from "@/lib/exploreGeminiTrialAuthority";

/**
 * E4-B3C-H RED ONLY: contracts for a future trusted server-side identity
 * verifier and atomic, durable, one-use project store.
 * Both adapters here are INJECTED MOCK INTERFACES, not implementations.
 * A fabricated verifier or in-memory store never establishes real trust.
 */

export interface GeminiVerifiedIdentityClaimsV1 {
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

export interface GeminiIdentityVerifierAdapterV1 {
  /** Future production adapter MUST verify signature and trusted issuer keys. */
  verifyAssertion(assertion: unknown): Promise<GeminiVerifiedIdentityClaimsV1 | null>;
}

export interface GeminiIdentityTrustPolicyV1 {
  readonly expectedIssuer: string;
  readonly expectedAudience: string;
  readonly authorizedSubjectDigest: string;
  readonly expectedNonceDigest: string;
  readonly nowEpochMs: number; // INJECTED TEST CLOCK. Not trusted server time.
}

export type GeminiTrustedIdentityReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly projectBindingDigest: null;
      readonly requestDigest: null;
      readonly subjectDigest: null;
      readonly nonceDigest: null;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
    }
  | {
      readonly status: "identity-adapter-reviewed-offline";
      readonly reason: null;
      readonly projectBindingDigest: string;
      readonly requestDigest: string;
      readonly subjectDigest: string;
      readonly nonceDigest: string;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
    };

export async function reviewGeminiTrustedIdentityBoundaryOffline(
  authority: GeminiTrialAuthorityReviewV1,
  assertion: unknown,
  verifier: GeminiIdentityVerifierAdapterV1,
  policy: GeminiIdentityTrustPolicyV1,
): Promise<GeminiTrustedIdentityReviewV1> {
  void authority;
  void assertion;
  void verifier;
  void policy;
  return {
    status: "blocked", reason: "E4_B3C_H_RED_NOT_IMPLEMENTED",
    projectBindingDigest: null, requestDigest: null,
    subjectDigest: null, nonceDigest: null,
    dispatchAllowed: false, realIdentityVerified: false,
  };
}

export interface GeminiProjectClaimInputV1 {
  readonly projectBindingDigest: string;
  readonly requestDigest: string;
  readonly subjectDigest: string;
  readonly nonceDigest: string;
}

export interface GeminiAtomicProjectStoreAdapterV1 {
  /**
   * Production implementation MUST use one crash-safe, unique, atomic project
   * key enforced by its durable backing store across workers and restarts.
   * Returning a success from a test fake is NOT proof of this property.
   */
  claimProjectOnce(input: GeminiProjectClaimInputV1):
    Promise<"claimed" | "already-claimed" | "uncertain">;
}

export type GeminiDurableClaimReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "claimed-injected-atomic-store-offline";
      readonly projectBindingDigest: string;
      readonly requestDigest: string;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

export async function claimGeminiDurableProjectBoundaryOffline(
  review: GeminiTrustedIdentityReviewV1,
  store: GeminiAtomicProjectStoreAdapterV1,
): Promise<GeminiDurableClaimReviewV1> {
  void review;
  void store;
  return {
    status: "blocked", reason: "E4_B3C_H_RED_NOT_IMPLEMENTED",
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
}
