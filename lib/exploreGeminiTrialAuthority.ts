import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";

/**
 * E4-B3C-F RED ONLY: OFFLINE authority + durable-ledger interface contracts.
 * All identities, provider reviews, time and ledger callbacks are synthetic.
 * No credential, provider access, database implementation or dispatch.
 */
export interface GeminiTrialAuthorityAttestationV1 {
  readonly reviewerSessionDigest: string; // Synthetic opaque digest, not authentication.
  readonly providerProjectBindingDigest: string; // Synthetic project hash, not Google ID.
  readonly reviewedRequestDigest: string;
  readonly model: string;
  readonly adultPrivateDeveloperAttested: boolean;
  readonly authenticatedSessionAttested: boolean;
  readonly providerProjectManuallyReviewed: boolean;
  readonly actualModelAccessManuallyReviewed: boolean;
  readonly quotaManuallyReviewed: boolean;
  readonly termsForRegionReviewed: boolean;
  readonly billingAndSpendRiskReviewed: boolean;
  readonly nativeUsageAccountingReviewed: boolean;
  readonly nowEpochMs: number; // Injected TEST clock, NOT server time.
  readonly issuedAtEpochMs: number;
  readonly expiresAtEpochMs: number;
}

export type GeminiTrialAuthorityReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly providerProjectBindingDigest: null;
      readonly reviewerSessionDigest: null;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
    }
  | {
      readonly status: "authority-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly providerProjectBindingDigest: string;
      readonly reviewerSessionDigest: string;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
    };

export function reviewGeminiTrialAuthorityOffline(
  wire: GeminiNativeTrialWireReviewV1,
  attestation: GeminiTrialAuthorityAttestationV1,
): GeminiTrialAuthorityReviewV1 {
  void wire;
  void attestation;
  return {
    status: "blocked", reason: "E4_B3C_F_RED_NOT_IMPLEMENTED",
    requestDigest: null, providerProjectBindingDigest: null,
    reviewerSessionDigest: null, dispatchAllowed: false,
    realIdentityVerified: false,
  };
}

/**
 * A real implementation MUST provide crash-safe unique, atomic project-level
 * claim across all workers/restarts, with storage errors failing closed.
 * RED uses only injected test fakes, not a real persistent database.
 */
export interface GeminiTrialProjectLedgerV1 {
  claimProjectOnce(
    projectBindingDigest: string,
    requestDigest: string,
  ): Promise<boolean>;
}

export type GeminiTrialProjectClaimReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly dispatchAllowed: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "claimed-injected-ledger-offline";
      readonly providerProjectBindingDigest: string;
      readonly requestDigest: string;
      readonly dispatchAllowed: false;
      readonly durableStorageVerified: false;
    };

export async function claimGeminiProjectForTrialOffline(
  review: GeminiTrialAuthorityReviewV1,
  ledger: GeminiTrialProjectLedgerV1,
): Promise<GeminiTrialProjectClaimReviewV1> {
  void review;
  void ledger;
  return {
    status: "blocked", reason: "E4_B3C_F_RED_NOT_IMPLEMENTED",
    dispatchAllowed: false, durableStorageVerified: false,
  };
}
