/**
 * E4-B3C-W — OFFLINE ONLY Gemini trial shape and readiness review.
 *
 * A proposal preview is not proof of a Google project, model availability,
 * quota, key, operator authorization, cost ceiling or one-use reservation.
 * There is NO credential reader, network transport or billing action here.
 */
const FIXTURE = Object.freeze({
  model: "gemini-3.5-flash-lite",
  text: "Explain photosynthesis to a student in exactly three short steps.",
  maxOutputTokens: 128,
  temperature: 0,
  requestCount: 1,
});
const INPUT_KEYS = Object.freeze([
  "model", "text", "maxOutputTokens", "temperature", "requestCount",
]);

function ownData(input) {
  try {
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      return null;
    }
    const proto = Object.getPrototypeOf(input);
    if (proto !== Object.prototype && proto !== null) return null;
    const p = Object.getOwnPropertyDescriptors(input);
    if (Object.keys(p).length !== INPUT_KEYS.length ||
        !INPUT_KEYS.every(k => Object.hasOwn(p, k) &&
          Object.hasOwn(p[k], "value"))) return null;
    return Object.fromEntries(INPUT_KEYS.map(k => [k, p[k].value]));
  } catch {
    return null;
  }
}

function gateReport(status, reason) {
  return Object.freeze({
    stage: "E4-B3C-W", status, reason,
    offlineOnly: true,
    declaredFixtureOnly: true,
    supportedModelInAccountVerified: false,
    googleProjectVerified: false,
    googleKeyTypeVerified: false,
    googleBillingVerified: false,
    liveQuotaVerified: false,
    pricingForProjectVerified: false,
    operatorAuthenticated: false,
    ledgerInspectedByW: false,
    durableOneUseReservation: false,
    protectedCredentialConfigured: false,
    credentialLoaded: false,
    keyReadAllowed: false,
    realSendConsentVerified: false,
    providerRequests: 0,
    dispatchAllowed: false,
  });
}

export function inspectWOfflineStatus() {
  return gateReport("blocked", "W_LIVE_PRECONDITIONS_NOT_VERIFIED");
}

export function reviewWOfflineFixture(candidate) {
  const v = ownData(candidate);
  if (!v) return gateReport("blocked", "W_PROPOSAL_SCHEMA_INVALID");
  if (v.model !== FIXTURE.model ||
      typeof v.text !== "string" ||
      v.text.length < 1 || v.text.length > 512 ||
      /[\u0000-\u001f\u007f]/u.test(v.text) ||
      !Number.isInteger(v.maxOutputTokens) ||
      v.maxOutputTokens < 1 || v.maxOutputTokens > 128 ||
      v.temperature !== 0 || v.requestCount !== 1) {
    return gateReport("blocked", "W_PROPOSAL_LIMITS_REJECTED");
  }
  // This is an in-memory preview of *public JSON structure*, NOT a fetch
  // configuration or transport. No Authorization or API key field exists.
  const proposal = Object.freeze({
    model: v.model,
    endpointPathTemplate: "/v1beta/models/{model}:generateContent",
    expectedMethod: "POST",
    requestBody: Object.freeze({
      contents: Object.freeze([Object.freeze({
        role: "user",
        parts: Object.freeze([Object.freeze({ text: v.text })]),
      })]),
      generationConfig: Object.freeze({
        temperature: 0, maxOutputTokens: v.maxOutputTokens,
      }),
    }),
    expectedRequestCount: 1,
    maxOutputTokensRequested: v.maxOutputTokens,
    actualInputTokensUnknown: true,
    actualTotalCostUnknown: true,
    toolUseRequested: false,
    candidateAvailabilityUnverified: true,
    noHttpClientConstructed: true,
  });
  return Object.freeze({
    ...gateReport("offline-preview-only",
      "W_FIXTURE_REQUIRES_REAL_EXTERNAL_VERIFICATION"),
    proposal,
  });
}

export function wBuiltInFixture() {
  // Return a fresh JSON-only copy, never an approval or credential.
  return {
    model: FIXTURE.model,
    text: FIXTURE.text,
    maxOutputTokens: FIXTURE.maxOutputTokens,
    temperature: FIXTURE.temperature,
    requestCount: FIXTURE.requestCount,
  };
}
