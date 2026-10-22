import { createHash } from "node:crypto";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";

/**
 * E4-B3C-F OFFLINE GREEN: simulated developer review and injected one-use
 * project-claim interface. Identity/project evidence, time and ledger are
 * caller-supplied fixtures, NOT provider-verified or authenticated facts.
 * No credentials, real storage, provider transport, network or live dispatch.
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

/**
 * A real implementation MUST provide crash-safe unique, atomic project-level
 * consumption across all workers/restarts. This OFFLINE stage only calls a
 * supplied fake/test ledger. Real durability cannot be verified here.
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

const FIXTURE_MODEL = "gemini-3.8-flash"; // NOT an account entitlement assertion.
const DIGEST_RE = /^[a-f0-9]{64}$/;
const ALIAS_RE = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;
const MAX_NATIVE_OUTPUT_TOKENS = 256;
const MAX_BODY_CHARS = 65_536;
const MAX_APPROVAL_DURATION_MS = 600_000;

const PACKET_FIELDS = [
  "status", "reason", "bodyJson", "requestDigest", "projectAlias",
  "dispatchAllowed", "liveTransportEnabled",
] as const;
const BODY_FIELDS = [
  "model", "system_instruction", "input", "response_format",
  "generation_config", "tools", "store", "stream", "background",
] as const;
const ATTESTATION_FIELDS = [
  "reviewerSessionDigest", "providerProjectBindingDigest",
  "reviewedRequestDigest", "model", "adultPrivateDeveloperAttested",
  "authenticatedSessionAttested", "providerProjectManuallyReviewed",
  "actualModelAccessManuallyReviewed", "quotaManuallyReviewed",
  "termsForRegionReviewed", "billingAndSpendRiskReviewed",
  "nativeUsageAccountingReviewed", "nowEpochMs", "issuedAtEpochMs",
  "expiresAtEpochMs",
] as const;
const AUTHORITY_FIELDS = [
  "status", "reason", "requestDigest", "providerProjectBindingDigest",
  "reviewerSessionDigest", "dispatchAllowed", "realIdentityVerified",
] as const;

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid simulated trial record");
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    throw new RangeError("Invalid simulated trial record prototype");
  }
  return value as Record<string, unknown>;
}

function exactFields(candidate: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(candidate);
  return actual.length === keys.length && actual.every(key => keys.includes(key));
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= min && value <= max;
}

function digest(value: unknown): value is string {
  return typeof value === "string" && DIGEST_RE.test(value);
}

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function blockedAuthority(reason: string): GeminiTrialAuthorityReviewV1 {
  return {
    status: "blocked", reason,
    requestDigest: null, providerProjectBindingDigest: null,
    reviewerSessionDigest: null, dispatchAllowed: false,
    realIdentityVerified: false,
  };
}

function blockedClaim(reason: string): GeminiTrialProjectClaimReviewV1 {
  return {
    status: "blocked", reason, dispatchAllowed: false,
    durableStorageVerified: false,
  };
}

/** Check the already-reviewed E-stage wire as a synthetic immutable packet. */
function validWire(value: unknown): { requestDigest: string; model: string } | null {
  const wire = record(value);
  if (!exactFields(wire, PACKET_FIELDS) ||
      wire.status !== "native-wire-reviewed-offline" ||
      wire.reason !== null ||
      wire.dispatchAllowed !== false ||
      wire.liveTransportEnabled !== false ||
      !digest(wire.requestDigest) ||
      typeof wire.projectAlias !== "string" ||
      !ALIAS_RE.test(wire.projectAlias) ||
      typeof wire.bodyJson !== "string" ||
      wire.bodyJson.length < 1 || wire.bodyJson.length > MAX_BODY_CHARS) {
    return null;
  }

  const body: unknown = JSON.parse(wire.bodyJson);
  const parsed = record(body);
  if (!exactFields(parsed, BODY_FIELDS) ||
      parsed.model !== FIXTURE_MODEL ||
      typeof parsed.system_instruction !== "string" || !parsed.system_instruction ||
      typeof parsed.input !== "string" || !parsed.input ||
      !Array.isArray(parsed.tools) || parsed.tools.length !== 0 ||
      parsed.store !== false || parsed.stream !== false ||
      parsed.background !== false ||
      !Array.isArray(parsed.response_format) || parsed.response_format.length !== 1) {
    return null;
  }
  const config = record(parsed.generation_config);
  const format = record(parsed.response_format[0]);
  if (!exactFields(config, ["max_output_tokens"]) ||
      !integer(config.max_output_tokens, 1, MAX_NATIVE_OUTPUT_TOKENS) ||
      !exactFields(format, ["type", "mime_type", "schema"]) ||
      format.type !== "text" ||
      format.mime_type !== "application/json") {
    return null;
  }
  const schema = record(format.schema);
  if (!exactFields(schema, ["type", "properties", "required", "additionalProperties"]) ||
      schema.type !== "object" ||
      schema.additionalProperties !== false ||
      !Array.isArray(schema.required)) {
    return null;
  }
  const properties = record(schema.properties);
  const propertyKeys = Object.keys(properties);
  if (propertyKeys.length < 1 || propertyKeys.length > 64 ||
      schema.required.length !== propertyKeys.length ||
      !schema.required.every(key => typeof key === "string" && propertyKeys.includes(key)) ||
      new Set(schema.required).size !== propertyKeys.length) {
    return null;
  }

  // Never "normalize" or rebuild bytes that were reviewed in the E-stage.
  if (JSON.stringify(parsed) !== wire.bodyJson ||
      sha256(wire.bodyJson) !== wire.requestDigest) {
    return null;
  }
  return { requestDigest: wire.requestDigest, model: FIXTURE_MODEL };
}

/**
 * Pure OFFLINE attestation review. Successful validation is NOT identity,
 * provider project, model-access, quota, terms, or billing verification.
 */
export function reviewGeminiTrialAuthorityOffline(
  wire: GeminiNativeTrialWireReviewV1,
  attestation: GeminiTrialAuthorityAttestationV1,
): GeminiTrialAuthorityReviewV1 {
  try {
    const checkedWire = validWire(wire);
    if (!checkedWire) {
      return blockedAuthority("OFFLINE_AUTHORITY_WIRE_REQUIRED");
    }

    const review = record(attestation);
    if (!exactFields(review, ATTESTATION_FIELDS) ||
        !digest(review.reviewerSessionDigest) ||
        !digest(review.providerProjectBindingDigest) ||
        !digest(review.reviewedRequestDigest) ||
        review.reviewedRequestDigest !== checkedWire.requestDigest ||
        review.providerProjectBindingDigest === review.reviewedRequestDigest ||
        review.reviewerSessionDigest === review.reviewedRequestDigest ||
        review.reviewerSessionDigest === review.providerProjectBindingDigest ||
        review.model !== checkedWire.model ||
        review.adultPrivateDeveloperAttested !== true ||
        review.authenticatedSessionAttested !== true ||
        review.providerProjectManuallyReviewed !== true ||
        review.actualModelAccessManuallyReviewed !== true ||
        review.quotaManuallyReviewed !== true ||
        review.termsForRegionReviewed !== true ||
        review.billingAndSpendRiskReviewed !== true ||
        review.nativeUsageAccountingReviewed !== true ||
        !integer(review.issuedAtEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !integer(review.nowEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !integer(review.expiresAtEpochMs, 1, Number.MAX_SAFE_INTEGER) ||
        review.nowEpochMs < review.issuedAtEpochMs ||
        review.expiresAtEpochMs <= review.nowEpochMs ||
        review.expiresAtEpochMs - review.issuedAtEpochMs > MAX_APPROVAL_DURATION_MS) {
      return blockedAuthority("OFFLINE_AUTHORITY_ATTESTATION_DENIED");
    }

    return {
      status: "authority-reviewed-offline",
      reason: null,
      requestDigest: checkedWire.requestDigest,
      providerProjectBindingDigest: review.providerProjectBindingDigest,
      reviewerSessionDigest: review.reviewerSessionDigest,
      dispatchAllowed: false,
      realIdentityVerified: false,
    };
  } catch {
    // Never propagate private review, project or malformed body information.
    return blockedAuthority("OFFLINE_AUTHORITY_INVALID_INPUT");
  }
}

/**
 * Exactly one project-wide claim callback, supplied by the caller. Its actual
 * atomicity and durability CANNOT be established by accepting a test callback.
 * No retries, real persistence, live authorization or HTTP dispatch exist.
 */
export async function claimGeminiProjectForTrialOffline(
  review: GeminiTrialAuthorityReviewV1,
  ledger: GeminiTrialProjectLedgerV1,
): Promise<GeminiTrialProjectClaimReviewV1> {
  let project: string;
  let request: string;
  try {
    const candidate = record(review);
    if (!exactFields(candidate, AUTHORITY_FIELDS) ||
        candidate.status !== "authority-reviewed-offline" ||
        candidate.reason !== null ||
        candidate.dispatchAllowed !== false ||
        candidate.realIdentityVerified !== false ||
        !digest(candidate.providerProjectBindingDigest) ||
        !digest(candidate.requestDigest) ||
        !digest(candidate.reviewerSessionDigest) ||
        candidate.providerProjectBindingDigest === candidate.requestDigest ||
        candidate.reviewerSessionDigest === candidate.requestDigest ||
        candidate.reviewerSessionDigest === candidate.providerProjectBindingDigest ||
        typeof ledger?.claimProjectOnce !== "function") {
      return blockedClaim("OFFLINE_PROJECT_CLAIM_NOT_AUTHORIZED");
    }
    project = candidate.providerProjectBindingDigest;
    request = candidate.requestDigest;
  } catch {
    return blockedClaim("OFFLINE_PROJECT_CLAIM_INVALID_INPUT");
  }
  try {
    // A provider request must NOT be dispatched, even after this fake claim.
    const claimed = await ledger.claimProjectOnce(project, request);
    return claimed === true
      ? {
          status: "claimed-injected-ledger-offline",
          providerProjectBindingDigest: project,
          requestDigest: request,
          dispatchAllowed: false,
          durableStorageVerified: false,
        }
      : blockedClaim("OFFLINE_PROJECT_ALREADY_CLAIMED");
  } catch {
    // An uncertain storage outcome is terminal. Do not retry.
    return blockedClaim("OFFLINE_PROJECT_LEDGER_UNAVAILABLE");
  }
}
