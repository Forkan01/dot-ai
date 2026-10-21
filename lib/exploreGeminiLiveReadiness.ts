import { createHash } from "node:crypto";
import {
  buildExploreAiMockPayload,
  type ExploreAiMockProviderPayloadV1,
} from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

/**
 * E4-B3C-C OFFLINE GREEN — pure developer review and injected ledger only.
 * Neither public API access nor actual provider calls are available here.
 * All account reviews and test timestamps remain unverifiable attestations.
 */
export interface GeminiDeveloperAccountReviewV1 {
  readonly manuallyReviewedAiStudio: boolean;
  readonly model: string;
  readonly tier: "unknown" | "free" | "paid";
  readonly remainingRequestsPerMinute: number;
  readonly remainingRequestsPerDay: number;
  readonly remainingInputTokensPerMinute: number;
  readonly billingReviewed: boolean;
  readonly termsReviewed: boolean;
  readonly dataUseReviewed: boolean;
  readonly adultDeveloperOnly: boolean;
  readonly publicEeaClient: boolean;
  readonly mayReachUnder18: boolean;
}

export interface GeminiLiveReviewOptionsV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly model: string;
  readonly account: GeminiDeveloperAccountReviewV1 | null;
  readonly countedInputTokens: number;
  readonly maxInputTokens: number;
  readonly maxNativeOutputTokens: number;
}

export type GeminiLiveReviewResultV1 =
  | {
      readonly status: "blocked";
      readonly blockers: readonly string[];
      readonly requestBody: null;
      readonly requestDigest: null;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "reviewable";
      readonly blockers: readonly [];
      readonly requestBody: Record<string, unknown>;
      readonly requestDigest: string;
      readonly dispatchAllowed: false;
    };

const TEST_MODEL = "gemini-3.8-flash"; // Fixture, NOT an account entitlement.
const FIXED_INTENT = {
  mode: "explain-object" as const,
  prompt: "Explain the switch in this circuit.",
  lessonId: "circuit-components",
  objectId: "switch",
};
const ACCOUNT_KEYS = [
  "manuallyReviewedAiStudio", "model", "tier",
  "remainingRequestsPerMinute", "remainingRequestsPerDay",
  "remainingInputTokensPerMinute", "billingReviewed", "termsReviewed",
  "dataUseReviewed", "adultDeveloperOnly", "publicEeaClient", "mayReachUnder18",
] as const;
const OPTION_KEYS = [
  "enabled", "isDevelopment", "model", "account", "countedInputTokens",
  "maxInputTokens", "maxNativeOutputTokens",
] as const;
const SCHEMA_KEYS = [
  "type", "enum", "properties", "required", "additionalProperties", "items",
] as const;

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Offline review requires a record");
  }
  if (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null) {
    throw new RangeError("Unexpected offline review record prototype");
  }
  return value as Record<string, unknown>;
}

function exactKeys(
  value: Record<string, unknown>,
  expected: readonly string[],
): boolean {
  const keys = Object.keys(value);
  return keys.length === expected.length &&
    keys.every(key => expected.includes(key));
}

function onlyKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= min && value <= max;
}

function blocked(reason: string): GeminiLiveReviewResultV1 {
  return {
    status: "blocked", blockers: [reason],
    requestBody: null, requestDigest: null, dispatchAllowed: false,
  };
}

/** Simulated counters and attestations do not prove actual provider quota. */
function reviewAccount(
  candidate: unknown,
  model: string,
  inputTokens: number,
): boolean {
  const account = record(candidate);
  return exactKeys(account, ACCOUNT_KEYS) &&
    account.manuallyReviewedAiStudio === true &&
    account.model === model &&
    (account.tier === "free" || account.tier === "paid") &&
    integer(account.remainingRequestsPerMinute, 1, Number.MAX_SAFE_INTEGER) &&
    integer(account.remainingRequestsPerDay, 1, Number.MAX_SAFE_INTEGER) &&
    integer(account.remainingInputTokensPerMinute, inputTokens, Number.MAX_SAFE_INTEGER) &&
    account.billingReviewed === true &&
    account.termsReviewed === true &&
    account.dataUseReviewed === true &&
    account.adultDeveloperOnly === true &&
    account.publicEeaClient === false &&
    account.mayReachUnder18 === false;
}

/**
 * Duplicate the existing accepted offline Gemini schema subset locally,
 * without importing/modifying its frozen HTTP transport. Strictly refuse
 * unknown keywords, extra fields and nested schemas outside the subset.
 */
function nativeSchema(value: unknown, depth = 0): Record<string, unknown> {
  if (depth > 24) throw new RangeError("Schema nesting exceeds review cap");
  const schema = record(value);
  if (!onlyKeys(schema, SCHEMA_KEYS)) throw new RangeError("Unknown schema field");
  const type = schema.type;
  const nullable = Array.isArray(type) && type.length === 2 &&
    type[0] === "string" && type[1] === "null";
  const allowed = ["string", "number", "integer", "boolean", "object", "array"];
  if (!(typeof type === "string" && allowed.includes(type)) && !nullable) {
    throw new RangeError("Invalid Gemini schema type");
  }
  const out: Record<string, unknown> = {
    type: nullable ? ["string", "null"] : type,
  };
  if (schema.enum !== undefined) {
    if (nullable || (type !== "string" && type !== "integer") ||
        !Array.isArray(schema.enum) || schema.enum.length === 0 ||
        schema.enum.some(value => type === "string"
          ? typeof value !== "string"
          : !integer(value, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER))) {
      throw new RangeError("Invalid enum schema");
    }
    out.enum = [...schema.enum];
  }
  if (type === "object") {
    const props = record(schema.properties);
    const fields = Object.keys(props);
    if (fields.length === 0 || fields.length > 64 ||
        !Array.isArray(schema.required) ||
        schema.required.length !== fields.length ||
        schema.required.some(key => typeof key !== "string" || !fields.includes(key)) ||
        new Set(schema.required).size !== fields.length ||
        schema.additionalProperties !== false || schema.items !== undefined) {
      throw new RangeError("Invalid object schema");
    }
    const converted: Record<string, unknown> = {};
    for (const field of fields) converted[field] = nativeSchema(props[field], depth + 1);
    out.properties = converted;
    out.required = [...schema.required];
    out.additionalProperties = false;
  } else if (type === "array") {
    if (schema.items === undefined || schema.properties !== undefined ||
        schema.required !== undefined || schema.additionalProperties !== undefined) {
      throw new RangeError("Invalid array schema");
    }
    out.items = nativeSchema(schema.items, depth + 1);
  } else if (schema.properties !== undefined || schema.required !== undefined ||
             schema.additionalProperties !== undefined || schema.items !== undefined) {
    throw new RangeError("Invalid scalar schema");
  }
  return out;
}

function sha256(serialized: string): string {
  return createHash("sha256").update(serialized, "utf8").digest("hex");
}

/**
 * Reviewable means ONLY a frozen, offline provider-body proposal.
 * The fixed teaching example is regenerated from DOT's trusted fixture.
 */
export function prepareGeminiLiveTrialReview(
  payload: ExploreAiMockProviderPayloadV1,
  options: GeminiLiveReviewOptionsV1,
): GeminiLiveReviewResultV1 {
  try {
    const opts = record(options);
    if (!exactKeys(opts, OPTION_KEYS) ||
        opts.enabled !== true || opts.isDevelopment !== true ||
        opts.model !== TEST_MODEL ||
        !integer(opts.countedInputTokens, 1, 2048) ||
        !integer(opts.maxInputTokens, 1, 2048) ||
        opts.countedInputTokens > opts.maxInputTokens ||
        !integer(opts.maxNativeOutputTokens, 1, 256)) {
      return blocked("OFFLINE_REVIEW_POLICY_DENIED");
    }
    if (!reviewAccount(opts.account, TEST_MODEL, opts.countedInputTokens)) {
      return blocked("OFFLINE_ACCOUNT_REVIEW_REQUIRED");
    }

    // Match the ENTIRE canonical payload, including role order, text schema,
    // no tools, store=false and the existing 4096 legacy planning allowance.
    // That planning allowance is NEVER used as the provider-native limit.
    const trusted = buildExploreAiMockPayload(FIXED_INTENT, getExploreLessonFixture);
    record(payload);
    if (JSON.stringify(payload) !== JSON.stringify(trusted)) {
      return blocked("OFFLINE_CANONICAL_PAYLOAD_REQUIRED");
    }
    const schema = nativeSchema(trusted.text.format.schema);
    const requestBody: Record<string, unknown> = {
      model: TEST_MODEL,
      system_instruction: trusted.input[0].content,
      input: trusted.input[1].content,
      response_format: [{ type: "text", mime_type: "application/json", schema }],
      generation_config: { max_output_tokens: opts.maxNativeOutputTokens },
      tools: [],
      store: false,
      stream: false,
      background: false,
    };
    const serialized = JSON.stringify(requestBody);
    return {
      status: "reviewable", blockers: [],
      requestBody, requestDigest: sha256(serialized), dispatchAllowed: false,
    };
  } catch {
    // No raw context, account details or callback errors reach the caller.
    return blocked("OFFLINE_REVIEW_INVALID_INPUT");
  }
}

export interface GeminiAtomicOneShotLedgerV1 {
  /**
   * Caller-provided ledger MUST give atomic durable compare-and-consume
   * across restarts/workers in any future real system. An in-memory fake
   * alone DOES NOT prove cross-process persistence.
   */
  consumeOnce(digest: string): Promise<boolean>;
}

export interface GeminiLiveApprovalReviewV1 {
  readonly developerExplicitOnePotentialCallConsent: boolean;
  readonly reviewedRequestDigest: string;
  readonly nowEpochMs: number;
  readonly expiresAtEpochMs: number;
}

export type GeminiOfflineReservationV1 =
  | { readonly status: "blocked"; readonly reason: string; readonly dispatchAllowed: false }
  | { readonly status: "reserved-offline"; readonly digest: string; readonly dispatchAllowed: false };

function denied(reason: string): GeminiOfflineReservationV1 {
  return { status: "blocked", reason, dispatchAllowed: false };
}

/**
 * Strictly OFFLINE — validates the reviewed bytes, then atomically consumes
 * one digest in an injected ledger. Neither a reservation nor an approval
 * authorizes sending data to an API. No live clock/identity is supplied here.
 */
export async function reserveGeminiTrialOffline(
  preview: GeminiLiveReviewResultV1,
  approval: GeminiLiveApprovalReviewV1,
  ledger: GeminiAtomicOneShotLedgerV1,
): Promise<GeminiOfflineReservationV1> {
  let digest: string;
  try {
    const candidate = record(preview);
    const consent = record(approval);
    if (candidate.status !== "reviewable" ||
        candidate.dispatchAllowed !== false ||
        !Array.isArray(candidate.blockers) || candidate.blockers.length !== 0 ||
        typeof candidate.requestDigest !== "string" ||
        !/^[a-f0-9]{64}$/.test(candidate.requestDigest) ||
        consent.developerExplicitOnePotentialCallConsent !== true ||
        !integer(consent.nowEpochMs, 0, Number.MAX_SAFE_INTEGER) ||
        !integer(consent.expiresAtEpochMs, 1, Number.MAX_SAFE_INTEGER) ||
        consent.expiresAtEpochMs <= consent.nowEpochMs ||
        consent.expiresAtEpochMs - consent.nowEpochMs > 600_000 ||
        consent.reviewedRequestDigest !== candidate.requestDigest) {
      return denied("OFFLINE_RESERVATION_NOT_AUTHORIZED");
    }

    const body = record(candidate.requestBody);
    const config = record(body.generation_config);
    if (!onlyKeys(body, [
      "model", "system_instruction", "input", "response_format",
      "generation_config", "tools", "store", "stream", "background",
    ]) ||
        !exactKeys(config, ["max_output_tokens"]) ||
        !integer(config.max_output_tokens, 1, 256) ||
        body.model !== TEST_MODEL ||
        !Array.isArray(body.tools) || body.tools.length !== 0 ||
        body.store !== false || body.stream !== false || body.background !== false) {
      return denied("OFFLINE_RESERVATION_INVALID_BODY");
    }

    // A digest is always recomputed on the exact JSON bytes before touching
    // shared state; mutated or reserialized provider bodies are rejected.
    digest = sha256(JSON.stringify(candidate.requestBody));
    if (digest !== candidate.requestDigest) {
      return denied("OFFLINE_RESERVATION_REQUEST_CHANGED");
    }
    if (typeof ledger?.consumeOnce !== "function") {
      return denied("OFFLINE_RESERVATION_LEDGER_MISSING");
    }
  } catch {
    return denied("OFFLINE_RESERVATION_INVALID_INPUT");
  }

  try {
    // The injected ledger is responsible for atomicity across workers.
    // A refusal, crash, or uncertain result NEVER triggers a retry here.
    const claimed = await ledger.consumeOnce(digest);
    return claimed === true
      ? { status: "reserved-offline", digest, dispatchAllowed: false }
      : denied("OFFLINE_RESERVATION_ALREADY_USED");
  } catch {
    return denied("OFFLINE_RESERVATION_LEDGER_UNAVAILABLE");
  }
}
