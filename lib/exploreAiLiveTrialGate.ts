import {
  buildExploreAiMockPayload,
  previewExploreAiMockProvider,
  type ExploreAiMockGatewayInputV1,
  type ExploreAiMockProviderPayloadV1,
} from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B3B in-memory OFFLINE trial-safety simulation.
 * Not a real provider connection and not registered as any Next.js route.
 * Only explicitly injected dispatch is callable; there is no network fallback.
 */
export interface ExploreAiLiveTrialUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface ExploreAiLiveTrialDispatchResultV1 {
  readonly response: unknown;
  readonly usage: ExploreAiLiveTrialUsageV1;
}

export type ExploreAiLiveTrialDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal
) => Promise<ExploreAiLiveTrialDispatchResultV1>;

export interface ExploreAiLiveTrialPolicyV1 {
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly maxCostMicroUsd: number;
  readonly inputPriceMicroUsdPerMillion: number;
  readonly outputPriceMicroUsdPerMillion: number;
  readonly timeoutMs: number;
}

export interface ExploreAiLiveTrialDependenciesV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly authorizedForOneCall: boolean;
  readonly providerHardLimitConfirmed: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly policy?: ExploreAiLiveTrialPolicyV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreAiLiveTrialDispatchV1;
}

export interface ExploreAiLiveTrialPrivateReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly estimatedCostMicroUsd: number | null;
}

export interface ExploreAiLiveTrialGateV1 {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreAiLiveTrialPrivateReceiptV1 | null;
}

const MAX_BODY_BYTES = 4_096;
const TOKENS_PER_MILLION = BigInt(1_000_000);
const OFFLINE_MODEL = "offline-test-model";
const FIXED_PROMPT = "Explain the switch in this circuit.";
const TRIAL_PATH = "/api/ai/explore/live";
const ALLOWED_BODY_KEYS = [
  "mode", "prompt", "lessonId", "objectId",
  "consentToExternalTransmission", "confirmOneBillableCall",
] as const;

class BodyLimitError extends Error {}

function reply(status: number, message: string): Response {
  return Response.json({ error: message }, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid trial data");
  }
  return value as Record<string, unknown>;
}

/** No DNS lookup or hostname inference. This is NOT public authentication. */
function isLocalSameOrigin(request: Request): boolean {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return false;
  }
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.port !== "3000" ||
    url.username !== "" || url.password !== "" ||
    url.pathname !== TRIAL_PATH || url.search !== "" || url.hash !== ""
  ) return false;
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

async function boundedBody(request: Request): Promise<string> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const bytes = Number(declared);
    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      throw new RangeError("Invalid content length");
    }
    if (bytes > MAX_BODY_BYTES) throw new BodyLimitError();
  }
  if (request.body === null) throw new RangeError("Missing trial body");
  const stream = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await stream.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void stream.cancel().catch(() => undefined);
        throw new BodyLimitError();
      }
      chunks.push(item.value);
    }
  } finally {
    stream.releaseLock();
  }
  if (size === 0) throw new RangeError("Missing trial body");
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of chunks) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function parseFirstTrial(body: unknown): ExploreAiMockGatewayInputV1 {
  const input = record(body);
  const keys = Object.keys(input);
  if (keys.length !== ALLOWED_BODY_KEYS.length ||
      keys.some(key => !(ALLOWED_BODY_KEYS as readonly string[]).includes(key)) ||
      input.mode !== "explain-object" ||
      input.prompt !== FIXED_PROMPT ||
      input.lessonId !== "circuit-components" ||
      input.objectId !== "switch" ||
      input.consentToExternalTransmission !== true ||
      input.confirmOneBillableCall !== true) {
    throw new RangeError("Invalid first-trial intent or consent");
  }
  return {
    mode: "explain-object", prompt: FIXED_PROMPT,
    lessonId: "circuit-components", objectId: "switch",
  };
}

/** Server-owned policy; a simulated confirmation flag is not provider proof. */
function validPolicy(value: unknown): value is ExploreAiLiveTrialPolicyV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  const names = [
    "maxInputTokens", "maxOutputTokens", "maxCostMicroUsd",
    "inputPriceMicroUsdPerMillion",
    "outputPriceMicroUsdPerMillion", "timeoutMs",
  ] as const;
  if (Object.keys(obj).length !== names.length ||
      Object.keys(obj).some(key => !(names as readonly string[]).includes(key))) {
    return false;
  }
  if (!names.every(key => typeof obj[key] === "number" &&
      Number.isSafeInteger(obj[key]) && (obj[key] as number) > 0)) {
    return false;
  }
  return (obj.maxInputTokens as number) <= 2048 &&
    (obj.maxOutputTokens as number) <= 4096 &&
    (obj.maxCostMicroUsd as number) <= 10_000 &&
    (obj.timeoutMs as number) <= 20_000 &&
    (obj.inputPriceMicroUsdPerMillion as number) <= 1_000_000_000 &&
    (obj.outputPriceMicroUsdPerMillion as number) <= 1_000_000_000;
}

/** Integer arithmetic with upward rounding: no fractional-dollar float errors. */
function costMicroUsd(
  inputTokens: number,
  outputTokens: number,
  policy: ExploreAiLiveTrialPolicyV1
): number {
  if (!Number.isSafeInteger(inputTokens) || inputTokens < 0 ||
      !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    throw new RangeError("Invalid simulated usage");
  }
  const priced =
    BigInt(inputTokens) * BigInt(policy.inputPriceMicroUsdPerMillion) +
    BigInt(outputTokens) * BigInt(policy.outputPriceMicroUsdPerMillion);
  const roundedUp = (priced + TOKENS_PER_MILLION - BigInt(1)) / TOKENS_PER_MILLION;
  if (roundedUp > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("Simulated cost out of range");
  }
  return Number(roundedUp);
}

/** A callback that ignores signal must not leave the application promise hung. */
function withAbort<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("Simulated dispatch timed out"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Simulated dispatch timed out"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    task.then(
      value => { signal.removeEventListener("abort", onAbort); resolve(value); },
      () => { signal.removeEventListener("abort", onAbort); reject(new Error("Simulated dispatch failed")); }
    );
  });
}

function validDependencies(value: ExploreAiLiveTrialDependenciesV1): boolean {
  return typeof value.apiKey === "string" &&
    value.apiKey.startsWith("offline-") &&
    value.apiKey.length <= 2048 &&
    !/[\u0000-\u001f\u007f]/.test(value.apiKey) &&
    value.model === OFFLINE_MODEL &&
    validPolicy(value.policy) &&
    typeof value.resolveLesson === "function" &&
    typeof value.countInputTokens === "function" &&
    typeof value.dispatch === "function";
}

function validUsage(
  value: unknown,
  policy: ExploreAiLiveTrialPolicyV1
): value is ExploreAiLiveTrialUsageV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const usage = value as Record<string, unknown>;
  return usage.model === OFFLINE_MODEL &&
    Number.isSafeInteger(usage.inputTokens) &&
    typeof usage.inputTokens === "number" && usage.inputTokens > 0 &&
    usage.inputTokens <= policy.maxInputTokens &&
    Number.isSafeInteger(usage.outputTokens) &&
    typeof usage.outputTokens === "number" && usage.outputTokens > 0 &&
    usage.outputTokens <= policy.maxOutputTokens;
}

/**
 * In-memory fake-provider manual trial. Never a real spend/authorization gate:
 * persistence, multiprocess coordination and provider side caps are absent.
 */
export function createExploreAiLiveTrialGate(
  dependencies: ExploreAiLiveTrialDependenciesV1
): ExploreAiLiveTrialGateV1 {
  let consumed = false;
  // Reserve entry before awaiting the streamed body; do not spend the permit yet.
  let admissionPending = false;
  let receipt: ExploreAiLiveTrialPrivateReceiptV1 | null = null;

  return {
    async handle(request: Request): Promise<Response> {
      if (!dependencies?.enabled || !dependencies.isDevelopment) {
        return reply(403, "Offline live trial is disabled");
      }
      if (!isLocalSameOrigin(request)) {
        return reply(403, "Local same-origin trial only");
      }
      if (!dependencies.authorizedForOneCall ||
          !dependencies.providerHardLimitConfirmed) {
        return reply(403, "Offline trial not authorized");
      }
      if (consumed || admissionPending) {
        return reply(409, "Offline trial has already been reserved or used");
      }
      if (request.method !== "POST") return reply(405, "POST required");

      const mediaType = request.headers.get("content-type")
        ?.split(";")[0].trim().toLowerCase();
      if (mediaType !== "application/json") {
        return reply(415, "JSON request required");
      }

      admissionPending = true;
      try {
        let intent: ExploreAiMockGatewayInputV1;
        try {
          intent = parseFirstTrial(JSON.parse(await boundedBody(request)));
        } catch (error) {
          return error instanceof BodyLimitError
            ? reply(413, "Request too large")
            : reply(400, "Invalid offline trial request");
        }

        if (!validDependencies(dependencies)) {
          return reply(503, "Offline trial dependencies unavailable");
        }
        const policy = dependencies.policy!;
        const resolver = dependencies.resolveLesson!;
        let payload: ExploreAiMockProviderPayloadV1;
        try {
          payload = buildExploreAiMockPayload(intent, resolver);
        } catch {
          return reply(400, "Invalid trusted lesson intent");
        }

        let counted: number;
        try {
          counted = dependencies.countInputTokens!(payload);
        } catch {
          return reply(400, "Input token count unavailable");
        }
        if (!Number.isSafeInteger(counted) || counted < 1) {
          return reply(400, "Invalid input token count");
        }
        if (counted > policy.maxInputTokens) {
          return reply(413, "Input exceeds the offline trial limit");
        }
        const maximumPrice = costMicroUsd(
          counted, policy.maxOutputTokens, policy
        );
        if (maximumPrice > policy.maxCostMicroUsd) {
          return reply(403, "Offline trial maximum cost exceeds the simulated cap");
        }

        // Consume the permit synchronously BEFORE awaiting the fake dispatcher.
        consumed = true;
        const signal = AbortSignal.timeout(policy.timeoutMs);
        const meter: { value: ExploreAiLiveTrialUsageV1 | null } = { value: null };
        try {
          const preview = await previewExploreAiMockProvider(intent, {
            resolveLesson: resolver,
            transport: async requestPayload => {
              // Canonical E4-B1 payload is forwarded without scene editing.
              const result = await withAbort(
                Promise.resolve(dependencies.dispatch!(requestPayload, signal)),
                signal
              );
              const response = record(result);
              if (!validUsage(response.usage, policy)) {
                throw new RangeError("Missing or invalid simulated provider usage");
              }
              const usage = response.usage;
              if (costMicroUsd(usage.inputTokens, usage.outputTokens, policy) >
                  policy.maxCostMicroUsd) {
                throw new RangeError("Simulated use exceeds approved cost");
              }
              meter.value = usage;
              return response.response;
            },
          });
          if (preview.requiresApproval !== true ||
              preview.proposal.evidenceStatus !== "unverified" ||
              meter.value === null) {
            throw new RangeError("Unreviewed offline provider output");
          }
          const usage = meter.value;
          receipt = {
            status: "accepted",
            model: OFFLINE_MODEL,
            inputTokens: usage.inputTokens,
            outputTokens: usage.outputTokens,
            estimatedCostMicroUsd: costMicroUsd(
              usage.inputTokens, usage.outputTokens, policy
            ),
          };
          return Response.json({
            proposal: preview.proposal,
            requiresApproval: true,
            warning: preview.warning,
          }, {
            status: 200,
            headers: {
              "Cache-Control": "no-store",
              "Vary": "Origin",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch {
          // A simulated failure cannot restore the one-shot permit.
          // Unknown output usage is never presented as an actual zero charge.
          receipt = {
            status: "rejected",
            model: OFFLINE_MODEL,
            inputTokens: null,
            outputTokens: null,
            estimatedCostMicroUsd: null,
          };
          return reply(502, "Offline provider proposal rejected");
        }
      } finally {
        admissionPending = false;
      }
    },
    readPrivateReceipt(): ExploreAiLiveTrialPrivateReceiptV1 | null {
      return receipt === null ? null : { ...receipt };
    },
  };
}
