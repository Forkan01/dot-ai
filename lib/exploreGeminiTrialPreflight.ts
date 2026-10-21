import type { GeminiLiveReviewResultV1 } from "@/lib/exploreGeminiLiveReadiness";

/**
 * E4-B3C-D RED ONLY — offline design contract, NOT account verification.
 * Manual evidence is a TEST FIXTURE / developer attestation, never Google data.
 * No provider client, API key, clock, persistent storage or network connection.
 */
export interface GeminiManualTrialEvidenceV1 {
  readonly projectAlias: string; // Synthetic label; NOT an actual Google project ID.
  readonly model: string;
  readonly tier: "unknown" | "free" | "paid";
  readonly aiStudioReviewed: boolean;
  readonly modelAccessReviewed: boolean;
  readonly quotaReviewed: boolean;
  readonly rpmRemaining: number;
  readonly rpdRemaining: number;
  readonly tpmRemaining: number;
  readonly currentPricingReviewed: boolean;
  readonly billingReviewed: boolean;
  readonly projectSpendControlsReviewed: boolean;
  readonly dataUseReviewed: boolean;
  readonly termsReviewed: boolean;
  readonly nativeSchemaReviewed: boolean;
  readonly nativeTokenCapReviewed: boolean;
  readonly adultDeveloperOnly: boolean;
  readonly publicClient: boolean;
  readonly mayReachMinors: boolean;
  readonly observedAtEpochMs: number;
}

export interface GeminiTrialPreflightOptionsV1 {
  readonly preview: GeminiLiveReviewResultV1;
  readonly evidence: GeminiManualTrialEvidenceV1 | null;
  readonly nowEpochMs: number; // Injected TEST time, not a trusted server clock.
  readonly trustedInputTokens: number;
  readonly estimatedMaximumChargeMicros: number; // Illustrative, NOT price verification.
  readonly explicitlyAcceptedChargeCeilingMicros: number;
}

export type GeminiTrialPreflightResultV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectAlias: null;
      readonly dispatchAllowed: false;
      readonly providerVerified: false;
    }
  | {
      readonly status: "checklist-ready-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectAlias: string;
      readonly dispatchAllowed: false;
      readonly providerVerified: false;
    };

/** Intentionally returns blocked until independently approved OFFLINE GREEN. */
export function reviewGeminiTrialPreflight(
  input: GeminiTrialPreflightOptionsV1,
): GeminiTrialPreflightResultV1 {
  void input;
  return {
    status: "blocked", reason: "E4_B3C_D_RED_NOT_IMPLEMENTED",
    requestDigest: null, projectAlias: null,
    dispatchAllowed: false, providerVerified: false,
  };
}

export interface GeminiTrialConsentV1 {
  readonly reviewedRequestDigest: string;
  readonly adultDeveloperExplicitApproval: boolean;
  readonly confirmExactlyOnePotentialCall: boolean;
  readonly issuedAtEpochMs: number;
  readonly nowEpochMs: number; // Injected TEST clock, not trusted server time.
  readonly expiresAtEpochMs: number;
}

/**
 * A future GREEN implementation may only call this injected atomic contract.
 * No real durable ledger is implemented or configured by E4-B3C-D.
 */
export interface GeminiProjectTrialLedgerV1 {
  claimProjectOnce(projectAlias: string): Promise<boolean>;
}

export type GeminiProjectTrialReservationV1 =
  | { readonly status: "blocked"; readonly reason: string; readonly dispatchAllowed: false }
  | {
      readonly status: "claimed-offline";
      readonly projectAlias: string;
      readonly requestDigest: string;
      readonly dispatchAllowed: false;
    };

/** RED only. Never connects to HTTP, credentials, billing, or live dispatch. */
export async function claimGeminiTrialProjectOffline(
  preflight: GeminiTrialPreflightResultV1,
  consent: GeminiTrialConsentV1,
  ledger: GeminiProjectTrialLedgerV1,
): Promise<GeminiProjectTrialReservationV1> {
  void preflight;
  void consent;
  void ledger;
  return {
    status: "blocked", reason: "E4_B3C_D_RED_NOT_IMPLEMENTED",
    dispatchAllowed: false,
  };
}
