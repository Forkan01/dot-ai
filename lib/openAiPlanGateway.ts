import {
  parseDotAiPlan,
  type DotAiPlan,
  type DotAiRequest,
} from "@/lib/aiCommandAdapter";

/**
 * T21 server-side OpenAI Responses gateway.
 *
 * Never import into a client component. The API key is supplied only by
 * server-side configuration and sent in the Authorization header.
 * This gateway returns a validated proposal and never applies scene edits.
 */
export interface OpenAiGatewayOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_TIMEOUT_MS = 20_000;
const MAX_TIMEOUT_MS = 300_000;
const MAX_INPUT_CHARS = 12_000;
const MAX_SYSTEM_CHARS = 8_000;
const MAX_RESPONSE_CHARS = 65_536;

const DOT_PLAN_SCHEMA = {
  type: "object",
  properties: {
    format: { type: "string", enum: ["dot-ai-plan"] },
    version: { type: "integer", enum: [1] },
    summary: { type: "string" },
    script: { type: "string" },
  },
  required: ["format", "version", "summary", "script"],
  additionalProperties: false,
} as const;

function requireText(
  value: unknown,
  description: string,
  maxLength: number
): asserts value is string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength
  ) {
    throw new RangeError(description + " must be bounded, nonempty text");
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid OpenAI response structure");
  }
  return value as Record<string, unknown>;
}

function extractSingleOutput(response: unknown): string {
  const root = asRecord(response);
  if (root.status !== "completed") {
    throw new RangeError("AI provider did not complete the proposed plan");
  }
  if (!Array.isArray(root.output) || root.output.length !== 1) {
    throw new RangeError("AI provider must return exactly one proposed plan");
  }

  const message = asRecord(root.output[0]);
  if (
    message.type !== "message" ||
    message.role !== "assistant" ||
    (message.status !== undefined && message.status !== "completed")
  ) {
    throw new RangeError("Invalid AI proposal message");
  }
  if (!Array.isArray(message.content) || message.content.length !== 1) {
    throw new RangeError("AI provider must return one text proposal");
  }

  const content = asRecord(message.content[0]);
  if (content.type !== "output_text" || typeof content.text !== "string") {
    throw new RangeError("AI provider returned no usable text plan");
  }
  return content.text;
}

/**
 * Returns a strictly validated T20 plan. Any network error, refusal,
 * non-completed response, malformed body, or unsupported command is rejected.
 * All upstream exception bodies are intentionally suppressed.
 */
export async function generateOpenAiPlan(
  request: DotAiRequest,
  options: OpenAiGatewayOptions
): Promise<DotAiPlan> {
  if (!request || typeof request !== "object") {
    throw new RangeError("Invalid AI request");
  }
  if (!options || typeof options !== "object") {
    throw new RangeError("Invalid AI gateway configuration");
  }
  requireText(options.apiKey, "Server-side API key", 2048);
  requireText(options.model, "Server-side AI model", 128);
  requireText(request.systemInstruction, "AI system instruction", MAX_SYSTEM_CHARS);
  requireText(request.userMessage, "AI user context", MAX_INPUT_CHARS);

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    throw new RangeError("AI provider timeout must be 1–300000 ms");
  }

  const payload = {
    model: options.model,
    input: [
      { role: "system", content: request.systemInstruction },
      { role: "user", content: request.userMessage },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "dot_ai_plan_v1",
        strict: true,
        schema: DOT_PLAN_SCHEMA,
      },
    },
    max_output_tokens: 2048,
    store: false,
  };

  let upstream: Response;
  try {
    const fetchImpl = options.fetchImpl ?? fetch;
    upstream = await fetchImpl(RESPONSES_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + options.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
    });
  } catch {
    // Never leak an upstream exception, key or request body into errors.
    throw new Error("AI provider request failed or timed out");
  }

  if (!upstream.ok) {
    // Status is safe; never include raw provider error text.
    throw new Error("AI provider HTTP " + upstream.status);
  }

  let raw: string;
  try {
    raw = await upstream.text();
  } catch {
    throw new Error("AI provider response was unreadable");
  }
  if (raw.length === 0 || raw.length > MAX_RESPONSE_CHARS) {
    throw new RangeError("AI provider response is empty or too large");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    throw new RangeError("AI provider response was not valid JSON");
  }

  // Reuse T20/T19 strict structural and command validation. No execution.
  return parseDotAiPlan(extractSingleOutput(decoded));
}
