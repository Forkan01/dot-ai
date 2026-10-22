import { createHash } from "node:crypto";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { reviewGeminiNativeResponseFixtureOffline } from "@/lib/exploreGeminiNativeResponseReview";

/**
 * E4-B3C-N: REAL-API-SHAPED transport adapter, live dispatch LOCKED.
 * No caller-controlled value can open the network path in this revision.
 *
 * This module must remain unreferenced by all DOT API routes and client UI.
 * Do not change the two independent locks without newly reviewed server-side
 * authorization and project-wide one-use enforcement plus user consent.
 */
const STABLE_INTERACTIONS_URL =
  "https://generativelanguage.googleapis.com/v1/interactions";
const TESTED_MODEL = "gemini-3.8-flash";
const MAX_WIRE_BYTES = 8192;
const MAX_INPUT_CHARS = 800;
const MAX_INSTRUCTION_CHARS = 1200;
const MAX_OUTPUT_TOKENS = 128;
const DEADLINE_MS = 5000;
const MAX_RESPONSE_BYTES = 65536;
const DIGEST = /^[a-f0-9]{64}$/;
const ALIAS = /^[a-z](?:[a-z0-9-]{1,62}[a-z0-9])$/;

// LOCK 1: no live trial is compiled/armed by this stage.
const LIVE_DISPATCH_ARMED = false;

// LOCK 2: there is not yet any real developer-auth and consent verifier.
// This must NOT be replaced by a caller-supplied Boolean or a mock K receipt.
function trustedLocalTrialAuthorizationAvailable(_evidence: unknown): boolean {
  void _evidence;
  return false;
}

export type GeminiSingleTrialPreviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly model: null;
      readonly outputCap: null;
      readonly timeoutMs: null;
      readonly dispatchAllowed: false;
      readonly synthetic: true;
    }
  | {
      readonly status: "single-trial-preview-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly model: typeof TESTED_MODEL;
      readonly outputCap: number;
      readonly timeoutMs: typeof DEADLINE_MS;
      readonly dispatchAllowed: false;
      readonly synthetic: true;
    };

export type GeminiTrialNativeReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly inputTokens: null;
      readonly outputTokens: null;
      readonly thoughtTokens: null;
      readonly cachedTokens: null;
      readonly totalTokens: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "native-response-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

export interface GeminiDormantTrialInputV1 {
  readonly wire: GeminiNativeTrialWireReviewV1;
  /** Optional only for a FUTURE separately authorized local invocation. */
  readonly apiKey?: string;
  /** This version never accepts evidence of real authorization. */
  readonly authorizationEvidence?: unknown;
}

export type GeminiDormantTrialResultV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly networkRequests: 0 | "possibly-one";
      readonly dispatchAllowed: false;
      readonly providerVerified: false;
    }
  | {
      readonly status: "reviewed-real-provider-response";
      readonly reason: null;
      readonly networkRequests: 1;
      readonly requestDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly totalTokens: number;
      readonly dispatchAllowed: false;
      readonly providerVerified: true;
    };

function plain(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null
    ? value as Record<string, unknown> : null;
}
function exact(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key));
}
function blockedPreview(reason: string): GeminiSingleTrialPreviewV1 {
  return {
    status: "blocked", reason, requestDigest: null, model: null,
    outputCap: null, timeoutMs: null, synthetic: true, dispatchAllowed: false,
  };
}
function blockedNative(reason: string): GeminiTrialNativeReviewV1 {
  return {
    status: "blocked", reason, requestDigest: null, inputTokens: null,
    outputTokens: null, thoughtTokens: null, cachedTokens: null,
    totalTokens: null, synthetic: true, providerVerified: false,
    dispatchAllowed: false,
  };
}
function blockedDispatch(
  reason: string, networkRequests: 0 | "possibly-one" = 0,
): GeminiDormantTrialResultV1 {
  return {
    status: "blocked", reason, networkRequests,
    dispatchAllowed: false, providerVerified: false,
  };
}

/**
 * Strictly validate an EXISTING frozen E-stage synthetic wire, without
 * granting authority or returning raw body bytes to callers.
 */
function reviewedWire(wire: unknown): {
  readonly body: string;
  readonly requestDigest: string;
  readonly outputCap: number;
} | null {
  const data = plain(wire);
  if (!data || !exact(data, [
    "status", "reason", "bodyJson", "requestDigest", "projectAlias",
    "dispatchAllowed", "liveTransportEnabled",
  ]) || data.status !== "native-wire-reviewed-offline" ||
    data.reason !== null || data.dispatchAllowed !== false ||
    data.liveTransportEnabled !== false ||
    typeof data.projectAlias !== "string" || !ALIAS.test(data.projectAlias) ||
    typeof data.requestDigest !== "string" || !DIGEST.test(data.requestDigest) ||
    typeof data.bodyJson !== "string" ||
    Buffer.byteLength(data.bodyJson, "utf8") > MAX_WIRE_BYTES) return null;

  const parsed: unknown = JSON.parse(data.bodyJson);
  const body = plain(parsed);
  if (!body || !exact(body, [
    "model", "system_instruction", "input", "response_format",
    "generation_config", "tools", "store", "stream", "background",
  ]) || body.model !== TESTED_MODEL ||
    typeof body.input !== "string" || !body.input.trim() ||
    body.input.length > MAX_INPUT_CHARS ||
    typeof body.system_instruction !== "string" ||
    !body.system_instruction.trim() ||
    body.system_instruction.length > MAX_INSTRUCTION_CHARS ||
    !Array.isArray(body.tools) || body.tools.length !== 0 ||
    body.store !== false || body.stream !== false ||
    body.background !== false ||
    !Array.isArray(body.response_format) ||
    body.response_format.length !== 1) return null;

  const config = plain(body.generation_config);
  const format = plain(body.response_format[0]);
  if (!config || !exact(config, ["max_output_tokens"]) ||
    !Number.isSafeInteger(config.max_output_tokens) ||
    (config.max_output_tokens as number) < 1 ||
    (config.max_output_tokens as number) > MAX_OUTPUT_TOKENS ||
    !format || !exact(format, ["type", "mime_type", "schema"]) ||
    format.type !== "text" || format.mime_type !== "application/json") {
    return null;
  }
  const schema = plain(format.schema);
  const props = schema ? plain(schema.properties) : null;
  if (!schema || !exact(schema, [
    "type", "properties", "required", "additionalProperties",
  ]) || schema.type !== "object" || schema.additionalProperties !== false ||
    !props || Object.keys(props).length === 0 ||
    Object.keys(props).length > 8 ||
    !Array.isArray(schema.required) ||
    schema.required.length !== Object.keys(props).length ||
    !schema.required.every(x => typeof x === "string" && Object.hasOwn(props, x)) ||
    new Set(schema.required).size !== schema.required.length) return null;

  const canonical = JSON.stringify(body);
  if (canonical !== data.bodyJson ||
    createHash("sha256").update(data.bodyJson, "utf8").digest("hex") !==
      data.requestDigest) return null;
  return {
    body: data.bodyJson,
    requestDigest: data.requestDigest,
    outputCap: config.max_output_tokens as number,
  };
}

/** Preflight-only: never reads a key or exposes the prompt/serialized body. */
export function previewRestrictedGeminiSingleTrialOffline(
  wire: GeminiNativeTrialWireReviewV1,
): GeminiSingleTrialPreviewV1 {
  try {
    const checked = reviewedWire(wire);
    if (!checked) return blockedPreview("N_RESTRICTED_WIRE_REJECTED");
    return {
      status: "single-trial-preview-offline", reason: null,
      requestDigest: checked.requestDigest, model: TESTED_MODEL,
      outputCap: checked.outputCap, timeoutMs: DEADLINE_MS,
      synthetic: true, dispatchAllowed: false,
    };
  } catch {
    return blockedPreview("N_RESTRICTED_WIRE_INVALID");
  }
}

/**
 * Diagnostic validator for an INJECTED response fixture only.
 * It cannot prove provider origin, billing usage or a live connection.
 */
export function reviewSingleTrialNativeFixtureOffline(
  wire: GeminiNativeTrialWireReviewV1,
  fixture: unknown,
): GeminiTrialNativeReviewV1 {
  try {
    if (previewRestrictedGeminiSingleTrialOffline(wire).status !==
      "single-trial-preview-offline") {
      return blockedNative("N_RESPONSE_WIRE_REJECTED");
    }
    const reviewed = reviewGeminiNativeResponseFixtureOffline(wire, fixture);
    if (reviewed.status !== "native-response-fixture-reviewed-offline" ||
      reviewed.dispatchAllowed !== false || reviewed.synthetic !== true ||
      reviewed.providerVerified !== false || reviewed.toolUseTokens !== 0) {
      return blockedNative("N_NATIVE_RESPONSE_REJECTED");
    }
    return {
      status: "native-response-reviewed-offline", reason: null,
      requestDigest: reviewed.requestDigest,
      inputTokens: reviewed.inputTokens,
      outputTokens: reviewed.outputTokens,
      thoughtTokens: reviewed.thoughtTokens,
      cachedTokens: reviewed.cachedTokens,
      totalTokens: reviewed.totalTokens,
      synthetic: true, providerVerified: false, dispatchAllowed: false,
    };
  } catch {
    return blockedNative("N_NATIVE_RESPONSE_INVALID");
  }
}

/**
 * DORMANT live entrypoint. Even if a caller passes an API key, fake consent
 * packet or a valid mock K result, neither lock can be satisfied here.
 * This function never calls fetch in the current revision.
 */
export async function attemptRestrictedGeminiSingleTrial(
  input: GeminiDormantTrialInputV1,
): Promise<GeminiDormantTrialResultV1> {
  // Both requirements must eventually be replaced by separate reviewed,
  // server-owned authority and durable project-wide single-use enforcement.
  if (!LIVE_DISPATCH_ARMED ||
      !trustedLocalTrialAuthorizationAvailable(input?.authorizationEvidence)) {
    return blockedDispatch("N_REAL_DISPATCH_NOT_AUTHORIZED");
  }
  try {
    const wire = reviewedWire(input.wire);
    if (!wire || typeof input.apiKey !== "string" ||
      !input.apiKey || input.apiKey.length > 2048 ||
      /[\r\n]/.test(input.apiKey)) {
      return blockedDispatch("N_REAL_TRIAL_REQUEST_INVALID");
    }

    // This future-only private code has no path from the current public API.
    const raw = await sendExactlyOneRequest(wire.body, input.apiKey);
    if (raw === null) return blockedDispatch("N_REAL_RESPONSE_REJECTED", "possibly-one");
    const reviewed = reviewSingleTrialNativeFixtureOffline(input.wire, raw);
    if (reviewed.status !== "native-response-reviewed-offline" ||
      reviewed.requestDigest !== wire.requestDigest) {
      return blockedDispatch("N_REAL_RESPONSE_INVALID", "possibly-one");
    }
    return {
      status: "reviewed-real-provider-response", reason: null,
      networkRequests: 1, requestDigest: wire.requestDigest,
      inputTokens: reviewed.inputTokens,
      outputTokens: reviewed.outputTokens,
      thoughtTokens: reviewed.thoughtTokens,
      cachedTokens: reviewed.cachedTokens,
      totalTokens: reviewed.totalTokens,
      dispatchAllowed: false, providerVerified: true,
    };
  } catch {
    // Once armed, a thrown transport exception might follow an actual send.
    // Never retry. No prompt, token, error body, or API key leaves this block.
    return blockedDispatch("N_REAL_TRIAL_UNCONFIRMED", "possibly-one");
  }
}

/**
 * Private, single-POST transport implementation, compiled but unreachable.
 * No SDK, no redirects, no cookies, no retry, no streaming response.
 */
async function sendExactlyOneRequest(
  bodyJson: string,
  apiKey: string,
): Promise<unknown | null> {
  const response = await fetch(STABLE_INTERACTIONS_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: bodyJson,
    signal: AbortSignal.timeout(DEADLINE_MS),
    redirect: "error",
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (response.status !== 200 ||
    !response.headers.get("content-type")?.toLowerCase().startsWith(
      "application/json",
    ) || !response.body) return null;

  // Stream-read with a hard byte bound: do not allocate arbitrary responses.
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let used = 0;
  try {
    while (true) {
      const piece = await reader.read();
      if (piece.done) break;
      used += piece.value.byteLength;
      if (used > MAX_RESPONSE_BYTES) return null;
      chunks.push(piece.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const combined = new Uint8Array(used);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(combined);
  return JSON.parse(text) as unknown;
}
