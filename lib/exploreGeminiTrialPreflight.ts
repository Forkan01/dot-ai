import { createHash } from "node:crypto";
import type { GeminiLiveReviewResultV1 } from "@/lib/exploreGeminiLiveReadiness";

/**
 * E4-B3C-D OFFLINE GREEN — manual developer review and injected ledger only.
 * Attested project, model, quota and cost values are synthetic/unverified.
 * This module has no provider client, API credentials, real account access,
 * storage implementation, HTTP endpoint or live request capability.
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

const TEST_ONLY_MODEL = "gemini-3.8-flash"; // Not evidence of model entitlement.
const MAX_TRUSTED_INPUT_TOKENS = 2048;
const MAX_NATIVE_OUTPUT_TOKENS = 256;
const REVIEW_FRESHNESS_MS = 15 * 60_000;
const APPROVAL_LIFETIME_MS = 10 * 60_000;
const DIGEST_RE = /^[0-9a-f]{64}$/;
const ALIAS_RE = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;

const OPTIONS_KEYS = [
  "preview", "evidence", "nowEpochMs", "trustedInputTokens",
  "estimatedMaximumChargeMicros", "explicitlyAcceptedChargeCeilingMicros",
];
const PREVIEW_KEYS = [
  "status", "blockers", "requestBody", "requestDigest", "dispatchAllowed",
];
const REQUEST_KEYS = [
  "model", "system_instruction", "input", "response_format",
  "generation_config", "tools", "store", "stream", "background",
];
const EVIDENCE_KEYS = [
  "projectAlias", "model", "tier", "aiStudioReviewed", "modelAccessReviewed",
  "quotaReviewed", "rpmRemaining", "rpdRemaining", "tpmRemaining",
  "currentPricingReviewed", "billingReviewed", "projectSpendControlsReviewed",
  "dataUseReviewed", "termsReviewed", "nativeSchemaReviewed",
  "nativeTokenCapReviewed", "adultDeveloperOnly", "publicClient",
  "mayReachMinors", "observedAtEpochMs",
];
const PREFLIGHT_KEYS = [
  "status", "reason", "requestDigest", "projectAlias",
  "dispatchAllowed", "providerVerified",
];
const CONSENT_KEYS = [
  "reviewedRequestDigest", "adultDeveloperExplicitApproval",
  "confirmExactlyOnePotentialCall", "issuedAtEpochMs",
  "nowEpochMs", "expiresAtEpochMs",
];

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid offline trial record");
  }
  if (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null) {
    throw new RangeError("Untrusted offline trial record prototype");
  }
  return value as Record<string, unknown>;
}

function exactFields(value: Record<string, unknown>, fields: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === fields.length &&
    actual.every(key => fields.includes(key));
}

function safeInteger(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= min && value <= max;
}

function safeAlias(value: unknown): value is string {
  return typeof value === "string" && ALIAS_RE.test(value);
}

function safeDigest(value: unknown): value is string {
  return typeof value === "string" && DIGEST_RE.test(value);
}

function digestJson(value: unknown): string {
  // SHA-256 over exactly the body serialization already reviewed in E4-B3C-C.
  const serialized = JSON.stringify(value);
  if (typeof serialized !== "string" || serialized.length > 65_536) {
    throw new RangeError("Missing or excessive offline review body");
  }
  return createHash("sha256").update(serialized, "utf8").digest("hex");
}

function blocked(reason: string): GeminiTrialPreflightResultV1 {
  return {
    status: "blocked", reason, requestDigest: null, projectAlias: null,
    dispatchAllowed: false, providerVerified: false,
  };
}

function rejected(reason: string): GeminiProjectTrialReservationV1 {
  return { status: "blocked", reason, dispatchAllowed: false };
}

/** The preview is generated by the already-accepted offline C-stage module. */
function reviewedPreview(value: unknown): {
  readonly digest: string;
  readonly model: string;
} | null {
  const preview = asRecord(value);
  if (!exactFields(preview, PREVIEW_KEYS) ||
      preview.status !== "reviewable" ||
      preview.dispatchAllowed !== false ||
      !Array.isArray(preview.blockers) || preview.blockers.length !== 0 ||
      !safeDigest(preview.requestDigest)) {
    return null;
  }
  const body = asRecord(preview.requestBody);
  const config = asRecord(body.generation_config);
  if (!exactFields(body, REQUEST_KEYS) ||
      !exactFields(config, ["max_output_tokens"]) ||
      !safeInteger(config.max_output_tokens, 1, MAX_NATIVE_OUTPUT_TOKENS) ||
      body.model !== TEST_ONLY_MODEL ||
      typeof body.system_instruction !== "string" || !body.system_instruction ||
      typeof body.input !== "string" || !body.input ||
      !Array.isArray(body.response_format) || body.response_format.length !== 1 ||
      !Array.isArray(body.tools) || body.tools.length !== 0 ||
      body.store !== false || body.stream !== false || body.background !== false) {
    return null;
  }
  const responseFormat = asRecord(body.response_format[0]);
  if (!exactFields(responseFormat, ["type", "mime_type", "schema"]) ||
      responseFormat.type !== "text" ||
      responseFormat.mime_type !== "application/json" ||
      !responseFormat.schema || typeof responseFormat.schema !== "object") {
    return null;
  }
  const digest = digestJson(body);
  return digest === preview.requestDigest
    ? { digest, model: TEST_ONLY_MODEL }
    : null;
}

/** A checked box is an attestation, never authoritative Google quota data. */
function reviewedEvidence(
  value: unknown,
  model: string,
  trustedInputTokens: number,
  nowEpochMs: number,
): string | null {
  const evidence = asRecord(value);
  if (!exactFields(evidence, EVIDENCE_KEYS) ||
      !safeAlias(evidence.projectAlias) ||
      evidence.model !== model ||
      (evidence.tier !== "free" && evidence.tier !== "paid") ||
      evidence.aiStudioReviewed !== true ||
      evidence.modelAccessReviewed !== true ||
      evidence.quotaReviewed !== true ||
      !safeInteger(evidence.rpmRemaining, 1, Number.MAX_SAFE_INTEGER) ||
      !safeInteger(evidence.rpdRemaining, 1, Number.MAX_SAFE_INTEGER) ||
      !safeInteger(evidence.tpmRemaining, trustedInputTokens, Number.MAX_SAFE_INTEGER) ||
      evidence.currentPricingReviewed !== true ||
      evidence.billingReviewed !== true ||
      evidence.projectSpendControlsReviewed !== true ||
      evidence.dataUseReviewed !== true ||
      evidence.termsReviewed !== true ||
      evidence.nativeSchemaReviewed !== true ||
      evidence.nativeTokenCapReviewed !== true ||
      evidence.adultDeveloperOnly !== true ||
      evidence.publicClient !== false ||
      evidence.mayReachMinors !== false ||
      !safeInteger(evidence.observedAtEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
      evidence.observedAtEpochMs > nowEpochMs ||
      nowEpochMs - evidence.observedAtEpochMs > REVIEW_FRESHNESS_MS) {
    return null;
  }
  return evidence.projectAlias as string;
}

/**
 * Pure OFFLINE preflight; checks the reviewed native body, fresh synthetic
 * manual review and illustrative cost ceiling. NEVER claims provider-verified
 * status or grants dispatch, regardless of a successful checklist.
 */
export function reviewGeminiTrialPreflight(
  input: GeminiTrialPreflightOptionsV1,
): GeminiTrialPreflightResultV1 {
  try {
    const options = asRecord(input);
    if (!exactFields(options, OPTIONS_KEYS) ||
        !safeInteger(options.nowEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInteger(options.trustedInputTokens, 1, MAX_TRUSTED_INPUT_TOKENS) ||
        !safeInteger(options.estimatedMaximumChargeMicros, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInteger(options.explicitlyAcceptedChargeCeilingMicros, 1, Number.MAX_SAFE_INTEGER) ||
        options.estimatedMaximumChargeMicros > options.explicitlyAcceptedChargeCeilingMicros) {
      return blocked("OFFLINE_PREFLIGHT_POLICY_DENIED");
    }

    const preview = reviewedPreview(options.preview);
    if (!preview) {
      return blocked("OFFLINE_PREFLIGHT_REVIEWED_REQUEST_REQUIRED");
    }
    const projectAlias = reviewedEvidence(
      options.evidence, preview.model,
      options.trustedInputTokens, options.nowEpochMs,
    );
    if (!projectAlias) {
      return blocked("OFFLINE_PREFLIGHT_MANUAL_EVIDENCE_REQUIRED");
    }
    return {
      status: "checklist-ready-offline", reason: null,
      requestDigest: preview.digest, projectAlias,
      dispatchAllowed: false, providerVerified: false,
    };
  } catch {
    // Never disclose a user-submitted account label or private upstream error.
    return blocked("OFFLINE_PREFLIGHT_INVALID_INPUT");
  }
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
 * An injected, atomic *project-level* claim contract only. The test fake's
 * Set cannot guarantee persistence or cross-process uniqueness.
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

/**
 * OFFLINE ONLY. Single injected claim attempt with no retry. Simulated
 * approval booleans, times and aliases are NOT live identity/authorization.
 */
export async function claimGeminiTrialProjectOffline(
  preflight: GeminiTrialPreflightResultV1,
  consent: GeminiTrialConsentV1,
  ledger: GeminiProjectTrialLedgerV1,
): Promise<GeminiProjectTrialReservationV1> {
  let alias: string;
  let digest: string;
  try {
    const ready = asRecord(preflight);
    const approval = asRecord(consent);
    if (!exactFields(ready, PREFLIGHT_KEYS) ||
        !exactFields(approval, CONSENT_KEYS) ||
        ready.status !== "checklist-ready-offline" ||
        ready.reason !== null ||
        ready.dispatchAllowed !== false ||
        ready.providerVerified !== false ||
        !safeAlias(ready.projectAlias) ||
        !safeDigest(ready.requestDigest) ||
        approval.adultDeveloperExplicitApproval !== true ||
        approval.confirmExactlyOnePotentialCall !== true ||
        approval.reviewedRequestDigest !== ready.requestDigest ||
        !safeInteger(approval.issuedAtEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInteger(approval.nowEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInteger(approval.expiresAtEpochMs, 1, Number.MAX_SAFE_INTEGER) ||
        approval.nowEpochMs < approval.issuedAtEpochMs ||
        approval.expiresAtEpochMs <= approval.nowEpochMs ||
        approval.expiresAtEpochMs <= approval.issuedAtEpochMs ||
        approval.expiresAtEpochMs - approval.issuedAtEpochMs > APPROVAL_LIFETIME_MS) {
      return rejected("OFFLINE_PROJECT_CLAIM_NOT_AUTHORIZED");
    }
    if (typeof ledger?.claimProjectOnce !== "function") {
      return rejected("OFFLINE_PROJECT_LEDGER_MISSING");
    }
    alias = ready.projectAlias as string;
    digest = ready.requestDigest as string;
  } catch {
    return rejected("OFFLINE_PROJECT_CLAIM_INVALID_INPUT");
  }
  try {
    // Atomicity/durability are a REQUIRED interface property, not implemented
    // or verified by this OFFLINE phase.
    const claimed = await ledger.claimProjectOnce(alias);
    return claimed === true
      ? {
          status: "claimed-offline", projectAlias: alias,
          requestDigest: digest, dispatchAllowed: false,
        }
      : rejected("OFFLINE_PROJECT_ALREADY_CLAIMED");
  } catch {
    // Uncertain result never resets the one-shot claim or retries.
    return rejected("OFFLINE_PROJECT_LEDGER_UNAVAILABLE");
  }
}
