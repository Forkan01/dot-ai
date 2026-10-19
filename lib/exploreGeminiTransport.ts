import {
  buildExploreAiMockPayload,
  type ExploreAiMockProviderPayloadV1,
  type ExploreAiMockProviderTransportV1,
} from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

/**
 * E4-B3C-A GREEN: OFFLINE, injected-only Google Interactions transport.
 * This module has no SDK, no default network client, no real credential
 * access, no UI import, and is NOT wired into a Next.js route.
 */
export type ExploreGeminiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreGeminiTransportOptionsV1 {
  readonly apiKey: string;
  readonly model: string;
  readonly httpClient: ExploreGeminiHttpClientV1;
  readonly timeoutMs?: number;
}

const FIXED_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const TEST_ONLY_MODEL = "gemini-3.8-flash";
const MAX_TIMEOUT_MS = 20_000;
const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 65_536;
const MAX_OUTPUT_TEXT_CHARS = 32_768;
const CONFIG_FIELDS = ["apiKey", "model", "httpClient", "timeoutMs"];
const PAYLOAD_FIELDS = ["model", "input", "text", "max_output_tokens", "store", "tools"];
const SCHEMA_FIELDS = ["type", "enum", "properties", "required", "additionalProperties", "items"];

function asObject(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("Invalid offline Gemini structure");
  }
  return input as Record<string, unknown>;
}

function exactFields(
  obj: Record<string, unknown>,
  allowed: readonly string[],
  requireAll = false
): void {
  const keys = Object.keys(obj);
  if (keys.some(key => !allowed.includes(key)) ||
      (requireAll && keys.length !== allowed.length)) {
    throw new RangeError("Unexpected offline Gemini fields");
  }
}

function serverConfig(input: unknown): Required<ExploreGeminiTransportOptionsV1> {
  const config = asObject(input);
  exactFields(config, CONFIG_FIELDS);
  if (typeof config.apiKey !== "string" ||
      !config.apiKey.startsWith("offline-") ||
      config.apiKey.length <= "offline-".length ||
      config.apiKey.length > 2048 ||
      /[\u0000-\u001f\u007f-\u009f]/.test(config.apiKey)) {
    throw new RangeError("An offline-only synthetic credential is required");
  }
  if (config.model !== TEST_ONLY_MODEL) {
    throw new RangeError("Unsupported offline Gemini model");
  }
  if (typeof config.httpClient !== "function") {
    throw new RangeError("An injected offline HTTP callback is required");
  }
  const timeout = config.timeoutMs === undefined ? DEFAULT_TIMEOUT_MS : config.timeoutMs;
  if (typeof timeout !== "number" || !Number.isSafeInteger(timeout) ||
      timeout < 1 || timeout > MAX_TIMEOUT_MS) {
    throw new RangeError("Invalid offline transport timeout");
  }
  return {
    apiKey: config.apiKey,
    model: TEST_ONLY_MODEL,
    httpClient: config.httpClient as ExploreGeminiHttpClientV1,
    timeoutMs: timeout,
  };
}

/**
 * Reconstruct E4-B1's canonical trusted instructions, lesson fixture,
 * request context and schema, refusing caller-injected differences.
 */
function canonicalPayload(input: unknown): ExploreAiMockProviderPayloadV1 {
  const source = asObject(input);
  exactFields(source, PAYLOAD_FIELDS, true);
  if (source.model !== "mock-explore-v1" ||
      source.max_output_tokens !== 4096 ||
      source.store !== false ||
      !Array.isArray(source.tools) || source.tools.length !== 0 ||
      !Array.isArray(source.input) || source.input.length !== 2) {
    throw new RangeError("Unexpected Explore planning payload");
  }
  const user = asObject(source.input[1]);
  exactFields(user, ["role", "content"], true);
  if (user.role !== "user" || typeof user.content !== "string" ||
      user.content.length > 12_000) {
    throw new RangeError("Invalid Explore user context");
  }
  let context: Record<string, unknown>;
  try {
    context = asObject(JSON.parse(user.content));
  } catch {
    throw new RangeError("Invalid Explore planning context");
  }
  let trusted: ExploreAiMockProviderPayloadV1;
  try {
    if (context.mode === "explain-object") {
      const target = asObject(context.context);
      trusted = buildExploreAiMockPayload({
        mode: "explain-object",
        prompt: context.prompt as string,
        lessonId: target.lessonId as string,
        objectId: target.objectId as string,
      }, getExploreLessonFixture);
    } else if (context.mode === "propose-lesson") {
      trusted = buildExploreAiMockPayload({
        mode: "propose-lesson",
        prompt: context.prompt as string,
      }, getExploreLessonFixture);
    } else {
      throw new RangeError("Unsupported planning mode");
    }
  } catch {
    throw new RangeError("Untrusted Explore planning context");
  }
  // Exact source equality is important; the user cannot replace system
  // content or silently weaken the schema sent to Gemini.
  if (JSON.stringify(source.input) !== JSON.stringify(trusted.input) ||
      JSON.stringify(source.text) !== JSON.stringify(trusted.text)) {
    throw new RangeError("Explore payload differs from canonical instructions");
  }
  return trusted;
}

/**
 * Fail-closed translator for DOT's current JSON Schema subset.
 * A future live call must separately establish Gemini model compatibility.
 */
function geminiSchema(input: unknown, depth = 0): Record<string, unknown> {
  if (depth > 24) throw new RangeError("Gemini schema nesting exceeds limit");
  const src = asObject(input);
  exactFields(src, SCHEMA_FIELDS);
  const type = src.type;
  const allowed = ["string", "number", "integer", "boolean", "object", "array"];
  const nullable = Array.isArray(type) &&
    type.length === 2 && type[0] === "string" && type[1] === "null";
  if (!(typeof type === "string" && allowed.includes(type)) && !nullable) {
    throw new RangeError("Unsupported Gemini schema type");
  }
  const out: Record<string, unknown> = { type: nullable ? ["string", "null"] : type };
  if (src.enum !== undefined) {
    if (nullable || (type !== "string" && type !== "integer") ||
        !Array.isArray(src.enum) || src.enum.length === 0 ||
        src.enum.some(item => type === "string"
          ? typeof item !== "string"
          : typeof item !== "number" || !Number.isSafeInteger(item))) {
      throw new RangeError("Invalid Gemini enum schema");
    }
    out.enum = [...src.enum];
  }
  if (type === "object") {
    const props = asObject(src.properties);
    const fields = Object.keys(props);
    if (fields.length === 0 || fields.length > 64 ||
        !Array.isArray(src.required) ||
        src.required.length !== fields.length ||
        src.required.some(name => typeof name !== "string" || !fields.includes(name)) ||
        new Set(src.required).size !== fields.length ||
        src.additionalProperties !== false ||
        src.items !== undefined) {
      throw new RangeError("Unsupported Gemini object schema");
    }
    const properties: Record<string, unknown> = {};
    for (const name of fields) {
      properties[name] = geminiSchema(props[name], depth + 1);
    }
    out.properties = properties;
    out.required = [...src.required];
    out.additionalProperties = false;
  } else if (type === "array") {
    if (src.items === undefined || src.properties !== undefined ||
        src.required !== undefined || src.additionalProperties !== undefined) {
      throw new RangeError("Unsupported Gemini array schema");
    }
    out.items = geminiSchema(src.items, depth + 1);
  } else if (src.properties !== undefined || src.required !== undefined ||
             src.additionalProperties !== undefined || src.items !== undefined) {
    throw new RangeError("Unsupported Gemini scalar schema");
  }
  return out;
}

/** Timeout bounds even an injected HTTP promise that ignores abort. */
function untilAbort<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("Offline Gemini timed out"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Offline Gemini timed out"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    task.then(
      value => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      () => {
        signal.removeEventListener("abort", onAbort);
        reject(new Error("Offline Gemini request failed"));
      }
    );
  });
}

/** Stream bytes under a hard bound, with fatal UTF-8 validation. */
async function boundedResponse(response: Response, signal: AbortSignal): Promise<string> {
  const declared = response.headers.get("content-length");
  if (declared !== null) {
    const length = Number(declared);
    if (!Number.isSafeInteger(length) || length < 0 || length > MAX_RESPONSE_BYTES) {
      throw new RangeError("Invalid or oversized Gemini response");
    }
  }
  if (response.body === null) throw new RangeError("Empty Gemini response");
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
        throw new RangeError("Gemini response exceeded size limit");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  if (size === 0) throw new RangeError("Empty Gemini response");
  const full = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    full.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(full);
}

/**
 * Admit a single completed native Interactions model_output. Never trust
 * convenience output_text or turn a refused/tool message into text.
 */
function normalizedOutput(raw: unknown): unknown {
  const root = asObject(raw);
  exactFields(root, ["id", "object", "model", "status", "created", "updated", "steps", "usage"]);
  if (root.object !== "interaction" || root.model !== TEST_ONLY_MODEL ||
      root.status !== "completed" ||
      !Array.isArray(root.steps) || root.steps.length !== 1) {
    throw new RangeError("Gemini did not return one completed interaction");
  }
  const step = asObject(root.steps[0]);
  exactFields(step, ["type", "content"]);
  if (step.type !== "model_output" ||
      !Array.isArray(step.content) || step.content.length !== 1) {
    throw new RangeError("Gemini did not return one model text output");
  }
  const textPart = asObject(step.content[0]);
  exactFields(textPart, ["type", "text"], true);
  if (textPart.type !== "text" || typeof textPart.text !== "string" ||
      !textPart.text.trim() || textPart.text.length > MAX_OUTPUT_TEXT_CHARS) {
    throw new RangeError("Gemini output text is invalid");
  }
  try {
    asObject(JSON.parse(textPart.text));
  } catch {
    throw new RangeError("Gemini did not return a JSON object");
  }
  // Sanitized strict E4-B1 envelope; DOT E4-A still performs semantic checks.
  return {
    status: "completed",
    output: [{
      type: "message",
      role: "assistant",
      status: "completed",
      content: [{ type: "output_text", text: textPart.text }],
    }],
  };
}

/**
 * E4-B3C-A GREEN only: one injected fake-HTTP request per invocation.
 * No callback is provided by default. No live route/secret is attached.
 */
export function createExploreGeminiTransport(
  options: ExploreGeminiTransportOptionsV1
): ExploreAiMockProviderTransportV1 {
  const config = serverConfig(options);
  return async payload => {
    const trusted = canonicalPayload(payload);
    const schema = geminiSchema(trusted.text.format.schema);
    const requestBody = {
      model: config.model,
      system_instruction: trusted.input[0].content,
      input: trusted.input[1].content,
      response_format: [{
        type: "text", mime_type: "application/json", schema,
      }],
      generation_config: { max_output_tokens: trusted.max_output_tokens },
      tools: [],
      store: false,
      stream: false,
      background: false,
    };
    const signal = AbortSignal.timeout(config.timeoutMs);
    let result: Response;
    try {
      result = await untilAbort(Promise.resolve(config.httpClient(FIXED_URL, {
        method: "POST",
        headers: {
          "x-goog-api-key": config.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
        signal,
      })), signal);
    } catch {
      throw new Error("Offline Gemini HTTP request failed");
    }
    try {
      if (!(result instanceof Response) || !result.ok) {
        throw new RangeError("Gemini response unsuccessful");
      }
      const contentType = result.headers.get("content-type")
        ?.split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") {
        throw new RangeError("Gemini response must be JSON");
      }
      const text = await boundedResponse(result, signal);
      return normalizedOutput(JSON.parse(text));
    } catch {
      // Errors must never include fake keys, prompts or upstream error bodies.
      throw new Error("Offline Gemini provider response was rejected");
    }
  };
}
