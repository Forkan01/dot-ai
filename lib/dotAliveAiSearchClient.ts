import {
  parseAmVisualPlanJson,
  type AmValidatedProposal,
} from "@/lib/safeVisualPlanning";
import type { StudentLearningIntent } from "@/lib/studentLearningRoutes";

/** Client transport only; never includes a model or credential. */
export async function isDotAliveLocalAiReady(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch("/api/ai/alive", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
    if (!response.ok) return false;
    const data: unknown = await response.json();
    return !!data && typeof data === "object" &&
      !Array.isArray(data) &&
      (data as Record<string, unknown>).enabled === true;
  } catch {
    return false;
  }
}

/**
 * Each call is a deliberate user submission; no retries or persistence.
 * Validate even a successful HTTP result again on the client before review.
 */
export async function requestDotAliveAiVisual(
  topic: string,
  intent: StudentLearningIntent,
): Promise<AmValidatedProposal> {
  const response = await fetch("/api/ai/alive", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, intent }),
  });
  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("AI is busy or cooling down. Check usage before another attempt.");
    }
    if (response.status === 403) {
      throw new Error("Local AI search is disabled. Offline samples remain available.");
    }
    // The local route returns only a fixed-category redacted error code.
    // Never forward arbitrary upstream text or a provider response body.
    let code = "unclassified";
    try {
      const body: unknown = await response.json();
      const allowed = [
        "provider-400", "provider-schema-400", "provider-request-400",
        "provider-401", "provider-403", "provider-404",
        "provider-429", "provider-5xx", "provider-other",
        "network-or-timeout", "response-oversize", "response-invalid",
        "response-incomplete", "dot-plan-rejected",
      ];
      if (body && typeof body === "object" && !Array.isArray(body) &&
          "code" in body && typeof body.code === "string" &&
          allowed.includes(body.code)) code = body.code;
    } catch {
      // Use an unclassified error rather than exposing raw response data.
    }
    throw new Error(
      "AI visual request failed (" + code +
      "). Do not retry until we check model access and usage.",
    );
  }
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      (body as Record<string, unknown>).reviewRequired !== true ||
      (body as Record<string, unknown>).intent !== intent) {
    throw new RangeError("Unexpected AI review response");
  }
  return parseAmVisualPlanJson(JSON.stringify(
    (body as Record<string, unknown>).plan,
  ));
}
