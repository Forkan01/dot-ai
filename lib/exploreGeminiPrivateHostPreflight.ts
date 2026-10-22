import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { previewRestrictedGeminiSingleTrialOffline } from "@/lib/exploreGeminiSingleTrialAdapter";
import {
  describeGeminiCredentialBoundaryOffline,
  reviewGeminiLocalTrialPreparationOffline,
} from "@/lib/exploreGeminiLocalTrialSafeguards";
import { inspectGeminiLocalAttemptOffline } from "@/lib/exploreGeminiPersistentLocalLedger";

/**
 * E4-B3C-S — offline-only composition seam for a future private trial host.
 *
 * The public caller can supply a synthetic wire, fake project digest and
 * test ledger path. They are NOT trusted authority or a pinned Google project.
 * No caller-controlled input can enable network, key access or dispatch.
 * No persistent state is written by this module.
 */
export interface GeminiPrivateHostPreflightInputV1 {
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly projectBindingDigest: string;
  readonly expectedOsUsername: string;
  readonly nowEpochMs: number;
  readonly stateDirectory: string;
}

export type GeminiPrivateHostPreflightV1 = {
  readonly status: "offline-preflight-reviewed" | "offline-preflight-blocked";
  readonly reason: string | null;
  readonly requestReviewedOffline: boolean;
  readonly localAccountLabelMatched: boolean;
  readonly localLedgerStatus:
    "available-offline" | "consumed-offline" | "blocked" | "not-inspected";
  readonly localLedgerReason: string | null;
  readonly credentialPolicy: "do-not-load";
  readonly realDeveloperAuthenticated: false;
  readonly windowsAclVerified: false;
  readonly verifiedGoogleProject: false;
  readonly verifiedBillingCeiling: false;
  readonly liveConsentVerified: false;
  readonly globalOneUseVerified: false;
  readonly credentialLoaded: false;
  readonly keyReadAllowed: false;
  readonly networkRequests: 0;
  readonly providerVerified: false;
  readonly dispatchAllowed: false;
};

function blocked(
  reason: string,
  requestReviewedOffline = false,
  localAccountLabelMatched = false,
  localLedgerStatus: GeminiPrivateHostPreflightV1["localLedgerStatus"] =
    "not-inspected",
  localLedgerReason: string | null = null,
): GeminiPrivateHostPreflightV1 {
  return {
    status: "offline-preflight-blocked", reason, requestReviewedOffline,
    localAccountLabelMatched, localLedgerStatus, localLedgerReason,
    credentialPolicy: "do-not-load",
    realDeveloperAuthenticated: false, windowsAclVerified: false,
    verifiedGoogleProject: false, verifiedBillingCeiling: false,
    liveConsentVerified: false, globalOneUseVerified: false,
    credentialLoaded: false, keyReadAllowed: false,
    networkRequests: 0, providerVerified: false, dispatchAllowed: false,
  };
}

/**
 * Runs N preview => O offline account-label check => R READ-ONLY ledger
 * inspection. Even a positive rehearsal result proves no real authorization.
 * Persistent R reservation is intentionally NEVER invoked.
 */
export function reviewGeminiPrivateHostPreflightOffline(
  input: GeminiPrivateHostPreflightInputV1,
): GeminiPrivateHostPreflightV1 {
  try {
    if (input === null || typeof input !== "object" ||
      Array.isArray(input)) return blocked("S_HOST_INPUT_INVALID");
    const proto: unknown = Object.getPrototypeOf(input);
    if (proto !== Object.prototype && proto !== null) {
      return blocked("S_HOST_INPUT_INVALID");
    }
    const descriptors = Object.getOwnPropertyDescriptors(input);
    const keys = ["wire", "projectBindingDigest", "expectedOsUsername",
      "nowEpochMs", "stateDirectory"];
    if (Object.keys(descriptors).length !== keys.length ||
      !keys.every(key => Object.hasOwn(descriptors, key) &&
        Object.hasOwn(descriptors[key], "value"))) {
      return blocked("S_HOST_INPUT_INVALID");
    }
    const wire: unknown = descriptors.wire.value;
    const project: unknown = descriptors.projectBindingDigest.value;
    const username: unknown = descriptors.expectedOsUsername.value;
    const when: unknown = descriptors.nowEpochMs.value;
    const root: unknown = descriptors.stateDirectory.value;
    if (typeof project !== "string" || typeof username !== "string" ||
      typeof when !== "number" || !Number.isSafeInteger(when) ||
      when < 1000 || when > Number.MAX_SAFE_INTEGER - 30_000 ||
      typeof root !== "string") return blocked("S_HOST_INPUT_INVALID");

    const preview = previewRestrictedGeminiSingleTrialOffline(
      wire as GeminiNativeTrialWireReviewV1,
    );
    if (preview.status !== "single-trial-preview-offline" ||
      preview.dispatchAllowed !== false || preview.synthetic !== true) {
      return blocked("S_N_PREVIEW_DENIED");
    }
    const prep = reviewGeminiLocalTrialPreparationOffline({
      preview,
      projectBindingDigest: project,
      expectedOsUsername: username,
      requestedAtEpochMs: when - 1000,
      expiresAtEpochMs: when + 30_000,
      nowEpochMs: when,
      acknowledgement: "offline-preparation-only",
      credentialPolicy: "do-not-load",
      maxRequests: 1,
    });
    if (prep.status !== "local-intent-reviewed-offline" ||
      prep.dispatchAllowed !== false ||
      prep.realDeveloperAuthenticated !== false ||
      prep.liveConsentVerified !== false) {
      return blocked("S_O_OPERATOR_OR_POLICY_DENIED", true);
    }
    const credential = describeGeminiCredentialBoundaryOffline();
    if (credential.credentialLoaded !== false ||
      credential.keyReadAllowed !== false ||
      credential.dispatchAllowed !== false) {
      return blocked("S_CREDENTIAL_BOUNDARY_DENIED", true, true);
    }
    const ledger = inspectGeminiLocalAttemptOffline({
      projectBindingDigest: project,
      requestDigest: prep.requestDigest,
    }, root);
    if (ledger.status !== "available-offline" ||
      ledger.dispatchAllowed !== false ||
      ledger.operatorAuthenticated !== false ||
      ledger.globalOneUseVerified !== false) {
      return blocked(
        ledger.status === "consumed-offline" ?
          "S_LOCAL_ATTEMPT_ALREADY_SPENT" : "S_LEDGER_UNAVAILABLE",
        true, true, ledger.status, ledger.reason,
      );
    }
    return {
      status: "offline-preflight-reviewed", reason: null,
      requestReviewedOffline: true, localAccountLabelMatched: true,
      localLedgerStatus: "available-offline", localLedgerReason: null,
      credentialPolicy: "do-not-load",
      realDeveloperAuthenticated: false, windowsAclVerified: false,
      verifiedGoogleProject: false, verifiedBillingCeiling: false,
      liveConsentVerified: false, globalOneUseVerified: false,
      credentialLoaded: false, keyReadAllowed: false,
      networkRequests: 0, providerVerified: false, dispatchAllowed: false,
    };
  } catch {
    // Never return exception text: input may contain sensitive strings.
    return blocked("S_HOST_REVIEW_UNAVAILABLE");
  }
}
