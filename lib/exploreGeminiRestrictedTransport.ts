import { createHash } from "node:crypto";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { reviewGeminiNativeResponseFixtureOffline } from "@/lib/exploreGeminiNativeResponseReview";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

/**
 * E4-B3C-I OFFLINE GREEN: synthetic request-plan and mock-response contracts.
 *
 * NOT an HTTP client or transport adapter. No credentials, real network access,
 * endpoint URL, authentic identity, durable database, billing or live dispatch.
 * Positive fixture results are strictly non-authorizing.
 */
export interface GeminiRestrictedTransportPolicyV1 {
  readonly route: "interactions-v1";
  readonly timeoutMs: number;
  readonly maxAttempts: 1;
  readonly allowStreaming: false;
  readonly allowTools: false;
  readonly allowStorage: false;
  readonly allowBackground: false;
}

export interface GeminiRestrictedTransportPlanInputV1 {
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly identity: GeminiTrustedIdentityReviewV1;
  readonly projectClaim: GeminiDurableClaimReviewV1;
  readonly policy: GeminiRestrictedTransportPolicyV1;
}

export type GeminiRestrictedTransportPlanV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly projectBindingDigest: null;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    }
  | {
      readonly status: "restricted-transport-plan-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly route: "interactions-v1";
      readonly timeoutMs: number;
      readonly maxAttempts: 1;
      readonly synthetic: true;
      readonly dispatchAllowed: false;
      readonly realIdentityVerified: false;
      readonly durableStorageVerified: false;
    };

export interface GeminiRestrictedTransportSimulatedOutcomeV1 {
  readonly httpStatus: number;
  readonly timedOut: boolean;
  readonly transportError: boolean;
  readonly responseFixture: unknown; // Caller-injected synthetic fixture only.
}

export interface GeminiRestrictedTransportReceiptInputV1 {
  readonly plan: GeminiRestrictedTransportPlanV1;
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly simulatedOutcome: GeminiRestrictedTransportSimulatedOutcomeV1;
}

export type GeminiRestrictedTransportReceiptV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "restricted-transport-receipt-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly projectBindingDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

const DIGEST_RE = /^[a-f0-9]{64}$/;
const ALIAS_RE = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;
const FIXTURE_MODEL = "gemini-3.8-flash"; // Test model identifier, NOT entitlement.
const MAX_BODY_CHARS = 65_536;
const MIN_TIMEOUT_MS = 1_000;
const MAX_TIMEOUT_MS = 10_000;
const WIRE_KEYS = [
  "status", "reason", "bodyJson", "requestDigest", "projectAlias",
  "dispatchAllowed", "liveTransportEnabled",
] as const;
const BODY_KEYS = [
  "model", "system_instruction", "input", "response_format",
  "generation_config", "tools", "store", "stream", "background",
] as const;
const IDENTITY_KEYS = [
  "status", "reason", "projectBindingDigest", "requestDigest",
  "subjectDigest", "nonceDigest", "dispatchAllowed", "realIdentityVerified",
] as const;
const CLAIM_KEYS = [
  "status", "projectBindingDigest", "requestDigest", "dispatchAllowed",
  "realIdentityVerified", "durableStorageVerified",
] as const;
const POLICY_KEYS = [
  "route", "timeoutMs", "maxAttempts", "allowStreaming", "allowTools",
  "allowStorage", "allowBackground",
] as const;
const PLAN_KEYS = [
  "status", "reason", "requestDigest", "projectBindingDigest",
  "route", "timeoutMs", "maxAttempts", "synthetic",
  "dispatchAllowed", "realIdentityVerified", "durableStorageVerified",
] as const;
const OUTCOME_KEYS = [
  "httpStatus", "timedOut", "transportError", "responseFixture",
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Offline I-stage fixture is not an object");
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("Offline I-stage fixture has an unexpected prototype");
  }
  return value as Record<string, unknown>;
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === keys.length &&
    actual.every(k => keys.includes(k)) &&
    keys.every(k => Object.hasOwn(value, k));
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && DIGEST_RE.test(value);
}

function safeInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) &&
    value >= min && value <= max;
}

function denyPlan(reason: string): GeminiRestrictedTransportPlanV1 {
  return {
    status: "blocked", reason, requestDigest: null,
    projectBindingDigest: null, synthetic: true,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
}

function denyReceipt(reason: string): GeminiRestrictedTransportReceiptV1 {
  return {
    status: "blocked", reason, requestDigest: null,
    synthetic: true, providerVerified: false, dispatchAllowed: false,
  };
}

function checkedWire(value: unknown): { requestDigest: string } | null {
  const wire = asRecord(value);
  if (!hasExactKeys(wire, WIRE_KEYS) ||
      wire.status !== "native-wire-reviewed-offline" ||
      wire.reason !== null ||
      wire.dispatchAllowed !== false ||
      wire.liveTransportEnabled !== false ||
      !isDigest(wire.requestDigest) ||
      typeof wire.projectAlias !== "string" ||
      !ALIAS_RE.test(wire.projectAlias) ||
      typeof wire.bodyJson !== "string" ||
      wire.bodyJson.length === 0 || wire.bodyJson.length > MAX_BODY_CHARS) {
    return null;
  }

  const rawBody: unknown = JSON.parse(wire.bodyJson);
  const body = asRecord(rawBody);
  if (!hasExactKeys(body, BODY_KEYS) ||
      body.model !== FIXTURE_MODEL ||
      typeof body.system_instruction !== "string" || !body.system_instruction ||
      typeof body.input !== "string" || !body.input ||
      !Array.isArray(body.tools) || body.tools.length !== 0 ||
      body.store !== false || body.stream !== false || body.background !== false ||
      !Array.isArray(body.response_format) || body.response_format.length !== 1) {
    return null;
  }

  const config = asRecord(body.generation_config);
  const format = asRecord(body.response_format[0]);
  if (!hasExactKeys(config, ["max_output_tokens"]) ||
      !safeInt(config.max_output_tokens, 1, 256) ||
      !hasExactKeys(format, ["type", "mime_type", "schema"]) ||
      format.type !== "text" || format.mime_type !== "application/json") {
    return null;
  }
  const schema = asRecord(format.schema);
  if (!hasExactKeys(schema, ["type", "properties", "required", "additionalProperties"]) ||
      schema.type !== "object" ||
      schema.additionalProperties !== false ||
      !Array.isArray(schema.required)) {
    return null;
  }
  const properties = asRecord(schema.properties);
  const names = Object.keys(properties);
  if (!names.length || names.length > 64 ||
      schema.required.length !== names.length ||
      !schema.required.every(key => typeof key === "string" && names.includes(key)) ||
      new Set(schema.required).size !== names.length) {
    return null;
  }

  // Re-serialization protects the exact reviewed bytes, not just JSON meaning.
  if (JSON.stringify(body) !== wire.bodyJson ||
      createHash("sha256").update(wire.bodyJson, "utf8").digest("hex") !== wire.requestDigest) {
    return null;
  }
  return { requestDigest: wire.requestDigest };
}

function checkedIdentity(value: unknown): {
  requestDigest: string;
  projectBindingDigest: string;
} | null {
  const identity = asRecord(value);
  if (!hasExactKeys(identity, IDENTITY_KEYS) ||
      identity.status !== "identity-adapter-reviewed-offline" ||
      identity.reason !== null ||
      identity.dispatchAllowed !== false ||
      identity.realIdentityVerified !== false ||
      !isDigest(identity.requestDigest) ||
      !isDigest(identity.projectBindingDigest) ||
      !isDigest(identity.subjectDigest) ||
      !isDigest(identity.nonceDigest)) return null;
  return {
    requestDigest: identity.requestDigest,
    projectBindingDigest: identity.projectBindingDigest,
  };
}

function checkedClaim(value: unknown): {
  requestDigest: string;
  projectBindingDigest: string;
} | null {
  const claim = asRecord(value);
  if (!hasExactKeys(claim, CLAIM_KEYS) ||
      claim.status !== "claimed-injected-atomic-store-offline" ||
      claim.dispatchAllowed !== false ||
      claim.realIdentityVerified !== false ||
      claim.durableStorageVerified !== false ||
      !isDigest(claim.requestDigest) ||
      !isDigest(claim.projectBindingDigest)) return null;
  return {
    requestDigest: claim.requestDigest,
    projectBindingDigest: claim.projectBindingDigest,
  };
}

function checkedPolicy(value: unknown): { timeoutMs: number } | null {
  const policy = asRecord(value);
  if (!hasExactKeys(policy, POLICY_KEYS) ||
      policy.route !== "interactions-v1" ||
      !safeInt(policy.timeoutMs, MIN_TIMEOUT_MS, MAX_TIMEOUT_MS) ||
      policy.maxAttempts !== 1 ||
      policy.allowStreaming !== false ||
      policy.allowTools !== false ||
      policy.allowStorage !== false ||
      policy.allowBackground !== false) return null;
  return { timeoutMs: policy.timeoutMs };
}

/**
 * Review a strict synthetic E/H transport packet. This function does not
 * transmit request bytes and returns NO dispatch permission.
 */
export function prepareGeminiRestrictedTransportPlanOffline(
  input: GeminiRestrictedTransportPlanInputV1,
): GeminiRestrictedTransportPlanV1 {
  try {
    const packet = asRecord(input);
    if (!hasExactKeys(packet, ["wire", "identity", "projectClaim", "policy"])) {
      return denyPlan("OFFLINE_I_PLAN_PACKET_INVALID");
    }
    const wire = checkedWire(packet.wire);
    const identity = checkedIdentity(packet.identity);
    const claim = checkedClaim(packet.projectClaim);
    const policy = checkedPolicy(packet.policy);
    if (!wire || !identity || !claim || !policy ||
        wire.requestDigest !== identity.requestDigest ||
        wire.requestDigest !== claim.requestDigest ||
        identity.projectBindingDigest !== claim.projectBindingDigest) {
      return denyPlan("OFFLINE_I_PLAN_CHAIN_MISMATCH");
    }
    return {
      status: "restricted-transport-plan-reviewed-offline",
      reason: null,
      requestDigest: wire.requestDigest,
      projectBindingDigest: identity.projectBindingDigest,
      route: "interactions-v1",
      timeoutMs: policy.timeoutMs,
      maxAttempts: 1,
      synthetic: true,
      dispatchAllowed: false,
      realIdentityVerified: false,
      durableStorageVerified: false,
    };
  } catch {
    return denyPlan("OFFLINE_I_PLAN_INVALID_FIXTURE");
  }
}

function checkedPlan(value: unknown): {
  requestDigest: string;
  projectBindingDigest: string;
} | null {
  const plan = asRecord(value);
  if (!hasExactKeys(plan, PLAN_KEYS) ||
      plan.status !== "restricted-transport-plan-reviewed-offline" ||
      plan.reason !== null ||
      !isDigest(plan.requestDigest) ||
      !isDigest(plan.projectBindingDigest) ||
      plan.route !== "interactions-v1" ||
      !safeInt(plan.timeoutMs, MIN_TIMEOUT_MS, MAX_TIMEOUT_MS) ||
      plan.maxAttempts !== 1 ||
      plan.synthetic !== true ||
      plan.dispatchAllowed !== false ||
      plan.realIdentityVerified !== false ||
      plan.durableStorageVerified !== false) return null;
  return {
    requestDigest: plan.requestDigest,
    projectBindingDigest: plan.projectBindingDigest,
  };
}

/**
 * Classify one caller-supplied mock HTTP outcome, using the frozen G-stage
 * offline fixture reviewer. Not evidence of a real response or billable usage.
 */
export function reviewGeminiRestrictedTransportReceiptOffline(
  input: GeminiRestrictedTransportReceiptInputV1,
): GeminiRestrictedTransportReceiptV1 {
  try {
    const packet = asRecord(input);
    if (!hasExactKeys(packet, ["plan", "wire", "simulatedOutcome"])) {
      return denyReceipt("OFFLINE_I_RECEIPT_PACKET_INVALID");
    }
    const plan = checkedPlan(packet.plan);
    const wire = checkedWire(packet.wire);
    if (!plan || !wire || plan.requestDigest !== wire.requestDigest) {
      return denyReceipt("OFFLINE_I_RECEIPT_CHAIN_MISMATCH");
    }

    const simulated = asRecord(packet.simulatedOutcome);
    if (!hasExactKeys(simulated, OUTCOME_KEYS) ||
        simulated.httpStatus !== 200 ||
        simulated.timedOut !== false ||
        simulated.transportError !== false) {
      return denyReceipt("OFFLINE_I_SIMULATED_HTTP_REJECTED");
    }

    const checked = reviewGeminiNativeResponseFixtureOffline(
      packet.wire as GeminiNativeTrialWireReviewV1,
      simulated.responseFixture,
    );
    if (checked.status !== "native-response-fixture-reviewed-offline" ||
        checked.requestDigest !== plan.requestDigest ||
        checked.synthetic !== true ||
        checked.providerVerified !== false ||
        checked.dispatchAllowed !== false ||
        checked.toolUseTokens !== 0) {
      return denyReceipt("OFFLINE_I_RESPONSE_FIXTURE_REJECTED");
    }
    return {
      status: "restricted-transport-receipt-reviewed-offline",
      reason: null,
      requestDigest: plan.requestDigest,
      projectBindingDigest: plan.projectBindingDigest,
      inputTokens: checked.inputTokens,
      outputTokens: checked.outputTokens,
      thoughtTokens: checked.thoughtTokens,
      cachedTokens: checked.cachedTokens,
      totalTokens: checked.totalTokens,
      synthetic: true,
      providerVerified: false,
      dispatchAllowed: false,
    };
  } catch {
    return denyReceipt("OFFLINE_I_RECEIPT_INVALID_FIXTURE");
  }
}
