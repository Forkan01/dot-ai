import {
  buildExploreAiMockPayload,
  previewExploreAiMockProvider,
  type ExploreAiMockProviderPayloadV1,
} from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B3C-B GREEN — OFFLINE simulated Gemini admission only.
 * Requires an explicitly injected fake dispatch; no SDK, network fallback,
 * credentials, provider HTTP route, browser client or environment variables.
 * The one-use permit and quota values are IN-MEMORY SIMULATIONS, never live
 * financial controls, provider-side token caps or proof of account limits.
 */
export interface ExploreGeminiQuotaSnapshotV1 {
  readonly tier: "free";
  readonly requestsPerMinuteRemaining: number;
  readonly requestsPerDayRemaining: number;
  readonly inputTokensPerMinuteRemaining: number;
}

export interface ExploreGeminiLocalPolicyV1 {
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly maxRequestBytes: number;
  readonly timeoutMs: number;
}

export interface ExploreGeminiLocalUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface ExploreGeminiLocalDispatchResultV1 {
  readonly response: unknown;
  readonly usage: ExploreGeminiLocalUsageV1;
}

export type ExploreGeminiLocalDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal,
  allowedOutputTokens: number,
) => Promise<ExploreGeminiLocalDispatchResultV1>;

export interface ExploreGeminiLocalAdmissionOptionsV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly serverAuthorizedOneCall: boolean;
  readonly userReviewedOutboundContext: boolean;
  readonly model: string;
  readonly quota?: ExploreGeminiQuotaSnapshotV1;
  readonly policy?: ExploreGeminiLocalPolicyV1;
  readonly resolveLesson?: (lessonId: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreGeminiLocalDispatchV1;
}

export interface ExploreGeminiLocalReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly quotaChecked: boolean;
}

export interface ExploreGeminiLocalAdmissionV1 {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreGeminiLocalReceiptV1 | null;
}

const TRIAL_URL_PATH = "/api/ai/explore/gemini-trial";
const TRIAL_MODEL = "gemini-3.8-flash"; // Simulated model identifier only.
const FIXED_PROMPT = "Explain the switch in this circuit.";
const MAX_BODY_BYTES = 4_096;
const MAX_INPUT_TOKENS = 2_048;
const MAX_OUTPUT_TOKENS = 256;
const MAX_TIMEOUT_MS = 20_000;
const BODY_FIELDS = [
  "mode", "prompt", "lessonId", "objectId",
  "consentToExternalTransmission", "confirmOneRequest",
];
const QUOTA_FIELDS = [
  "tier", "requestsPerMinuteRemaining", "requestsPerDayRemaining",
  "inputTokensPerMinuteRemaining",
];
const POLICY_FIELDS = [
  "maxInputTokens", "maxOutputTokens", "maxRequestBytes", "timeoutMs",
];
const TRIAL_INPUT = {
  mode: "explain-object" as const,
  prompt: FIXED_PROMPT,
  lessonId: "circuit-components",
  objectId: "switch",
};

class BodyTooLargeError extends Error {}

function response(status: number, data: Record<string, unknown>): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid offline Gemini request structure");
  }
  return value as Record<string, unknown>;
}

function exactFields(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  const actual = Object.keys(value);
  return actual.length === fields.length &&
    actual.every(name => fields.includes(name));
}

function safeInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= min && value <= max;
}

/** Server-injected quotas are synthetic test data, not Google AI Studio proof. */
function validQuota(value: unknown): value is ExploreGeminiQuotaSnapshotV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const fields = value as Record<string, unknown>;
  return exactFields(fields, QUOTA_FIELDS) &&
    fields.tier === "free" &&
    safeInt(fields.requestsPerMinuteRemaining, 0, Number.MAX_SAFE_INTEGER) &&
    safeInt(fields.requestsPerDayRemaining, 0, Number.MAX_SAFE_INTEGER) &&
    safeInt(fields.inputTokensPerMinuteRemaining, 0, Number.MAX_SAFE_INTEGER);
}

function validPolicy(value: unknown): value is ExploreGeminiLocalPolicyV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const fields = value as Record<string, unknown>;
  return exactFields(fields, POLICY_FIELDS) &&
    safeInt(fields.maxInputTokens, 1, MAX_INPUT_TOKENS) &&
    safeInt(fields.maxOutputTokens, 1, MAX_OUTPUT_TOKENS) &&
    safeInt(fields.maxRequestBytes, 1, MAX_BODY_BYTES) &&
    safeInt(fields.timeoutMs, 1, MAX_TIMEOUT_MS);
}

function localOriginAllowed(request: Request): boolean {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" ||
      !["localhost", "127.0.0.1"].includes(url.hostname) ||
      url.port !== "3000" ||
      url.pathname !== TRIAL_URL_PATH ||
      url.username !== "" || url.password !== "" ||
      url.search !== "" || url.hash !== "") {
    return false;
  }
  if (request.headers.get("origin") !== url.origin) return false;
  const host = request.headers.get("host");
  if (host !== null && host !== url.host) return false;
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost !== null && forwardedHost !== url.host) return false;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto !== null && forwardedProto !== "http") return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite !== null && fetchSite !== "same-origin") return false;
  return true;
}

/** Reject malformed size, unbounded streaming, invalid UTF-8 and empty bodies. */
async function boundedBody(request: Request, maxBytes: number): Promise<string> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const length = Number(declared);
    if (!Number.isSafeInteger(length) || length < 0) {
      throw new RangeError("Invalid declared request body length");
    }
    if (length > maxBytes) throw new BodyTooLargeError();
  }
  if (request.body === null) throw new RangeError("Missing trial request");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let count = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      count += next.value.byteLength;
      if (count > maxBytes) {
        void reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError();
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  if (count === 0) throw new RangeError("Empty trial request");
  const all = new Uint8Array(count);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(all);
}

function acceptedIntent(data: unknown): boolean {
  let body: Record<string, unknown>;
  try {
    body = object(data);
  } catch {
    return false;
  }
  return exactFields(body, BODY_FIELDS) &&
    body.mode === TRIAL_INPUT.mode &&
    body.prompt === TRIAL_INPUT.prompt &&
    body.lessonId === TRIAL_INPUT.lessonId &&
    body.objectId === TRIAL_INPUT.objectId &&
    body.consentToExternalTransmission === true &&
    body.confirmOneRequest === true;
}

/** Bound an injected fake promise even if it ignores an abort signal. */
function untilAbort<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("Offline trial timed out"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Offline trial timed out"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    task.then(
      result => {
        signal.removeEventListener("abort", onAbort);
        resolve(result);
      },
      () => {
        signal.removeEventListener("abort", onAbort);
        reject(new Error("Offline trial request failed"));
      },
    );
  });
}

function validUsage(
  data: unknown, maxInput: number, maxOutput: number,
): data is ExploreGeminiLocalUsageV1 {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }
  const usage = data as Record<string, unknown>;
  return exactFields(usage, ["model", "inputTokens", "outputTokens"]) &&
    usage.model === TRIAL_MODEL &&
    safeInt(usage.inputTokens, 1, maxInput) &&
    safeInt(usage.outputTokens, 1, maxOutput);
}

function readyOptions(options: ExploreGeminiLocalAdmissionOptionsV1): boolean {
  return options.model === TRIAL_MODEL &&
    validPolicy(options.policy) &&
    validQuota(options.quota) &&
    typeof options.resolveLesson === "function" &&
    typeof options.countInputTokens === "function" &&
    typeof options.dispatch === "function";
}

/**
 * A single in-memory reservation protects against parallel asynchronous
 * requests. No persistence or multi-worker/billing guarantees are claimed.
 */
export function createExploreGeminiLocalAdmission(
  options: ExploreGeminiLocalAdmissionOptionsV1,
): ExploreGeminiLocalAdmissionV1 {
  let pending = false;
  let consumed = false;
  let receipt: ExploreGeminiLocalReceiptV1 | null = null;

  return {
    async handle(request: Request): Promise<Response> {
      // Guard the request and server consent before reading the body.
      if (!options?.enabled || !options.isDevelopment ||
          options.serverAuthorizedOneCall !== true ||
          options.userReviewedOutboundContext !== true ||
          !localOriginAllowed(request)) {
        return response(403, { error: "Offline Gemini request not authorized" });
      }
      if (request.method !== "POST") {
        return response(405, { error: "Method not permitted" });
      }
      const contentType = request.headers.get("content-type")
        ?.split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") {
        return response(415, { error: "Expected JSON request" });
      }
      if (consumed || pending) {
        return response(409, { error: "Offline Gemini single-use trial unavailable" });
      }
      if (!readyOptions(options)) {
        return response(503, { error: "Offline Gemini test configuration unavailable" });
      }

      // Reserve SYNCHRONOUSLY before the first awaited request-body read.
      pending = true;
      try {
        const policy = options.policy!;
        const quota = options.quota!;
        let raw: string;
        try {
          raw = await boundedBody(request, policy.maxRequestBytes);
        } catch (error) {
          return error instanceof BodyTooLargeError
            ? response(413, { error: "Request exceeds size limit" })
            : response(400, { error: "Invalid request body" });
        }

        let submitted: unknown;
        try {
          submitted = JSON.parse(raw);
        } catch {
          return response(400, { error: "Invalid JSON" });
        }
        if (!acceptedIntent(submitted)) {
          return response(400, { error: "Unsupported request or missing consent" });
        }

        if (quota.requestsPerMinuteRemaining === 0 ||
            quota.requestsPerDayRemaining === 0) {
          return response(429, { error: "Simulated Gemini quota exhausted" });
        }

        let payload: ExploreAiMockProviderPayloadV1;
        try {
          payload = buildExploreAiMockPayload(
            TRIAL_INPUT, options.resolveLesson!,
          );
        } catch {
          return response(503, { error: "Trusted Explore fixture unavailable" });
        }

        let inputCount: number;
        try {
          inputCount = options.countInputTokens!(payload);
        } catch {
          return response(400, { error: "Invalid offline input token measurement" });
        }
        if (!safeInt(inputCount, 1, Number.MAX_SAFE_INTEGER)) {
          return response(400, { error: "Invalid offline input token measurement" });
        }
        if (inputCount > policy.maxInputTokens) {
          return response(413, { error: "Trusted input exceeds token cap" });
        }
        if (inputCount > quota.inputTokensPerMinuteRemaining) {
          return response(429, { error: "Simulated Gemini token quota exhausted" });
        }

        // No retry or permit reset after ANY fake dispatch, including timeout.
        consumed = true;
        const signal = AbortSignal.timeout(policy.timeoutMs);
        let provider: ExploreGeminiLocalDispatchResultV1;
        try {
          provider = await untilAbort(
            Promise.resolve(options.dispatch!(payload, signal, policy.maxOutputTokens)),
            signal,
          );
          if (!provider || !validUsage(
            provider.usage, policy.maxInputTokens, policy.maxOutputTokens,
          )) {
            throw new RangeError("Invalid simulated provider usage");
          }
          // The accepted B1/E4-A validators remain the final semantic gate.
          // A one-shot wrapper returns the already received fake result; the
          // provider's injected dispatch is never called twice.
          const preview = await previewExploreAiMockProvider(TRIAL_INPUT, {
            resolveLesson: options.resolveLesson!,
            transport: async () => provider.response,
          });
          receipt = {
            status: "accepted",
            model: TRIAL_MODEL,
            inputTokens: provider.usage.inputTokens,
            outputTokens: provider.usage.outputTokens,
            quotaChecked: true,
          };
          return response(200, {
            proposal: preview.proposal,
            requiresApproval: preview.requiresApproval,
            warning: preview.warning,
          });
        } catch {
          receipt = {
            status: "rejected",
            model: TRIAL_MODEL,
            inputTokens: null,
            outputTokens: null,
            quotaChecked: true,
          };
          return response(502, { error: "Offline Gemini simulated response rejected" });
        }
      } finally {
        pending = false;
      }
    },
    readPrivateReceipt(): ExploreGeminiLocalReceiptV1 | null {
      return receipt === null ? null : { ...receipt };
    },
  };
}
