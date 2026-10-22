import { createHash } from "node:crypto";
import type { GeminiLiveReviewResultV1 } from "@/lib/exploreGeminiLiveReadiness";
import type {
  GeminiTrialPreflightResultV1,
  GeminiProjectTrialReservationV1,
} from "@/lib/exploreGeminiTrialPreflight";

/**
 * E4-B3C-E OFFLINE GREEN — review an exact native-body serialization and
 * sanitize synthetic response fixtures. There is no provider transport,
 * secret reader, API client, durable datastore, HTTP route or live authority.
 * The C/D "approval" data are synthetic; these validations do not prove
 * external provider entitlement, authentic consent or real account identity.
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
      readonly bodyJson: string; // Private local-only review, never log this.
      readonly requestDigest: string;
      readonly projectAlias: string;
      readonly dispatchAllowed: false;
      readonly liveTransportEnabled: false;
    };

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

const TEST_MODEL = "gemini-3.8-flash"; // Fixture label, not verified access.
const MAX_NATIVE_OUTPUT = 256;
const MAX_INPUT_TOKENS = 2048;
const MAX_BODY_CHARS = 65_536;
const MAX_RESPONSE_CHARS = 65_536;
const MAX_MODEL_TEXT_CHARS = 32_768;
const DIGEST_PATTERN = /^[a-f0-9]{64}$/;
const ALIAS_PATTERN = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;

const CHAIN_FIELDS = ["preview", "preflight", "claim"];
const C_FIELDS = ["status", "blockers", "requestBody", "requestDigest", "dispatchAllowed"];
const D_FIELDS = [
  "status", "reason", "requestDigest", "projectAlias",
  "dispatchAllowed", "providerVerified",
];
const CLAIM_FIELDS = [
  "status", "projectAlias", "requestDigest", "dispatchAllowed",
];
const BODY_FIELDS = [
  "model", "system_instruction", "input", "response_format",
  "generation_config", "tools", "store", "stream", "background",
];
const PACKET_FIELDS = [
  "status", "reason", "bodyJson", "requestDigest", "projectAlias",
  "dispatchAllowed", "liveTransportEnabled",
];
const RESPONSE_FIELDS = ["id", "object", "model", "status", "created", "updated", "steps", "usage"];
const USAGE_FIELDS = ["total_input_tokens", "total_output_tokens", "total_tokens"];

function asRecord(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("Invalid offline Gemini trial structure");
  }
  if (Object.getPrototypeOf(input) !== Object.prototype &&
      Object.getPrototypeOf(input) !== null) {
    throw new RangeError("Unexpected offline Gemini object prototype");
  }
  return input as Record<string, unknown>;
}

function exactFields(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  const keys = Object.keys(record);
  return keys.length === allowed.length && keys.every(key => allowed.includes(key));
}

function onlyFields(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(record).every(key => allowed.includes(key));
}

function safeInt(input: unknown, min: number, max: number): input is number {
  return typeof input === "number" && Number.isSafeInteger(input) &&
    input >= min && input <= max;
}

function validDigest(input: unknown): input is string {
  return typeof input === "string" && DIGEST_PATTERN.test(input);
}

function validAlias(input: unknown): input is string {
  return typeof input === "string" && ALIAS_PATTERN.test(input);
}

function sha256(bodyJson: string): string {
  return createHash("sha256").update(bodyJson, "utf8").digest("hex");
}

/** Validate structure and hard limits, without altering the reviewed bytes. */
function approvedBody(raw: unknown): {
  readonly bodyJson: string;
  readonly model: string;
  readonly maxOutputTokens: number;
} | null {
  const body = asRecord(raw);
  if (!exactFields(body, BODY_FIELDS) ||
      body.model !== TEST_MODEL ||
      typeof body.system_instruction !== "string" || !body.system_instruction ||
      typeof body.input !== "string" || !body.input ||
      !Array.isArray(body.tools) || body.tools.length !== 0 ||
      body.store !== false || body.stream !== false ||
      body.background !== false ||
      !Array.isArray(body.response_format) || body.response_format.length !== 1) {
    return null;
  }
  const config = asRecord(body.generation_config);
  if (!exactFields(config, ["max_output_tokens"]) ||
      !safeInt(config.max_output_tokens, 1, MAX_NATIVE_OUTPUT)) {
    return null;
  }
  const format = asRecord(body.response_format[0]);
  if (!exactFields(format, ["type", "mime_type", "schema"]) ||
      format.type !== "text" || format.mime_type !== "application/json") {
    return null;
  }
  const schema = asRecord(format.schema);
  if (!exactFields(schema, ["type", "properties", "required", "additionalProperties"]) ||
      schema.type !== "object" || schema.additionalProperties !== false ||
      !Array.isArray(schema.required)) {
    return null;
  }
  const props = asRecord(schema.properties);
  const names = Object.keys(props);
  if (names.length === 0 || names.length > 64 ||
      schema.required.length !== names.length ||
      !schema.required.every(name => typeof name === "string" && names.includes(name)) ||
      new Set(schema.required).size !== names.length) {
    return null;
  }
  const bodyJson = JSON.stringify(body);
  if (typeof bodyJson !== "string" ||
      bodyJson.length < 1 || bodyJson.length > MAX_BODY_CHARS) {
    return null;
  }
  return {
    bodyJson,
    model: TEST_MODEL,
    maxOutputTokens: config.max_output_tokens,
  };
}

function wireBlocked(reason: string): GeminiNativeTrialWireReviewV1 {
  return {
    status: "blocked", reason, bodyJson: null,
    requestDigest: null, projectAlias: null,
    dispatchAllowed: false, liveTransportEnabled: false,
  };
}

function receiptBlocked(reason: string): GeminiSyntheticTrialReceiptV1 {
  return {
    status: "blocked", reason, requestDigest: null,
    synthetic: true, providerVerified: false, dispatchAllowed: false,
  };
}

/**
 * Preserve the bytes of the C-stage serialized native request only if C, D
 * preflight, and D project-claim artifacts agree on the exact reviewed digest.
 * This produces a private OFFLINE packet; it never grants live transmission.
 */
export function prepareGeminiNativeTrialWireReview(
  input: GeminiNativeTrialWireReviewInputV1,
): GeminiNativeTrialWireReviewV1 {
  try {
    const chain = asRecord(input);
    if (!exactFields(chain, CHAIN_FIELDS)) {
      return wireBlocked("OFFLINE_WIRE_INVALID_CHAIN");
    }
    const preview = asRecord(chain.preview);
    const preflight = asRecord(chain.preflight);
    const claim = asRecord(chain.claim);
    if (!exactFields(preview, C_FIELDS) ||
        preview.status !== "reviewable" ||
        preview.dispatchAllowed !== false ||
        !Array.isArray(preview.blockers) || preview.blockers.length !== 0 ||
        !validDigest(preview.requestDigest) ||
        !exactFields(preflight, D_FIELDS) ||
        preflight.status !== "checklist-ready-offline" ||
        preflight.reason !== null ||
        preflight.providerVerified !== false ||
        preflight.dispatchAllowed !== false ||
        !validDigest(preflight.requestDigest) ||
        !validAlias(preflight.projectAlias) ||
        !exactFields(claim, CLAIM_FIELDS) ||
        claim.status !== "claimed-offline" ||
        claim.dispatchAllowed !== false ||
        !validDigest(claim.requestDigest) ||
        !validAlias(claim.projectAlias) ||
        preview.requestDigest !== preflight.requestDigest ||
        preview.requestDigest !== claim.requestDigest ||
        preflight.projectAlias !== claim.projectAlias) {
      return wireBlocked("OFFLINE_WIRE_APPROVAL_MISMATCH");
    }

    const checked = approvedBody(preview.requestBody);
    if (!checked || sha256(checked.bodyJson) !== preview.requestDigest) {
      return wireBlocked("OFFLINE_WIRE_BODY_CHANGED");
    }
    return {
      status: "native-wire-reviewed-offline",
      reason: null,
      bodyJson: checked.bodyJson,
      requestDigest: preview.requestDigest,
      projectAlias: preflight.projectAlias,
      dispatchAllowed: false,
      liveTransportEnabled: false,
    };
  } catch {
    // Do not leak reviewed request instructions, account data or raw errors.
    return wireBlocked("OFFLINE_WIRE_INVALID_INPUT");
  }
}

/**
 * Validate a private synthetic packet rather than real provider permission.
 * A fake packet is not a cryptographically authenticated approval artifact.
 */
function reviewedPacket(raw: unknown): {
  readonly digest: string;
  readonly model: string;
  readonly maxOutputTokens: number;
} | null {
  const packet = asRecord(raw);
  if (!exactFields(packet, PACKET_FIELDS) ||
      packet.status !== "native-wire-reviewed-offline" ||
      packet.reason !== null ||
      packet.dispatchAllowed !== false ||
      packet.liveTransportEnabled !== false ||
      !validAlias(packet.projectAlias) ||
      !validDigest(packet.requestDigest) ||
      typeof packet.bodyJson !== "string" ||
      packet.bodyJson.length === 0 || packet.bodyJson.length > MAX_BODY_CHARS) {
    return null;
  }
  const parsed: unknown = JSON.parse(packet.bodyJson);
  const checked = approvedBody(parsed);
  // Compare exact JSON bytes: do not silently normalize or reserialize.
  if (!checked || checked.bodyJson !== packet.bodyJson ||
      sha256(packet.bodyJson) !== packet.requestDigest) {
    return null;
  }
  return {
    digest: packet.requestDigest,
    model: checked.model,
    maxOutputTokens: checked.maxOutputTokens,
  };
}

/**
 * This stage reads a SYNTHETIC Interactions-like fixture only. All success
 * output is numeric and marked synthetic; raw text never escapes in a receipt.
 * Actual response authentication, schema-specific semantic checks and usage
 * metering remain out of scope.
 */
export function validateGeminiSyntheticTrialReceipt(
  review: GeminiNativeTrialWireReviewV1,
  rawFixture: unknown,
): GeminiSyntheticTrialReceiptV1 {
  try {
    const packet = reviewedPacket(review);
    if (!packet) return receiptBlocked("OFFLINE_SYNTHETIC_PACKET_INVALID");
    const serialized = JSON.stringify(rawFixture);
    if (typeof serialized !== "string" || serialized.length === 0 ||
        serialized.length > MAX_RESPONSE_CHARS) {
      return receiptBlocked("OFFLINE_SYNTHETIC_RESPONSE_INVALID_SIZE");
    }
    const root = asRecord(rawFixture);
    if (!onlyFields(root, RESPONSE_FIELDS) ||
        root.object !== "interaction" || root.model !== packet.model ||
        root.status !== "completed" ||
        !Array.isArray(root.steps) || root.steps.length !== 1) {
      return receiptBlocked("OFFLINE_SYNTHETIC_INTERACTION_REJECTED");
    }
    const step = asRecord(root.steps[0]);
    if (!exactFields(step, ["type", "content"]) ||
        step.type !== "model_output" ||
        !Array.isArray(step.content) || step.content.length !== 1) {
      return receiptBlocked("OFFLINE_SYNTHETIC_OUTPUT_REJECTED");
    }
    const part = asRecord(step.content[0]);
    if (!exactFields(part, ["type", "text"]) ||
        part.type !== "text" || typeof part.text !== "string" ||
        !part.text.trim() || part.text.length > MAX_MODEL_TEXT_CHARS) {
      return receiptBlocked("OFFLINE_SYNTHETIC_TEXT_REJECTED");
    }
    const output: unknown = JSON.parse(part.text);
    asRecord(output); // JSON object only; no array/scalar/refusal accepted.

    const usage = asRecord(root.usage);
    if (!exactFields(usage, USAGE_FIELDS) ||
        !safeInt(usage.total_input_tokens, 1, MAX_INPUT_TOKENS) ||
        !safeInt(usage.total_output_tokens, 0, packet.maxOutputTokens) ||
        !safeInt(usage.total_tokens, 1, MAX_INPUT_TOKENS + MAX_NATIVE_OUTPUT) ||
        usage.total_tokens !== usage.total_input_tokens + usage.total_output_tokens) {
      return receiptBlocked("OFFLINE_SYNTHETIC_USAGE_REJECTED");
    }
    return {
      status: "synthetic-receipt-validated",
      reason: null,
      requestDigest: packet.digest,
      inputTokens: usage.total_input_tokens,
      outputTokens: usage.total_output_tokens,
      synthetic: true,
      providerVerified: false,
      dispatchAllowed: false,
    };
  } catch {
    return receiptBlocked("OFFLINE_SYNTHETIC_INVALID_INPUT");
  }
}
