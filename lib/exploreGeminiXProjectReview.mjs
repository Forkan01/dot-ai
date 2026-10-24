/**
 * E4-B3C-X: Offline, non-secret instructions for human-led Google AI Studio
 * project review. It neither inspects the user's Google account nor reads
 * secrets, accesses the filesystem, uses networking, or authorizes dispatch.
 *
 * Official documentation was consulted on October 24, 2026. Public docs
 * cannot establish the user's actual project/model/key/quota/billing state.
 */
const reviewed = "2026-10-24";
const referenceModel = "gemini-3.5-flash-lite";

const steps = Object.freeze([
  Object.freeze({
    id: "project",
    section: "Dashboard > Projects",
    instruction: "Find the project you intend to use. Check its status and Billing Tier. If it is absent, do not assume a default or choose an unrelated project.",
    share: "Only a general confirmation that the intended project is visible; do not copy its ID or any account identifier.",
    documentation: "https://ai.google.dev/gemini-api/docs/api-key",
  }),
  Object.freeze({
    id: "key-type",
    section: "Dashboard > API Keys",
    instruction: "For that same project, inspect the Key Type (authorization/auth or standard) and any visible restrictions or status. Never click reveal/copy key for this review.",
    share: "Only key type and a non-sensitive status, never a key value, key ID, account email, fingerprint or service account identifier.",
    documentation: "https://ai.google.dev/gemini-api/docs/api-key",
  }),
  Object.freeze({
    id: "model",
    section: "Google AI Studio model availability",
    instruction: "Check whether gemini-3.5-flash-lite is actually available for this specific project and its tier. Its presence on a public model page is not project permission.",
    share: "Only whether the candidate model is visibly available, unavailable or unknown.",
    documentation: "https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite",
  }),
  Object.freeze({
    id: "rate-limits",
    section: "Dashboard > Rate limits",
    instruction: "Inspect this project's active limits for the selected model (RPM, TPM and RPD where shown). Do not infer limits from public examples.",
    share: "Only whether active model-specific rate limits were visible, not project identifiers.",
    documentation: "https://ai.google.dev/gemini-api/docs/rate-limits",
  }),
  Object.freeze({
    id: "billing",
    section: "Dashboard > Billing and Projects > Billing Tier",
    instruction: "Inspect free/paid tier, prepay/postpay or setup state, and whether a project spending cap is visible. Do not enable billing or buy credits for this review.",
    share: "Only broad tier/plan and whether spending controls appear. Do not reveal card data, balances, invoices or payment identifiers.",
    documentation: "https://ai.google.dev/gemini-api/docs/billing",
  }),
]);

function falseGates() {
  return {
    stage: "E4-B3C-X",
    status: "account-review-not-performed",
    reason: "X_USER_PROJECT_EVIDENCE_NOT_PROVIDED",
    documentationReviewedOn: reviewed,
    candidateModelFromPublicDocs: referenceModel,
    googleAccountAccessed: false,
    projectVerified: false,
    keyTypeVerified: false,
    modelEligibleForProjectVerified: false,
    rateLimitsVerified: false,
    billingVerified: false,
    spendControlsVerified: false,
    credentialRead: false,
    ledgerInitializedByX: false,
    operatorAuthenticated: false,
    consentForBillableSend: false,
    providerRequests: 0,
    dispatchAllowed: false,
  };
}

export function xProjectReviewStatus() {
  return Object.freeze(falseGates());
}

export function xProjectReviewGuide() {
  return Object.freeze({
    ...falseGates(),
    status: "manual-review-guide-only",
    startUrl: "https://aistudio.google.com/",
    steps,
    doNotShare: Object.freeze([
      "API key values", "Google account email or ID",
      "full Cloud project IDs or numbers", "billing account numbers",
      "credit card/payment data", "unredacted API Key screenshots",
    ]),
    userMayDeferBilling: true,
    noSettingsChangesRequested: true,
    accountSpecificFactsRemainUnknown: true,
  });
}
