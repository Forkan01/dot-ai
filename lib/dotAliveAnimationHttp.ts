import {
  dotAliveLocalOnlyRequest, readLimitedDotAliveJson,
  createDotAliveAiGate, type DotAliveAiGate,
} from "@/lib/dotAliveAiHttp";
import {
  generateDotAliveGeminiAnimation,
} from "@/lib/dotAliveGeminiAnimation";
import { DotAliveGeminiFailure } from "@/lib/dotAliveGeminiVisualSearch";
import {
  parseDotAnimatedAnswerJson,
  type DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import { compileDotAnimatedAnswer } from "@/lib/dotAnimatedAnswerCompiler";
import { assertGeneratedVisualQuality } from "@/lib/dotAnimatedAnswerSemanticQuality";

export interface DotAliveAnimationHttpDeps {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateDotAliveGeminiAnimation;
  readonly gate?: DotAliveAiGate;
  readonly now?: () => number;
}

const localAnimationGate = createDotAliveAiGate();
const COOLDOWN_MS = 60_000;
const RESPONSE_HEADERS = {
  "cache-control": "no-store",
  "vary": "Origin",
  "x-content-type-options": "nosniff",
};

function reply(status: number, data: Record<string, unknown>): Response {
  return Response.json(data, { status, headers: RESPONSE_HEADERS });
}

function validTopic(value: unknown): value is string {
  return typeof value === "string" && value === value.trim() &&
    value.length >= 4 && value.length <= 120 &&
    !/[<>{}\u0000-\u001f\u007f]/.test(value);
}

/**
 * New C8D endpoint, local-only and separately opted-in.
 * GET checks local readiness without provider calls. POST makes AT MOST
 * one potentially billable generation request. No retries, no storage.
 *
 * This intentionally does not modify the existing C8A static-plan endpoint.
 */
export async function handleDotAliveAnimationHttp(
  request: Request, deps: DotAliveAnimationHttpDeps,
): Promise<Response> {
  if (!dotAliveLocalOnlyRequest(request, "/api/ai/alive/animate")) {
    return reply(403, { error: "Local same-origin animation access only" });
  }
  const configured = deps.enabled === true && deps.isDevelopment === true &&
    typeof deps.apiKey === "string" && deps.apiKey.trim().length > 0 &&
    typeof deps.model === "string" && deps.model.trim().length > 0;

  if (request.method === "GET") {
    // A model ID is not a secret. Expose only the sanitized identifier on
    // free local readiness checks to diagnose Particle/Mesh model mismatch.
    const model = deps.model;
    const configuredModel = configured && typeof model === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(model) ? model : null;
    return reply(200, {
      enabled: configured, mode: "dot-animated-answer",
      configuredModel, modelVerified: false,
    });
  }
  if (request.method !== "POST") {
    return reply(405, { error: "Only POST animation generation is permitted" });
  }
  if (!configured) {
    return reply(403, { error: "Local animation generation not enabled" });
  }

  const realHost = request.headers.get("host") ?? new URL(request.url).host;
  if (request.headers.get("origin") !== "http://" + realHost) {
    return reply(403, { error: "Same-origin browser request required" });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json") {
    return reply(415, { error: "JSON input required" });
  }
  let topic: string;
  try {
    const raw = await readLimitedDotAliveJson(request);
    if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
        Object.keys(raw).length !== 1 ||
        !Object.hasOwn(raw, "topic") ||
        !("topic" in raw) || !validTopic(raw.topic)) {
      throw new RangeError("Invalid animation topic");
    }
    topic = raw.topic;
  } catch {
    return reply(400, { error: "Enter a valid 4–120 character animation question" });
  }

  const gate = deps.gate ?? localAnimationGate;
  const now = (deps.now ?? Date.now)();
  if (gate.inFlight || now < gate.nextAllowedAt) {
    return reply(429, { error: "Animation request already running or cooling down" });
  }
  gate.inFlight = true;
  gate.nextAllowedAt = now + COOLDOWN_MS;

  try {
    const generate = deps.generate ?? generateDotAliveGeminiAnimation;
    const generated: DotAnimatedAnswerPlanV1 = await generate(topic, {
      apiKey: deps.apiKey!,
      model: deps.model!,
    });
    // Validate a second time at the HTTP boundary, even when the injected
    // mock generator claims the plan is ready. No model-supplied code runs.
    const received = parseDotAnimatedAnswerJson(JSON.stringify(generated));
    if (received.question !== topic) throw new RangeError("Question mismatch");
    // Reapply visual-completeness and reusable shape templates even when
    // a test provider bypasses the real Gemini adapter. Never trust a
    // merely well-formed but unrecognizable AI animation.
    let plan: DotAnimatedAnswerPlanV1;
    try {
      plan = assertGeneratedVisualQuality(received);
      compileDotAnimatedAnswer(plan);
    } catch {
      throw new DotAliveGeminiFailure("dot-visual-quality-rejected");
    }
    return reply(200, {
      plan,
      mode: "dot-animated-answer",
      source: "gemini",
      modelGenerated: true,
      scientificallyVerified: false,
      persisted: false,
    });
  } catch (error) {
    // These are finite, non-secret categories. Never forward an exception
    // message, raw upstream body, credentials, prompt or provider metadata.
    const code = error instanceof DotAliveGeminiFailure
      ? error.code : "dot-plan-rejected";
    return reply(502, {
      error: "Animation generation failed. No automatic retry was made.",
      code,
    });
  } finally {
    gate.inFlight = false;
  }
}
