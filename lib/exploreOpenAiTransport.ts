import {
  buildExploreAiMockPayload,
  type ExploreAiMockProviderPayloadV1,
  type ExploreAiMockProviderTransportV1,
} from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

/**
 * E4-B3A: strictly injected HTTP-like transport for OFFLINE integration.
 *
 * Neither this module nor any existing HTTP route has a default network
 * client. Providing a real client, real credentials or activating a route
 * belongs to a separately authorized E4-B3B milestone.
 */
export type ExploreOpenAiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreOpenAiTransportOptionsV1 {
  readonly apiKey: string;
  readonly model: string;
  readonly httpClient: ExploreOpenAiHttpClientV1;
  readonly timeoutMs?: number;
}

const FIXED_RESPONSES_URL = "https://api.openai.com/v1/responses";
const TEST_ONLY_MODEL = "gpt-4o-mini";
const MAX_TIMEOUT_MS = 20_000;
const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 65_536;
const MAX_TEXT_LENGTH = 32_768;
const CONFIG_KEYS = ["apiKey", "model", "httpClient", "timeoutMs"];
const PAYLOAD_KEYS = ["model", "input", "text", "max_output_tokens", "store", "tools"];

function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid offline Explore provider structure");
  }
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): void {
  if (Object.keys(value).some(key => !keys.includes(key))) {
    throw new RangeError("Unexpected offline Explore provider setting");
  }
}

function requireConfig(value: unknown): Required<ExploreOpenAiTransportOptionsV1> {
  const config = object(value);
  exactKeys(config, CONFIG_KEYS);
  if (
    typeof config.apiKey !== "string" ||
    !config.apiKey.trim() ||
    config.apiKey.length > 2048 ||
    /[\u0000-\u001f\u007f-\u009f]/.test(config.apiKey)
  ) {
    throw new RangeError("A bounded server credential is required");
  }
  // A provisional OFFLINE test-only model. No live-model selection is approved.
  if (config.model !== TEST_ONLY_MODEL) {
    throw new RangeError("Unsupported offline provider test model");
  }
  if (typeof config.httpClient !== "function") {
    throw new RangeError("An explicitly injected offline HTTP function is required");
  }
  const timeoutMs = config.timeoutMs === undefined
    ? DEFAULT_TIMEOUT_MS
    : config.timeoutMs;
  if (!Number.isSafeInteger(timeoutMs) ||
      typeof timeoutMs !== "number" ||
      timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) {
    throw new RangeError("Invalid offline transport timeout");
  }
  return {
    apiKey: config.apiKey,
    model: TEST_ONLY_MODEL,
    httpClient: config.httpClient as ExploreOpenAiHttpClientV1,
    timeoutMs,
  };
}

/** Regenerate trusted B1 payload and compare, rather than trusting metadata
 * or accepting caller-controlled instructions/schema/lesson objects.
 */
function trustedPayload(input: unknown): ExploreAiMockProviderPayloadV1 {
  const supplied = object(input);
  exactKeys(supplied, PAYLOAD_KEYS);
  if (Object.keys(supplied).length !== PAYLOAD_KEYS.length ||
      supplied.model !== "mock-explore-v1" ||
      supplied.max_output_tokens !== 4096 ||
      supplied.store !== false ||
      !Array.isArray(supplied.tools) || supplied.tools.length !== 0 ||
      !Array.isArray(supplied.input) || supplied.input.length !== 2) {
    throw new RangeError("Unsupported Explore mock payload");
  }

  const user = object(supplied.input[1]);
  if (user.role !== "user" || typeof user.content !== "string" ||
      user.content.length > 12_000) {
    throw new RangeError("Untrusted Explore provider user context");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = object(JSON.parse(user.content));
  } catch {
    throw new RangeError("Invalid Explore provider planning context");
  }

  let expected: ExploreAiMockProviderPayloadV1;
  try {
    if (parsed.mode === "explain-object") {
      const context = object(parsed.context);
      expected = buildExploreAiMockPayload({
        mode: "explain-object",
        prompt: parsed.prompt as string,
        lessonId: context.lessonId as string,
        objectId: context.objectId as string,
      }, getExploreLessonFixture);
    } else if (parsed.mode === "propose-lesson") {
      expected = buildExploreAiMockPayload({
        mode: "propose-lesson",
        prompt: parsed.prompt as string,
      }, getExploreLessonFixture);
    } else {
      throw new RangeError("Unrecognized Explore planning mode");
    }
  } catch {
    throw new RangeError("Invalid trusted Explore planning payload");
  }

  // This also rejects forged system instructions, mismatched context,
  // altered JSON schemas, unexpected keys, and invalid tool settings.
  if (
    JSON.stringify(supplied.input) !== JSON.stringify(expected.input) ||
    JSON.stringify(supplied.text) !== JSON.stringify(expected.text)
  ) {
    throw new RangeError("Explore provider payload differs from the accepted contract");
  }
  return expected;
}

/** Wrap the required injected promise to bound even a fake that ignores abort. */
async function untilAbort<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) throw new Error("Offline provider timeout");
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Offline provider timeout"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    task.then(
      value => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      () => {
        signal.removeEventListener("abort", onAbort);
        reject(new Error("Offline provider request failed"));
      }
    );
  });
}

/** Bounded body stream: do not use unbounded response.text() or .json(). */
async function readBounded(response: Response, signal: AbortSignal): Promise<string> {
  const header = response.headers.get("content-length");
  if (header !== null) {
    const length = Number(header);
    if (!Number.isSafeInteger(length) || length < 0 ||
        length > MAX_RESPONSE_BYTES) {
      throw new RangeError("Invalid or oversized provider response");
    }
  }
  if (response.body === null) {
    throw new RangeError("Empty provider body");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await untilAbort(reader.read(), signal);
      if (next.done) break;
      size += next.value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new RangeError("Provider response exceeds size limit");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  if (size === 0) throw new RangeError("Empty provider body");
  const combined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(combined);
}

/** Drop only provider metadata, never extra assistant messages/tool/refusal. */
function normalizedEnvelope(value: unknown): unknown {
  const root = object(value);
  if (root.status !== "completed" ||
      !Array.isArray(root.output) || root.output.length !== 1) {
    throw new RangeError("Provider response was not one completed output");
  }
  const message = object(root.output[0]);
  if (Object.keys(message).some(key => !["id", "type", "role", "status", "content"].includes(key)) ||
      message.type !== "message" || message.role !== "assistant" ||
      message.status !== "completed" ||
      !Array.isArray(message.content) || message.content.length !== 1) {
    throw new RangeError("Provider response was not one completed assistant message");
  }
  const part = object(message.content[0]);
  if (Object.keys(part).length !== 2 ||
      Object.keys(part).some(key => !["type", "text"].includes(key)) ||
      part.type !== "output_text" || typeof part.text !== "string" ||
      !part.text.trim() || part.text.length > MAX_TEXT_LENGTH) {
    throw new RangeError("Provider returned invalid assistant text");
  }
  try {
    object(JSON.parse(part.text));
  } catch {
    throw new RangeError("Invalid provider proposal JSON");
  }
  // B1 will re-validate both the envelope and complete E4-A proposal.
  const result: {
    status: "completed";
    output: unknown[];
    id?: string;
  } = {
    status: "completed",
    output: [{
      type: "message",
      role: "assistant",
      status: "completed",
      content: [{ type: "output_text", text: part.text }],
    }],
  };
  if (root.id !== undefined) {
    if (typeof root.id !== "string" || !root.id ||
        root.id.length > 128) {
      throw new RangeError("Invalid provider response identifier");
    }
    result.id = root.id;
  }
  return result;
}

/**
 * Offline-only adapter constructor. This factory validates server options
 * synchronously; its callback can call ONLY the injected fake HTTP function.
 */
export function createExploreOpenAiTransport(
  options: ExploreOpenAiTransportOptionsV1
): ExploreAiMockProviderTransportV1 {
  const config = requireConfig(options);
  return async payload => {
    const trusted = trustedPayload(payload);
    const outgoing = {
      model: config.model,
      input: trusted.input,
      text: trusted.text,
      max_output_tokens: trusted.max_output_tokens,
      store: trusted.store,
      tools: trusted.tools,
    };
    const signal = AbortSignal.timeout(config.timeoutMs);
    let upstream: Response;
    try {
      upstream = await untilAbort(
        Promise.resolve(config.httpClient(FIXED_RESPONSES_URL, {
          method: "POST",
          headers: {
            Authorization: "Bearer " + config.apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(outgoing),
          signal,
          cache: "no-store",
          redirect: "error",
          credentials: "omit",
        })),
        signal
      );
    } catch {
      throw new Error("Offline Explore provider request failed");
    }

    try {
      if (!(upstream instanceof Response) || !upstream.ok ||
          (upstream.status >= 300 && upstream.status < 400)) {
        throw new RangeError("Provider response was not successful");
      }
      const mime = upstream.headers.get("content-type")
        ?.split(";")[0].trim().toLowerCase();
      if (mime !== "application/json") {
        throw new RangeError("Unexpected provider content type");
      }
      const text = await readBounded(upstream, signal);
      return normalizedEnvelope(JSON.parse(text));
    } catch {
      // Never reflect upstream response, credentials, prompts or stack traces.
      throw new Error("Offline Explore provider response was rejected");
    }
  };
}
