import {
  buildAmPlannerRequest, parseAmVisualPlanJson,
  type AmVisualPlanV1,
} from "@/lib/safeVisualPlanning";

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
    systemInstruction: { parts: [{ text: request.systemInstruction }] },
    contents: [{
      role: "user",
      parts: [{ text: request.userMessage }],
    }],
    generationConfig: {
      responseMimeType: "application/json",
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
    throw new Error("Gemini visual request failed or timed out; outcome may be unknown");
  }
  if (!response.ok) {
    // Never echo provider bodies, headers, account state or credentials.
    throw new Error("Gemini visual provider returned an unsuccessful status");
  }
  const advertised = response.headers.get("content-length");
  if (advertised && Number(advertised) > MAX_UPSTREAM_BYTES) {
    throw new RangeError("Gemini visual response is too large");
  }
  let raw: string;
  try {
    raw = await response.text();
  } catch {
    throw new Error("Gemini visual response was unreadable");
  }
  if (!raw || raw.length > MAX_UPSTREAM_BYTES) {
    throw new RangeError("Gemini visual response is empty or too large");
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw) as unknown;
  } catch {
    throw new RangeError("Gemini visual response was not valid JSON");
  }
  const proposal = parseAmVisualPlanJson(extractDotAliveGeminiJson(decoded));
  // Return ONLY the validated, unapproved semantic plan. Geometry/teaching
  // claims remain unverified and must be visibly reviewed before rendering.
  return proposal.plan;
}
