import type { GeminiTrialAuthorityReviewV1 } from "@/lib/exploreGeminiTrialAuthority";

/**
 * E4-B3C-H OFFLINE GREEN — injected/mock identity and atomic-claim boundaries.
 *
 * IMPORTANT: No adapter is implemented in this module. A caller-supplied
 * verifier result is NOT proof of a signature, issuer or real developer identity.
 * A caller-supplied store response is NOT proof of crash-safe durability.
 * Never use any return value from this module to authorize actual dispatch.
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
  /** An actual signature-verifying adapter is deliberately NOT provided. */
  verifyAssertion(assertion: unknown): Promise<GeminiVerifiedIdentityClaimsV1 | null>;
}

export interface GeminiIdentityTrustPolicyV1 {
  readonly expectedIssuer: string;
  readonly expectedAudience: string;
  readonly authorizedSubjectDigest: string;
  readonly expectedNonceDigest: string;
  readonly nowEpochMs: number; // Caller-injected fixture clock, not server time.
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

export interface GeminiProjectClaimInputV1 {
  readonly projectBindingDigest: string;
  readonly requestDigest: string;
  readonly subjectDigest: string;
  readonly nonceDigest: string;
}

export interface GeminiAtomicProjectStoreAdapterV1 {
  /**
   * An actual implementation MUST enforce a durable, atomic UNIQUE project key
   * across restarts and workers. This interface implements no such storage.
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

const DIGEST = /^[a-f0-9]{64}$/;
const MAX_ASSERTION_LENGTH = 16_384;
const MAX_SESSION_DURATION_MS = 600_000;
const AUTHORITY_KEYS = [
  "status", "reason", "requestDigest", "providerProjectBindingDigest",
  "reviewerSessionDigest", "dispatchAllowed", "realIdentityVerified",
] as const;
const POLICY_KEYS = [
  "expectedIssuer", "expectedAudience", "authorizedSubjectDigest",
  "expectedNonceDigest", "nowEpochMs",
] as const;
const CLAIM_KEYS = [
  "issuer", "audience", "subjectDigest", "sessionDigest",
  "nonceDigest", "projectBindingDigest", "requestDigest",
  "issuedAtEpochMs", "expiresAtEpochMs",
] as const;
const REVIEW_KEYS = [
  "status", "reason", "projectBindingDigest", "requestDigest",
  "subjectDigest", "nonceDigest", "dispatchAllowed", "realIdentityVerified",
] as const;

function plainRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return null;
  return value as Record<string, unknown>;
}

function exactly(record: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(record);
  return actual.length === keys.length &&
    actual.every(key => keys.includes(key)) &&
    keys.every(key => Object.hasOwn(record, key));
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && DIGEST.test(value);
}

function nonEmptyText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" &&
    value.length > 0 && value.length <= maxLength &&
    value.trim() === value && value.length > 0;
}

function epoch(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function deniedIdentity(reason: string): GeminiTrustedIdentityReviewV1 {
  return {
    status: "blocked", reason,
    projectBindingDigest: null, requestDigest: null,
    subjectDigest: null, nonceDigest: null,
    dispatchAllowed: false, realIdentityVerified: false,
  };
}

function deniedClaim(reason: string): GeminiDurableClaimReviewV1 {
  return {
    status: "blocked", reason,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
}

function validAuthority(raw: unknown): raw is Extract<
  GeminiTrialAuthorityReviewV1, { status: "authority-reviewed-offline" }
> {
  const value = plainRecord(raw);
  return !!value && exactly(value, AUTHORITY_KEYS) &&
    value.status === "authority-reviewed-offline" &&
    value.reason === null &&
    value.dispatchAllowed === false &&
    value.realIdentityVerified === false &&
    isDigest(value.requestDigest) &&
    isDigest(value.providerProjectBindingDigest) &&
    isDigest(value.reviewerSessionDigest);
}

function validPolicy(raw: unknown): raw is GeminiIdentityTrustPolicyV1 {
  const value = plainRecord(raw);
  return !!value && exactly(value, POLICY_KEYS) &&
    nonEmptyText(value.expectedIssuer, 256) &&
    nonEmptyText(value.expectedAudience, 256) &&
    isDigest(value.authorizedSubjectDigest) &&
    isDigest(value.expectedNonceDigest) &&
    epoch(value.nowEpochMs);
}

function validAssertion(raw: unknown): boolean {
  if (typeof raw === "string") {
    return nonEmptyText(raw, MAX_ASSERTION_LENGTH);
  }
  const record = plainRecord(raw);
  if (!record || Object.keys(record).length === 0) return false;
  // Only bound the injected fixture representation; no token is authenticated.
  const serialized = JSON.stringify(record);
  return typeof serialized === "string" &&
    serialized.length > 0 && serialized.length <= MAX_ASSERTION_LENGTH;
}

function validClaims(
  raw: unknown,
  authority: Extract<GeminiTrialAuthorityReviewV1, { status: "authority-reviewed-offline" }>,
  policy: GeminiIdentityTrustPolicyV1,
): raw is GeminiVerifiedIdentityClaimsV1 {
  const value = plainRecord(raw);
  if (!value || !exactly(value, CLAIM_KEYS)) return false;

  if (value.issuer !== policy.expectedIssuer ||
      value.audience !== policy.expectedAudience ||
      value.subjectDigest !== policy.authorizedSubjectDigest ||
      value.nonceDigest !== policy.expectedNonceDigest ||
      value.sessionDigest !== authority.reviewerSessionDigest ||
      value.projectBindingDigest !== authority.providerProjectBindingDigest ||
      value.requestDigest !== authority.requestDigest ||
      !isDigest(value.subjectDigest) ||
      !isDigest(value.nonceDigest) ||
      !isDigest(value.sessionDigest) ||
      !isDigest(value.projectBindingDigest) ||
      !isDigest(value.requestDigest) ||
      !epoch(value.issuedAtEpochMs) ||
      !epoch(value.expiresAtEpochMs)) return false;

  return value.issuedAtEpochMs <= policy.nowEpochMs &&
    policy.nowEpochMs < value.expiresAtEpochMs &&
    value.expiresAtEpochMs > value.issuedAtEpochMs &&
    value.expiresAtEpochMs - value.issuedAtEpochMs <= MAX_SESSION_DURATION_MS;
}

/**
 * Validate a caller-INJECTED fake verification result, never a real ID token.
 * The exact issuer/audience/principal/nonce policy is also a test fixture and
 * must be independently sourced by a trusted server in a future milestone.
 */
export async function reviewGeminiTrustedIdentityBoundaryOffline(
  authority: GeminiTrialAuthorityReviewV1,
  assertion: unknown,
  verifier: GeminiIdentityVerifierAdapterV1,
  policy: GeminiIdentityTrustPolicyV1,
): Promise<GeminiTrustedIdentityReviewV1> {
  try {
    // All synchronous preflight checks happen before invoking the adapter.
    if (!validAuthority(authority) ||
        !validPolicy(policy) ||
        !validAssertion(assertion) ||
        !verifier ||
        typeof verifier.verifyAssertion !== "function") {
      return deniedIdentity("OFFLINE_IDENTITY_PREFLIGHT_INVALID");
    }

    // Exactly one adapter call. No retry, no trust elevation.
    const claims: unknown = await verifier.verifyAssertion(assertion);
    if (!validClaims(claims, authority, policy)) {
      return deniedIdentity("OFFLINE_IDENTITY_CLAIMS_INVALID");
    }
    return {
      status: "identity-adapter-reviewed-offline", reason: null,
      projectBindingDigest: claims.projectBindingDigest,
      requestDigest: claims.requestDigest,
      subjectDigest: claims.subjectDigest,
      nonceDigest: claims.nonceDigest,
      dispatchAllowed: false, realIdentityVerified: false,
    };
  } catch {
    // The verifier may throw sensitive details. Never propagate them.
    return deniedIdentity("OFFLINE_IDENTITY_ADAPTER_UNAVAILABLE");
  }
}

function validIdentityReview(raw: unknown): raw is Extract<
  GeminiTrustedIdentityReviewV1, { status: "identity-adapter-reviewed-offline" }
> {
  const value = plainRecord(raw);
  return !!value && exactly(value, REVIEW_KEYS) &&
    value.status === "identity-adapter-reviewed-offline" &&
    value.reason === null &&
    value.dispatchAllowed === false &&
    value.realIdentityVerified === false &&
    isDigest(value.projectBindingDigest) &&
    isDigest(value.requestDigest) &&
    isDigest(value.subjectDigest) &&
    isDigest(value.nonceDigest);
}

/**
 * An injected in-memory Map can simulate duplicate/restart/concurrent cases,
 * but it CANNOT establish transaction durability across actual server crashes.
 * Never convert this offline mock claim into a dispatch permission.
 */
export async function claimGeminiDurableProjectBoundaryOffline(
  review: GeminiTrustedIdentityReviewV1,
  store: GeminiAtomicProjectStoreAdapterV1,
): Promise<GeminiDurableClaimReviewV1> {
  try {
    if (!validIdentityReview(review) ||
        !store ||
        typeof store.claimProjectOnce !== "function") {
      return deniedClaim("OFFLINE_PROJECT_CLAIM_PREFLIGHT_INVALID");
    }

    // Project-wide uniqueness is a store requirement, not implementable by
    // inspecting the key before writing. Call the injected adapter only once.
    const outcome: unknown = await store.claimProjectOnce({
      projectBindingDigest: review.projectBindingDigest,
      requestDigest: review.requestDigest,
      subjectDigest: review.subjectDigest,
      nonceDigest: review.nonceDigest,
    });

    if (outcome !== "claimed") {
      return deniedClaim("OFFLINE_PROJECT_CLAIM_UNCONFIRMED");
    }

    return {
      status: "claimed-injected-atomic-store-offline",
      projectBindingDigest: review.projectBindingDigest,
      requestDigest: review.requestDigest,
      dispatchAllowed: false, realIdentityVerified: false,
      durableStorageVerified: false,
    };
  } catch {
    // Uncertain storage writes are never retried and no error text is exposed.
    return deniedClaim("OFFLINE_PROJECT_STORE_UNAVAILABLE");
  }
}
