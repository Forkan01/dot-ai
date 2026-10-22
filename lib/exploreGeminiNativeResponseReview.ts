import { createHash } from "node:crypto";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";

/**
 * E4-B3C-G OFFLINE GREEN — synthetic native Interactions fixture review.
 * This module is NOT a provider client, provider identity verifier,
 * trusted usage meter, billing receipt, or a dispatch authorization.
 * No network transport, secrets, real storage or app/route integrations.
 */
export type GeminiNativeResponseFixtureReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "native-response-fixture-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly toolUseTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

const TEST_MODEL = "gemini-3.8-flash"; // Fixture only. No entitlement is asserted.
const SHA256_RE = /^[a-f0-9]{64}$/;
const PROJECT_ALIAS_RE = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;
const MAX_BODY_CHARS = 65_536;
const MAX_FIXTURE_CHARS = 65_536;
const MAX_TEXT_CHARS = 32_768;
const MAX_INPUT_TOKENS = 2_048;
const MAX_OUTPUT_TOKENS = 256;
const MAX_THOUGHT_TOKENS = 32_768;
const MAX_TOTAL_TOKENS = MAX_INPUT_TOKENS + MAX_OUTPUT_TOKENS + MAX_THOUGHT_TOKENS + 4_096;
const MAX_MODALITIES = 4;

const WIRE_KEYS = [
  "status", "reason", "bodyJson", "requestDigest", "projectAlias",
  "dispatchAllowed", "liveTransportEnabled",
];
const BODY_KEYS = [
  "model", "system_instruction", "input", "response_format",
  "generation_config", "tools", "store", "stream", "background",
];
const SCHEMA_KEYS = ["type", "properties", "required", "additionalProperties"];
const RESPONSE_KEYS = [
  "object", "id", "model", "created", "updated", "status", "steps", "usage",
];
const USAGE_KEYS = [
  "total_input_tokens", "total_output_tokens", "total_thought_tokens",
  "total_cached_tokens", "total_tool_use_tokens", "total_tokens",
  "input_tokens_by_modality",
];

function plainRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Offline Gemini fixture is not a plain record");
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    throw new RangeError("Offline Gemini fixture has unexpected prototype");
  }
  return value as Record<string, unknown>;
}

function exactly(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === keys.length && actual.every(key => keys.includes(key));
}

function only(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every(key => keys.includes(key));
}

function safeInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) &&
    value >= min && value <= max;
}

function digest(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function deny(reason: string): GeminiNativeResponseFixtureReviewV1 {
  return {
    status: "blocked", reason, requestDigest: null,
    synthetic: true, providerVerified: false, dispatchAllowed: false,
  };
}

/** Check the exact prior E-stage offline body and never generate a new one. */
function reviewedWire(raw: unknown): {
  readonly requestDigest: string;
  readonly model: string;
  readonly maxOutputTokens: number;
} | null {
  const wire = plainRecord(raw);
  if (!exactly(wire, WIRE_KEYS) ||
      wire.status !== "native-wire-reviewed-offline" ||
      wire.reason !== null ||
      wire.dispatchAllowed !== false ||
      wire.liveTransportEnabled !== false ||
      typeof wire.requestDigest !== "string" ||
      !SHA256_RE.test(wire.requestDigest) ||
      typeof wire.projectAlias !== "string" ||
      !PROJECT_ALIAS_RE.test(wire.projectAlias) ||
      typeof wire.bodyJson !== "string" ||
      !wire.bodyJson || wire.bodyJson.length > MAX_BODY_CHARS) {
    return null;
  }

  const rawBody: unknown = JSON.parse(wire.bodyJson);
  const body = plainRecord(rawBody);
  if (!exactly(body, BODY_KEYS) ||
      body.model !== TEST_MODEL ||
      typeof body.system_instruction !== "string" || !body.system_instruction ||
      typeof body.input !== "string" || !body.input ||
      !Array.isArray(body.response_format) || body.response_format.length !== 1 ||
      !Array.isArray(body.tools) || body.tools.length !== 0 ||
      body.store !== false || body.stream !== false ||
      body.background !== false) {
    return null;
  }

  const generation = plainRecord(body.generation_config);
  const format = plainRecord(body.response_format[0]);
  if (!exactly(generation, ["max_output_tokens"]) ||
      !safeInt(generation.max_output_tokens, 1, MAX_OUTPUT_TOKENS) ||
      !exactly(format, ["type", "mime_type", "schema"]) ||
      format.type !== "text" || format.mime_type !== "application/json") {
    return null;
  }

  const schema = plainRecord(format.schema);
  if (!exactly(schema, SCHEMA_KEYS) ||
      schema.type !== "object" ||
      schema.additionalProperties !== false ||
      !Array.isArray(schema.required)) {
    return null;
  }
  const properties = plainRecord(schema.properties);
  const names = Object.keys(properties);
  if (!names.length || names.length > 64 ||
      schema.required.length !== names.length ||
      !schema.required.every(name => typeof name === "string" && names.includes(name)) ||
      new Set(schema.required).size !== names.length) {
    return null;
  }

  // A JSON reserialization MUST match the reviewed bytes byte-for-byte.
  if (JSON.stringify(body) !== wire.bodyJson || digest(wire.bodyJson) !== wire.requestDigest) {
    return null;
  }
  return {
    requestDigest: wire.requestDigest,
    model: TEST_MODEL,
    maxOutputTokens: generation.max_output_tokens,
  };
}

function numericUsage(raw: unknown, outputCap: number): {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly thoughtTokens: number;
  readonly cachedTokens: number;
  readonly toolUseTokens: number;
  readonly totalTokens: number;
} | null {
  const usage = plainRecord(raw);
  if (!only(usage, USAGE_KEYS) ||
      !Object.hasOwn(usage, "total_input_tokens") ||
      !Object.hasOwn(usage, "total_output_tokens") ||
      !Object.hasOwn(usage, "total_tokens")) {
    return null;
  }

  const thoughtTokens = Object.hasOwn(usage, "total_thought_tokens")
    ? usage.total_thought_tokens : 0;
  const cachedTokens = Object.hasOwn(usage, "total_cached_tokens")
    ? usage.total_cached_tokens : 0;
  const toolUseTokens = Object.hasOwn(usage, "total_tool_use_tokens")
    ? usage.total_tool_use_tokens : 0;

  if (!safeInt(usage.total_input_tokens, 1, MAX_INPUT_TOKENS) ||
      !safeInt(usage.total_output_tokens, 0, outputCap) ||
      !safeInt(thoughtTokens, 0, MAX_THOUGHT_TOKENS) ||
      !safeInt(cachedTokens, 0, usage.total_input_tokens) ||
      !safeInt(toolUseTokens, 0, 0) || // The reviewed request has no tools.
      !safeInt(usage.total_tokens, 1, MAX_TOTAL_TOKENS) ||
      usage.total_tokens < usage.total_input_tokens +
        usage.total_output_tokens + thoughtTokens) {
    return null;
  }

  if (Object.hasOwn(usage, "input_tokens_by_modality")) {
    const parts = usage.input_tokens_by_modality;
    if (!Array.isArray(parts) || parts.length === 0 ||
        parts.length > MAX_MODALITIES) {
      return null;
    }
    let modalityTokens = 0;
    const seen = new Set<string>();
    for (const entry of parts) {
      const part = plainRecord(entry);
      if (!exactly(part, ["modality", "tokens"]) ||
          part.modality !== "text" ||
          seen.has(part.modality) ||
          !safeInt(part.tokens, 0, usage.total_input_tokens)) {
        return null;
      }
      seen.add(part.modality);
      modalityTokens += part.tokens;
      if (modalityTokens > usage.total_input_tokens) return null;
    }
  }

  return {
    inputTokens: usage.total_input_tokens,
    outputTokens: usage.total_output_tokens,
    thoughtTokens,
    cachedTokens,
    toolUseTokens,
    totalTokens: usage.total_tokens,
  };
}

/**
 * OFFLINE ONLY. Validate an injected Interactions-like resource and return
 * sanitized, bounded usage counters. This does not prove provider authenticity,
 * billing usage, or compliance with any live service schema.
 */
export function reviewGeminiNativeResponseFixtureOffline(
  wire: GeminiNativeTrialWireReviewV1,
  rawFixture: unknown,
): GeminiNativeResponseFixtureReviewV1 {
  try {
    const approved = reviewedWire(wire);
    if (!approved) return deny("OFFLINE_NATIVE_WIRE_INVALID");

    // Check serialization size before traversing fields; never retain output.
    const serialized = JSON.stringify(rawFixture);
    if (typeof serialized !== "string" ||
        serialized.length < 1 || serialized.length > MAX_FIXTURE_CHARS) {
      return deny("OFFLINE_NATIVE_RESPONSE_SIZE");
    }
    const response = plainRecord(rawFixture);
    if (!only(response, RESPONSE_KEYS) ||
        response.object !== "interaction" ||
        response.model !== approved.model ||
        response.status !== "completed" ||
        !Array.isArray(response.steps) || response.steps.length !== 1) {
      return deny("OFFLINE_NATIVE_RESPONSE_INVALID");
    }

    // Optional envelope metadata is synthetic and is never returned.
    if ((Object.hasOwn(response, "id") &&
         (typeof response.id !== "string" || response.id.length < 1 || response.id.length > 256)) ||
        (Object.hasOwn(response, "created") &&
         (typeof response.created !== "string" || response.created.length > 128)) ||
        (Object.hasOwn(response, "updated") &&
         (typeof response.updated !== "string" || response.updated.length > 128))) {
      return deny("OFFLINE_NATIVE_METADATA_INVALID");
    }

    const step = plainRecord(response.steps[0]);
    if (!exactly(step, ["type", "content"]) ||
        step.type !== "model_output" ||
        !Array.isArray(step.content) || step.content.length !== 1) {
      return deny("OFFLINE_NATIVE_STEP_INVALID");
    }
    const part = plainRecord(step.content[0]);
    if (!exactly(part, ["type", "text"]) ||
        part.type !== "text" ||
        typeof part.text !== "string" ||
        !part.text.trim() || part.text.length > MAX_TEXT_CHARS) {
      return deny("OFFLINE_NATIVE_TEXT_INVALID");
    }

    // Require a JSON object, not scalar/array/refusal; never return the text.
    plainRecord(JSON.parse(part.text));
    const measured = numericUsage(response.usage, approved.maxOutputTokens);
    if (!measured) return deny("OFFLINE_NATIVE_USAGE_INVALID");

    return {
      status: "native-response-fixture-reviewed-offline",
      reason: null,
      requestDigest: approved.requestDigest,
      ...measured,
      synthetic: true,
      providerVerified: false,
      dispatchAllowed: false,
    };
  } catch {
    // Fail closed without leaking fixture text, prompts or parse errors.
    return deny("OFFLINE_NATIVE_FIXTURE_INVALID");
  }
}
