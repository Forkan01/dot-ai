import {
  buildAmPlannerRequest, parseAmVisualPlanJson,
  type AmVisualPlanV1,
} from "@/lib/safeVisualPlanning";
import { DOT_ALIVE_GEMINI_VISUAL_SCHEMA } from "@/lib/dotAliveGeminiVisualSchema";

/**
 * C8A server-only Gemini adapter. Returns a strictly validated, detached DOT
 * visual proposal; never applies it, persists it, or exposes the API key.
 * A request MAY be billable. There are no retries.
 */
export interface DotAliveGeminiOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_UPSTREAM_BYTES = 131072;
const MAX_JSON_CHARS = 24000;
const DEFAULT_TIMEOUT_MS = 30000;

/** Bounded diagnostic categories only; no model body, credentials or prompt. */
export type DotAliveGeminiFailureCode =
  | "provider-400" | "provider-schema-400" | "provider-request-400"
  | "provider-401" | "provider-403"
  | "provider-404" | "provider-429" | "provider-500" | "provider-502"
  | "provider-503" | "provider-504" | "provider-5xx"
  | "provider-other" | "network-or-timeout" | "response-oversize"
  | "response-invalid" | "response-incomplete" | "dot-plan-rejected"
  | "dot-plan-json-rejected" | "dot-plan-fields-rejected"
  | "dot-plan-text-rejected" | "dot-plan-bounds-rejected"
  | "dot-plan-references-rejected" | "dot-plan-timing-rejected"
  | "dot-plan-budget-rejected" | "dot-plan-question-mismatch"
  | "dot-mesh-json-rejected" | "dot-mesh-schema-rejected"
  | "dot-mesh-text-rejected" | "dot-mesh-geometry-rejected"
  | "dot-mesh-links-rejected" | "dot-mesh-motion-rejected"
  | "dot-mesh-bounds-rejected" | "dot-mesh-budget-rejected"
  | "dot-mesh-quality-rejected" | "dot-mesh-semantic-rejected"
  | "dot-visual-quality-rejected";

export class DotAliveGeminiFailure extends Error {
  readonly code: DotAliveGeminiFailureCode;
  constructor(code: DotAliveGeminiFailureCode) {
    super("DOT Alive Gemini request failed: " + code);
    this.name = "DotAliveGeminiFailure";
    this.code = code;
  }
}

function httpFailureCode(status: number): DotAliveGeminiFailureCode {
  if (status === 400) return "provider-400";
  if (status === 401) return "provider-401";
  if (status === 403) return "provider-403";
  if (status === 404) return "provider-404";
  if (status === 429) return "provider-429";
  if (status >= 500 && status <= 599) return "provider-5xx";
  return "provider-other";
}

/**
 * Interpret only a small, bounded provider error body for safe categories.
 * No raw body, prompt, path, API key or account data is returned or logged.
 * A generic 400 remains generic if the provider gives no known field hint.
 */
async function classifyBadRequest(response: Response): Promise<DotAliveGeminiFailureCode> {
  if (!response.body) return "provider-400";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) return "provider-400";
      chunks.push(value);
    }
  } catch {
    return "provider-400";
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  try {
    const buffer = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const envelope: unknown = JSON.parse(new TextDecoder().decode(buffer));
    if (!envelope || typeof envelope !== "object" || !("error" in envelope) ||
        !envelope.error || typeof envelope.error !== "object" ||
        !("message" in envelope.error) ||
        typeof envelope.error.message !== "string") return "provider-400";
    const message = envelope.error.message.slice(0, 4096);
    if (/response.?json.?schema|response.?schema|schema.*(complex|invalid|unsupported)|maxitems|minitems|additionalproperties|anyof/i.test(message)) {
      return "provider-schema-400";
    }
    if (/generation.?config|system.?instruction|contents\[|temperature|maxoutputtokens/i.test(message)) {
      return "provider-request-400";
    }
    return "provider-400";
  } catch {
    return "provider-400";
  }
}

function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid Gemini visual response envelope");
  }
  return value as Record<string, unknown>;
}

export function extractDotAliveGeminiJson(raw: unknown): string {
  const body = object(raw);
  if (!Array.isArray(body.candidates) || body.candidates.length !== 1) {
    throw new RangeError("Gemini visual response requires one candidate");
  }
  const candidate = object(body.candidates[0]);
  if (candidate.finishReason !== "STOP") {
    throw new RangeError("Gemini visual generation did not finish normally");
  }
  const response = object(candidate.content);
  if (!Array.isArray(response.parts) || response.parts.length < 1 ||
      response.parts.length > 8) {
    throw new RangeError("Gemini visual response has invalid parts");
  }
  const texts = response.parts.map(part => {
    const record = object(part);
    // Thinking and tool outputs are never accepted as DOT plans.
    if (record.thought === true || typeof record.text !== "string") {
      throw new RangeError("Gemini visual response must contain only JSON text");
    }
    return record.text;
  });
  const text = texts.join("");
  if (text.length < 20 || text.length > MAX_JSON_CHARS) {
    throw new RangeError("Gemini visual plan exceeded the DOT JSON limit");
  }
  return text;
}

export async function generateDotAliveGeminiVisualPlan(
  topic: string,
  options: DotAliveGeminiOptions,
): Promise<AmVisualPlanV1> {
  const request = buildAmPlannerRequest(topic);
  if (typeof options?.apiKey !== "string" ||
      !options.apiKey.trim() || options.apiKey.length > 2048) {
    throw new RangeError("Local Gemini credential is not configured");
  }
  if (typeof options.model !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(options.model)) {
    throw new RangeError("Invalid server-configured Gemini model");
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 ||
      timeoutMs > 60000) {
    throw new RangeError("Invalid Gemini request timeout");
  }

  const payload = {
    systemInstruction: { parts: [{
      text: request.systemInstruction + "\n" +
        "Keep the proposed scene compact: 2 to 4 distinct parts; 1 to 3 paths " +
        "per part; exactly one learning step per part. IDs must be unique " +
        "lowercase kebab-case; colors must be literal six-digit hex RGB. " +
        "Use the required JSON schema exactly: omit optional fields; " +
        "never add unsupported properties, and avoid real-world claims " +
        "that cannot be shown by your schematic paths.",
    }] },
    contents: [{
      role: "user",
      parts: [{ text: request.userMessage }],
    }],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: DOT_ALIVE_GEMINI_VISUAL_SCHEMA,
      temperature: 0.2,
      maxOutputTokens: 8192,
    },
  };
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(
      BASE_URL + options.model + ":generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": options.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
      },
    );
  } catch {
    throw new DotAliveGeminiFailure("network-or-timeout");
  }
  if (!response.ok) {
    // Read only a bounded error envelope on 400, to classify schema/config
    // problems without leaking Google's raw response or sensitive data.
    const code = response.status === 400
      ? await classifyBadRequest(response) : httpFailureCode(response.status);
    throw new DotAliveGeminiFailure(code);
  }
  const advertised = response.headers.get("content-length");
  if (advertised && Number(advertised) > MAX_UPSTREAM_BYTES) {
    throw new DotAliveGeminiFailure("response-oversize");
  }
  let raw: string;
  try {
    raw = await response.text();
  } catch {
    throw new DotAliveGeminiFailure("response-invalid");
  }
  if (!raw || raw.length > MAX_UPSTREAM_BYTES) {
    throw new DotAliveGeminiFailure("response-oversize");
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw) as unknown;
  } catch {
    throw new DotAliveGeminiFailure("response-invalid");
  }
  // Candidate completion is a safe, small field to classify. Never expose
  // raw Gemini output, detailed parser errors or provider response bodies.
  if (decoded && typeof decoded === "object" &&
      "candidates" in decoded && Array.isArray(decoded.candidates) &&
      decoded.candidates.length === 1 &&
      decoded.candidates[0] && typeof decoded.candidates[0] === "object" &&
      "finishReason" in decoded.candidates[0] &&
      decoded.candidates[0].finishReason === "MAX_TOKENS") {
    throw new DotAliveGeminiFailure("response-incomplete");
  }
  let text: string;
  try {
    text = extractDotAliveGeminiJson(decoded);
  } catch {
    throw new DotAliveGeminiFailure("response-invalid");
  }
  try {
    const proposal = parseAmVisualPlanJson(text);
    // The validated, detached visual plan is still UNAPPROVED.
    return proposal.plan;
  } catch {
    throw new DotAliveGeminiFailure("dot-plan-rejected");
  }
}
