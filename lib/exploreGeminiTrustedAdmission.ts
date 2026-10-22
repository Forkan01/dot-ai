import { createHash } from "node:crypto";
import type {
  GeminiRestrictedTransportPlanV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

/**
 * E4-B3C-J OFFLINE GREEN — strictly synthetic admission review and injected
 * one-use claim. Caller-supplied mock identity, time and store results do NOT
 * establish real authentication, durability, quota or provider permission.
 * This module does not create a credential, network, route, or database.
 */

export interface GeminiAdmissionMockSessionV1 {
  readonly verification: "injected-offline-only";
  readonly scope: "one-shot-local-gemini";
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

export interface GeminiAdmissionMockPolicyV1 {
  readonly expectedIssuer: string;
  readonly expectedAudience: string;
  readonly authorizedSubjectDigest: string;
  readonly expectedSessionDigest: string;
  readonly expectedNonceDigest: string;
  readonly nowEpochMs: number;
  readonly maxSessionAgeMs: number;
  readonly developerOnly: true;
  readonly requireLocalContext: true;
  readonly maxAttempts: 1;
}

export interface GeminiTrustedAdmissionEvidenceInputV1 {
  readonly plan: GeminiRestrictedTransportPlanV1;
  readonly identity: GeminiTrustedIdentityReviewV1;
  readonly projectClaim: GeminiDurableClaimReviewV1;
  readonly session: GeminiAdmissionMockSessionV1;
  readonly policy: GeminiAdmissionMockPolicyV1;
}

export type GeminiTrustedAdmissionEvidenceReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectBindingDigest: null;
      readonly admissionBindingDigest: null;
      readonly expiresAtEpochMs: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "admission-evidence-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly admissionBindingDigest: string;
      readonly expiresAtEpochMs: number;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

export interface GeminiAdmissionClaimKeyV1 {
  readonly projectBindingDigest: string;
  readonly requestDigest: string;
  readonly admissionBindingDigest: string;
}

export interface GeminiAdmissionOneUseStoreV1 {
  /**
   * Caller-injected mock only. A production store must enforce an atomic
   * UNIQUE project-wide key across processes and restarts; this module does not.
   */
  claimOnce(key: GeminiAdmissionClaimKeyV1):
    Promise<"claimed" | "duplicate" | "uncertain">;
}

export type GeminiAdmissionOneUseReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly projectBindingDigest: null;
      readonly requestDigest: null;
      readonly admissionBindingDigest: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "claimed-injected-store-offline";
      readonly reason: null;
      readonly projectBindingDigest: string;
      readonly requestDigest: string;
      readonly admissionBindingDigest: string;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };


const DIGEST_RE = /^[a-f0-9]{64}$/;
const PLAN_KEYS = [
  "status", "reason", "requestDigest", "projectBindingDigest", "route",
  "timeoutMs", "maxAttempts", "synthetic", "dispatchAllowed",
  "realIdentityVerified", "durableStorageVerified",
] as const;
const IDENTITY_KEYS = [
  "status", "reason", "projectBindingDigest", "requestDigest",
  "subjectDigest", "nonceDigest", "dispatchAllowed", "realIdentityVerified",
] as const;
const CLAIM_KEYS = [
  "status", "projectBindingDigest", "requestDigest", "dispatchAllowed",
  "realIdentityVerified", "durableStorageVerified",
] as const;
const SESSION_KEYS = [
  "verification", "scope", "issuer", "audience", "subjectDigest",
  "sessionDigest", "nonceDigest", "projectBindingDigest", "requestDigest",
  "issuedAtEpochMs", "expiresAtEpochMs",
] as const;
const POLICY_KEYS = [
  "expectedIssuer", "expectedAudience", "authorizedSubjectDigest",
  "expectedSessionDigest", "expectedNonceDigest", "nowEpochMs",
  "maxSessionAgeMs", "developerOnly", "requireLocalContext", "maxAttempts",
] as const;
const ADMISSION_INPUT_KEYS = [
  "plan", "identity", "projectClaim", "session", "policy",
] as const;
const POSITIVE_REVIEW_KEYS = [
  "status", "reason", "requestDigest", "projectBindingDigest",
  "admissionBindingDigest", "expiresAtEpochMs", "synthetic",
  "dispatchAllowed", "realIdentityVerified", "durableStorageVerified",
] as const;

function plainRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    return null;
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
): boolean {
  const actual = Object.keys(value);
  return actual.length === allowed.length &&
    actual.every(key => allowed.includes(key)) &&
    allowed.every(key => Object.hasOwn(value, key));
}

function digest(value: unknown): value is string {
  return typeof value === "string" && DIGEST_RE.test(value);
}

function safeInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) &&
    value >= min && value <= max;
}

function safeLabel(value: unknown): value is string {
  return typeof value === "string" &&
    value.length >= 1 && value.length <= 256 &&
    value.trim() === value &&
    Array.from(value).every(character => {
      const code = character.codePointAt(0);
      return code !== undefined && code >= 32 && code !== 127;
    });
}

function denyAdmission(reason: string): GeminiTrustedAdmissionEvidenceReviewV1 {
  return {
    status: "blocked", reason, requestDigest: null,
    projectBindingDigest: null, admissionBindingDigest: null,
    expiresAtEpochMs: null, synthetic: true,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
}

function denyClaim(reason: string): GeminiAdmissionOneUseReviewV1 {
  return {
    status: "blocked", reason,
    projectBindingDigest: null, requestDigest: null,
    admissionBindingDigest: null, synthetic: true,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
}

/**
 * Validate only the exact caller-INJECTED synthetic I/H/session packets.
 * A valid packet does not attest to provenance: a forged fixture may pass.
 */
export function reviewGeminiTrustedAdmissionEvidenceOffline(
  input: GeminiTrustedAdmissionEvidenceInputV1,
): GeminiTrustedAdmissionEvidenceReviewV1 {
  try {
    const root = plainRecord(input);
    if (!root || !exactKeys(root, ADMISSION_INPUT_KEYS)) {
      return denyAdmission("OFFLINE_ADMISSION_INPUT_INVALID");
    }

    const plan = plainRecord(root.plan);
    const identity = plainRecord(root.identity);
    const projectClaim = plainRecord(root.projectClaim);
    const session = plainRecord(root.session);
    const policy = plainRecord(root.policy);
    if (!plan || !identity || !projectClaim || !session || !policy ||
        !exactKeys(plan, PLAN_KEYS) || !exactKeys(identity, IDENTITY_KEYS) ||
        !exactKeys(projectClaim, CLAIM_KEYS) ||
        !exactKeys(session, SESSION_KEYS) || !exactKeys(policy, POLICY_KEYS)) {
      return denyAdmission("OFFLINE_ADMISSION_PACKET_INVALID");
    }

    if (plan.status !== "restricted-transport-plan-reviewed-offline" ||
        plan.reason !== null || plan.route !== "interactions-v1" ||
        !safeInt(plan.timeoutMs, 1_000, 10_000) ||
        plan.maxAttempts !== 1 || plan.synthetic !== true ||
        plan.dispatchAllowed !== false || plan.realIdentityVerified !== false ||
        plan.durableStorageVerified !== false ||
        !digest(plan.projectBindingDigest) || !digest(plan.requestDigest)) {
      return denyAdmission("OFFLINE_ADMISSION_PLAN_INVALID");
    }

    if (identity.status !== "identity-adapter-reviewed-offline" ||
        identity.reason !== null || identity.dispatchAllowed !== false ||
        identity.realIdentityVerified !== false ||
        !digest(identity.projectBindingDigest) ||
        !digest(identity.requestDigest) ||
        !digest(identity.subjectDigest) || !digest(identity.nonceDigest)) {
      return denyAdmission("OFFLINE_ADMISSION_IDENTITY_INVALID");
    }

    if (projectClaim.status !== "claimed-injected-atomic-store-offline" ||
        projectClaim.dispatchAllowed !== false ||
        projectClaim.realIdentityVerified !== false ||
        projectClaim.durableStorageVerified !== false ||
        !digest(projectClaim.projectBindingDigest) ||
        !digest(projectClaim.requestDigest)) {
      return denyAdmission("OFFLINE_ADMISSION_PROJECT_CLAIM_INVALID");
    }

    if (session.verification !== "injected-offline-only" ||
        session.scope !== "one-shot-local-gemini" ||
        !safeLabel(session.issuer) || !safeLabel(session.audience) ||
        !digest(session.subjectDigest) || !digest(session.sessionDigest) ||
        !digest(session.nonceDigest) || !digest(session.projectBindingDigest) ||
        !digest(session.requestDigest) ||
        !safeInt(session.issuedAtEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInt(session.expiresAtEpochMs, 0, Number.MAX_SAFE_INTEGER)) {
      return denyAdmission("OFFLINE_ADMISSION_SESSION_INVALID");
    }

    if (!safeLabel(policy.expectedIssuer) ||
        !safeLabel(policy.expectedAudience) ||
        !digest(policy.authorizedSubjectDigest) ||
        !digest(policy.expectedSessionDigest) ||
        !digest(policy.expectedNonceDigest) ||
        !safeInt(policy.nowEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !safeInt(policy.maxSessionAgeMs, 1, 600_000) ||
        policy.developerOnly !== true || policy.requireLocalContext !== true ||
        policy.maxAttempts !== 1) {
      return denyAdmission("OFFLINE_ADMISSION_POLICY_INVALID");
    }

    if (plan.projectBindingDigest !== identity.projectBindingDigest ||
        plan.projectBindingDigest !== projectClaim.projectBindingDigest ||
        plan.projectBindingDigest !== session.projectBindingDigest ||
        plan.requestDigest !== identity.requestDigest ||
        plan.requestDigest !== projectClaim.requestDigest ||
        plan.requestDigest !== session.requestDigest ||
        identity.subjectDigest !== session.subjectDigest ||
        identity.nonceDigest !== session.nonceDigest ||
        session.issuer !== policy.expectedIssuer ||
        session.audience !== policy.expectedAudience ||
        session.subjectDigest !== policy.authorizedSubjectDigest ||
        session.sessionDigest !== policy.expectedSessionDigest ||
        session.nonceDigest !== policy.expectedNonceDigest ||
        session.issuedAtEpochMs > policy.nowEpochMs ||
        policy.nowEpochMs >= session.expiresAtEpochMs ||
        session.expiresAtEpochMs <= session.issuedAtEpochMs ||
        session.expiresAtEpochMs - session.issuedAtEpochMs > policy.maxSessionAgeMs) {
      return denyAdmission("OFFLINE_ADMISSION_BINDING_INVALID");
    }

    // Correlation digest only: it is not an HMAC, signature or permit.
    const admissionBindingDigest = createHash("sha256")
      .update([
        plan.projectBindingDigest,
        plan.requestDigest,
        session.subjectDigest,
        session.sessionDigest,
        session.nonceDigest,
      ].join(":"), "utf8")
      .digest("hex");

    return {
      status: "admission-evidence-reviewed-offline",
      reason: null,
      requestDigest: plan.requestDigest,
      projectBindingDigest: plan.projectBindingDigest,
      admissionBindingDigest,
      expiresAtEpochMs: session.expiresAtEpochMs,
      synthetic: true, dispatchAllowed: false,
      realIdentityVerified: false, durableStorageVerified: false,
    };
  } catch {
    return denyAdmission("OFFLINE_ADMISSION_REVIEW_UNAVAILABLE");
  }
}

/**
 * Exercise an injected fake claim exactly once, with no retry or pre-read.
 * Only the mock store may guarantee atomicity; this function cannot.
 */
export async function claimGeminiTrustedAdmissionOnceOffline(
  review: GeminiTrustedAdmissionEvidenceReviewV1,
  store: GeminiAdmissionOneUseStoreV1,
): Promise<GeminiAdmissionOneUseReviewV1> {
  try {
    const packet = plainRecord(review);
    if (!packet || !exactKeys(packet, POSITIVE_REVIEW_KEYS) ||
        packet.status !== "admission-evidence-reviewed-offline" ||
        packet.reason !== null || packet.synthetic !== true ||
        packet.dispatchAllowed !== false ||
        packet.realIdentityVerified !== false ||
        packet.durableStorageVerified !== false ||
        !digest(packet.projectBindingDigest) ||
        !digest(packet.requestDigest) ||
        !digest(packet.admissionBindingDigest) ||
        !safeInt(packet.expiresAtEpochMs, 1, Number.MAX_SAFE_INTEGER)) {
      return denyClaim("OFFLINE_ADMISSION_CLAIM_PREFLIGHT_INVALID");
    }

    if (!store || typeof store.claimOnce !== "function") {
      return denyClaim("OFFLINE_ADMISSION_STORE_INVALID");
    }

    // A real store would need atomic project-wide uniqueness across workers
    // and restarts; only a caller-injected simulation exists here.
    const result: unknown = await store.claimOnce({
      projectBindingDigest: packet.projectBindingDigest,
      requestDigest: packet.requestDigest,
      admissionBindingDigest: packet.admissionBindingDigest,
    });

    if (result !== "claimed") {
      return denyClaim("OFFLINE_ADMISSION_CLAIM_UNCONFIRMED");
    }
    return {
      status: "claimed-injected-store-offline",
      reason: null,
      projectBindingDigest: packet.projectBindingDigest,
      requestDigest: packet.requestDigest,
      admissionBindingDigest: packet.admissionBindingDigest,
      synthetic: true, dispatchAllowed: false,
      realIdentityVerified: false, durableStorageVerified: false,
    };
  } catch {
    // Treat ambiguous writes and exceptions as permanently uncertain.
    return denyClaim("OFFLINE_ADMISSION_STORE_UNAVAILABLE");
  }
}
