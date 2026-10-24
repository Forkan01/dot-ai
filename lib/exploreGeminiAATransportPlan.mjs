/**
 * E4-B3C-AA — non-secret, OFFLINE ONLY fixed Gemini native transport contract.
 *
 * This is a description of a future native-only REST request, not an HTTP
 * client and not an admission or execution grant. The existing W fixture
 * remains the only source of the accepted first-trial prompt/limits.
 */
import {
  reviewWOfflineFixture, wBuiltInFixture,
} from "./exploreGeminiWOfflinePreflight.mjs";

export const AA_MODEL = "gemini-3.5-flash-lite";
export const AA_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/" +
  "gemini-3.5-flash-lite:generateContent";

function gates(status, reason) {
  return {
    stage: "E4-B3C-AA", status, reason,
    offlineOnly: true,
    transportArmed: false,
    secretStoreAccessed: false,
    credentialForwardedToNode: false,
    credentialSentToProvider: false,
    projectOwnershipVerifiedByProvider: false,
    authKeyAcceptedByProvider: false,
    modelAcceptedByProvider: false,
    zeroBillableCostProven: false,
    operatorAuthenticated: false,
    realSendConsentVerified: false,
    oneUseAttemptReserved: false,
    localLedgerInitialized: false,
    providerRequests: 0,
    dispatchAllowed: false,
  };
}

export function aaTransportStatus() {
  return Object.freeze(gates(
    "disabled", "AA_REAL_TRANSPORT_NOT_ARMED_OR_AUTHORIZED"));
}

/**
 * Strictly permit the exact previously fixed W first-trial fixture.
 * Neither a key nor its header value is constructed or stored.
 */
export function aaTransportPreview(candidate = wBuiltInFixture()) {
  const reviewed = reviewWOfflineFixture(candidate);
  if (reviewed.status !== "offline-preview-only" ||
      !reviewed.proposal ||
      reviewed.proposal.model !== AA_MODEL ||
      reviewed.proposal.expectedRequestCount !== 1 ||
      reviewed.proposal.maxOutputTokensRequested > 128) {
    return Object.freeze(gates("blocked", "AA_W_FIXTURE_REJECTED"));
  }

  const body = structuredClone(reviewed.proposal.requestBody);
  // The REST shape for Gemini models.generateContent follows the W
  // preflight envelope; there is no tool, image, file, client prompt,
  // URL query key, per-call model or endpoint override.
  const plan = {
    endpoint: AA_ENDPOINT,
    method: "POST",
    credentialHeaderNameOnly: "x-goog-api-key",
    credentialHeaderValueIncluded: false,
    contentType: "application/json",
    model: AA_MODEL,
    body,
    networkTimeoutMs: 15000,
    redirectsAllowed: false,
    retriesAllowed: false,
    automaticFallbackAllowed: false,
    maximumIntendedProviderRequests: 1,
    nativeOnlySecretBoundary: true,
    maximumOutputTokens: 128,
  };
  return Object.freeze({
    ...gates("offline-preview", "AA_PREVIEW_ONLY_NOT_LIVE_CONSENT"),
    plan: Object.freeze(plan),
  });
}

/**
 * Validate only a test-local synthetic response. Real text and credentials
 * must never be passed into AA's offline CLI.
 */
export function aaReviewSyntheticProviderReceipt(candidate) {
  if (candidate === null || typeof candidate !== "object" ||
      Array.isArray(candidate)) {
    return Object.freeze(gates("blocked", "AA_SYNTHETIC_RECEIPT_INVALID"));
  }
  try {
    const p = Object.getOwnPropertyDescriptors(candidate);
    const names = ["source", "statusCode", "candidateText", "requestCount"];
    if (Object.getPrototypeOf(candidate) !== Object.prototype ||
        Object.keys(p).length !== names.length ||
        !names.every(k => Object.hasOwn(p, k) &&
          Object.hasOwn(p[k], "value"))) {
      return Object.freeze(gates("blocked", "AA_SYNTHETIC_RECEIPT_INVALID"));
    }
    const { source, statusCode, candidateText, requestCount } = candidate;
    if (source !== "AA_SYNTHETIC_FIXED_FIXTURE" ||
        statusCode !== 200 ||
        candidateText !==
          "Plants use light, water and carbon dioxide to produce sugar." ||
        requestCount !== 1) {
      return Object.freeze(gates("blocked", "AA_SYNTHETIC_RECEIPT_INVALID"));
    }
    // Deliberately never echo synthetic or provider text.
    return Object.freeze({
      ...gates("synthetic-shape-accepted", "AA_SYNTHETIC_ONLY_NO_GOOGLE"),
      syntheticProviderStatusCode: 200,
      candidateTextEmitted: false,
      expectedResponseShapeSeen: true,
    });
  } catch {
    return Object.freeze(gates("blocked", "AA_SYNTHETIC_RECEIPT_INVALID"));
  }
}

export function aaBuiltInSyntheticReceipt() {
  return {
    source: "AA_SYNTHETIC_FIXED_FIXTURE",
    statusCode: 200,
    candidateText:
      "Plants use light, water and carbon dioxide to produce sugar.",
    requestCount: 1,
  };
}
