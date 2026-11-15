import {
  parseDotAnimatedAnswerJson,
  type DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import { compileDotAnimatedAnswer } from "@/lib/dotAnimatedAnswerCompiler";
import { assertGeneratedVisualQuality } from "@/lib/dotAnimatedAnswerSemanticQuality";

const ENDPOINT = "/api/ai/alive/animate";
const KNOWN_CODES = new Set([
  "provider-400", "provider-401", "provider-403", "provider-404",
  "provider-429", "provider-500", "provider-502", "provider-503",
  "provider-504", "provider-5xx", "provider-other",
  "network-or-timeout", "response-oversize", "response-invalid",
  "response-incomplete", "dot-plan-rejected", "dot-visual-quality-rejected",
]);

/** Non-billable readiness request; only returns an opt-in boolean. */
export async function dotAliveAnimationAiReady(
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetchImpl(ENDPOINT, {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) return false;
    const raw: unknown = await response.json();
    return !!raw && typeof raw === "object" &&
      "enabled" in raw && raw.enabled === true &&
      "mode" in raw && raw.mode === "dot-animated-answer";
  } catch {
    return false;
  }
}

export async function requestDotAliveAnimatedAnswer(
  topic: string,
  fetchImpl: typeof fetch = fetch,
): Promise<DotAnimatedAnswerPlanV1> {
  if (typeof topic !== "string" || topic.trim() !== topic ||
      topic.length < 4 || topic.length > 120 ||
      /[<>{}\u0000-\u001f\u007f]/.test(topic)) {
    throw new RangeError("Please enter a 4–120 character learning question.");
  }
  let response: Response;
  try {
    response = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topic }),
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new Error(
      "Animation request failed (network-or-timeout). " +
      "Check provider usage before trying again.",
    );
  }
  if (!response.ok) {
    let code = response.status === 429 ? "cooldown" : "unclassified";
    if (response.status !== 429) {
      try {
        const body: unknown = await response.json();
        if (body && typeof body === "object" &&
            "code" in body && typeof body.code === "string" &&
            KNOWN_CODES.has(body.code)) {
          code = body.code;
        }
      } catch {
        // Never forward arbitrary server text or upstream data.
      }
    }
    const upstreamMessages: Record<string, string> = {
      "provider-500": "Gemini returned HTTP 500 (internal provider error).",
      "provider-502": "Gemini returned HTTP 502 (upstream gateway error).",
      "provider-503": "Gemini returned HTTP 503 (service unavailable or overloaded).",
      "provider-504": "Gemini returned HTTP 504 (provider deadline exceeded).",
      "provider-5xx": "Gemini returned a server error (5xx).",
    };
    if (code in upstreamMessages) {
      throw new Error(
        upstreamMessages[code] +
        " No automatic retry. Check API usage and the configured particle model before approving another request.",
      );
    }
    if (code === "dot-visual-quality-rejected") {
      throw new Error(
        "DOT rejected this AI plan because essential visual parts or " +
        "their motion were not recognizable. No automatic retry was made.",
      );
    }
    throw new Error(
      "AI DOT animation failed (" + code +
      "). No automatic retry. Check API usage before resubmitting.",
    );
  }
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("AI DOT animation response was not valid JSON.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      !("mode" in data) || data.mode !== "dot-animated-answer" ||
      !("modelGenerated" in data) || data.modelGenerated !== true ||
      !("scientificallyVerified" in data) ||
      data.scientificallyVerified !== false ||
      !("plan" in data)) {
    throw new Error("AI DOT animation response was not a validated plan.");
  }
  try {
    // The browser independently rechecks strict schema and compiled geometry.
    // This never executes model-supplied markup or JavaScript.
    const plan = parseDotAnimatedAnswerJson(JSON.stringify(data.plan));
    if (plan.question !== topic) throw new RangeError("Question mismatch");
    const visuallyChecked = assertGeneratedVisualQuality(plan);
    compileDotAnimatedAnswer(visuallyChecked);
    return visuallyChecked;
  } catch {
    throw new Error(
      "AI DOT animation was rejected by the independent safety validator. " +
      "Please inspect provider usage before another call.",
    );
  }
}
