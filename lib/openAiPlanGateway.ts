import type { DotAiPlan, DotAiRequest } from "@/lib/aiCommandAdapter";

/**
 * T21 — OpenAI Responses API gateway.
 *
 * This module must only be invoked on the server. The API key must NEVER
 * be sent to browser code, logged, added to errors, or embedded in the
 * model prompt. The model returns a proposal, not an executable action.
 *
 * https://developers.openai.com/api/docs/guides/structured-outputs
 */
export interface OpenAiGatewayOptions {
  /** Server-side credential, normally from process.env.OPENAI_API_KEY. */
  readonly apiKey: string;
  /** Server-side configured model. Never accept a model chosen by an HTTP caller. */
  readonly model: string;
  /** Injectable for tests; production uses the runtime's fetch. */
  readonly fetchImpl?: typeof fetch;
  /** Bounded response timeout; defaults to a conservative server budget. */
  readonly timeoutMs?: number;
}

/**
 * Call the OpenAI Responses API with a strict JSON-schema envelope and
 * locally revalidate the model-produced script via the existing T20 parser.
 *
 * Reject malformed requests, model refusals, upstream errors, incomplete
 * outputs and invalid DOT commands. Never execute commands here.
 *
 * The initial contract deliberately remains RED until the mock tests pass.
 */
export async function generateOpenAiPlan(
  _request: DotAiRequest,
  _options: OpenAiGatewayOptions
): Promise<DotAiPlan> {
  throw new Error("T21 RED: implement secure OpenAI Responses gateway");
}
