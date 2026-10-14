import type { DotAiRequest } from "@/lib/aiCommandAdapter";
import type { OpenAiGatewayOptions } from "@/lib/openAiPlanGateway";
import {
  parseInfographicAiPlan,
  type InfographicAiPlan,
} from "@/lib/infographicAiPlanning";

/**
 * T24-M: Server-side, provider-specific gateway. Does not execute a plan.
 * The existing T20/T21 DOT command gateway remains completely independent.
 * NEVER import this module from client code or include API keys in payloads.
 */
const RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_TIMEOUT_MS = 20_000;
const MAX_TIMEOUT_MS = 300_000;
const MAX_INPUT_CHARS = 12_000;
const MAX_SYSTEM_CHARS = 8_000;
const MAX_RESPONSE_CHARS = 65_536;

const INFOGRAPHIC_SCHEMA = {
  type: "object",
  properties: {
    format: { type: "string", enum: ["dot-infographic-ai-plan"] },
    version: { type: "integer", enum: [1] },
    summary: { type: "string" },
    diagram: {
      anyOf: [
        {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["process-flow"] },
            title: { type: "string" },
            steps: { type: "array", items: { type: "string" } },
          },
          required: ["kind", "title", "steps"],
          additionalProperties: false,
        },
        {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["comparison"] },
            title: { type: "string" },
            left: { type: "string" },
            right: { type: "string" },
          },
          required: ["kind", "title", "left", "right"],
          additionalProperties: false,
        },
      ],
    },
  },
  required: ["format", "version", "summary", "diagram"],
  additionalProperties: false,
} as const;

function bounded(value: unknown, label: string, max: number): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max) {
    throw new RangeError(label + " must be bounded nonempty text");
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid infographic AI provider response structure");
  }
  return value as Record<string, unknown>;
}

function singleOutput(response: unknown): string {
  const root = record(response);
  if (root.status !== "completed" || !Array.isArray(root.output) ||
      root.output.length !== 1) {
    throw new RangeError("Infographic AI provider did not produce exactly one completed message");
  }
  const message = record(root.output[0]);
  if (message.type !== "message" || message.role !== "assistant" ||
      (message.status !== undefined && message.status !== "completed") ||
      !Array.isArray(message.content) || message.content.length !== 1) {
    throw new RangeError("Invalid infographic AI proposal message");
  }
  const content = record(message.content[0]);
  if (content.type !== "output_text" || typeof content.text !== "string") {
    throw new RangeError("Infographic AI provider returned no valid plan text");
  }
  return content.text;
}

/**
 * Generate a detached, strictly validated semantic plan.
 * Errors contain no provider body, response headers, credentials or user text.
 */
export async function generateOpenAiInfographicPlan(
  request: DotAiRequest,
  options: OpenAiGatewayOptions
): Promise<InfographicAiPlan> {
  if (!request || typeof request !== "object" ||
      !options || typeof options !== "object") {
    throw new RangeError("Invalid infographic AI request or provider configuration");
  }
  bounded(options.apiKey, "Server-side API key", 2048);
  bounded(options.model, "Server-side AI model", 128);
  bounded(request.systemInstruction, "Infographic system instructions", MAX_SYSTEM_CHARS);
  bounded(request.userMessage, "Infographic user context", MAX_INPUT_CHARS);

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 ||
      timeoutMs > MAX_TIMEOUT_MS) {
    throw new RangeError("Invalid infographic AI provider timeout");
  }

  const payload = {
    model: options.model,
    input: [
      { role: "system", content: request.systemInstruction },
      { role: "user", content: request.userMessage },
    ],
    text: {
      format: {
        type: "json_schema", name: "dot_infographic_ai_plan_v1",
        strict: true, schema: INFOGRAPHIC_SCHEMA,
      },
    },
    max_output_tokens: 2048,
    store: false,
  };

  let upstream: Response;
  try {
    upstream = await (options.fetchImpl ?? fetch)(RESPONSES_URL, {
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
    throw new Error("Infographic AI provider request failed or timed out");
  }
  if (!upstream.ok) {
    throw new Error("Infographic AI provider HTTP " + upstream.status);
  }

  let body: string;
  try {
    body = await upstream.text();
  } catch {
    throw new Error("Infographic AI provider response was unreadable");
  }
  if (!body || body.length > MAX_RESPONSE_CHARS) {
    throw new RangeError("Invalid infographic AI provider response length");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(body) as unknown;
  } catch {
    throw new RangeError("Infographic AI provider response was not valid JSON");
  }
  return parseInfographicAiPlan(singleOutput(decoded));
}
