import type { GeminiLiveReviewResultV1 } from "@/lib/exploreGeminiLiveReadiness";
import type {
  GeminiTrialPreflightResultV1,
  GeminiProjectTrialReservationV1,
} from "@/lib/exploreGeminiTrialPreflight";

/**
 * E4-B3C-E RED ONLY — native wire and synthetic response review contracts.
 * This module does not send HTTP, access secrets, trust external project
 * claims, configure a server route or authorize any live Gemini request.
 */
export interface GeminiNativeTrialWireReviewInputV1 {
  readonly preview: GeminiLiveReviewResultV1;
  readonly preflight: GeminiTrialPreflightResultV1;
  readonly claim: GeminiProjectTrialReservationV1;
}

export type GeminiNativeTrialWireReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly bodyJson: null;
      readonly requestDigest: null;
      readonly projectAlias: null;
      readonly dispatchAllowed: false;
      readonly liveTransportEnabled: false;
    }
  | {
      readonly status: "native-wire-reviewed-offline";
      readonly reason: null;
      readonly bodyJson: string; // Review locally; never print to shared logs.
      readonly requestDigest: string;
      readonly projectAlias: string;
      readonly dispatchAllowed: false;
      readonly liveTransportEnabled: false;
    };

/**
 * Future GREEN may inspect only the existing C/D offline approved artifacts.
 * Success is a *local serialized packet*, never permission to send it.
 */
export function prepareGeminiNativeTrialWireReview(
  input: GeminiNativeTrialWireReviewInputV1,
): GeminiNativeTrialWireReviewV1 {
  void input;
  return {
    status: "blocked", reason: "E4_B3C_E_RED_NOT_IMPLEMENTED",
    bodyJson: null, requestDigest: null, projectAlias: null,
    dispatchAllowed: false, liveTransportEnabled: false,
  };
}

export type GeminiSyntheticTrialReceiptV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "synthetic-receipt-validated";
      readonly reason: null;
      readonly requestDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

/**
 * A successful future GREEN receipt checks a TEST FIXTURE only.
 * It does not authenticate Google, report real usage or store user output.
 */
export function validateGeminiSyntheticTrialReceipt(
  review: GeminiNativeTrialWireReviewV1,
  rawFixture: unknown,
): GeminiSyntheticTrialReceiptV1 {
  void review;
  void rawFixture;
  return {
    status: "blocked", reason: "E4_B3C_E_RED_NOT_IMPLEMENTED",
    requestDigest: null, synthetic: true,
    providerVerified: false, dispatchAllowed: false,
  };
}
