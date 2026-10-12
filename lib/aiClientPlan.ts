import { parseDotAiPlan } from "@/lib/aiCommandAdapter";
import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T21 browser transport. No provider secrets, model or API URL are accepted.
 * The response is only a proposal for the existing explicit T20 review flow.
 */
export interface LocalAiClientOptions {
  readonly fetchImpl?: typeof fetch;
  readonly signal?: AbortSignal;
}

const MAX_PROMPT_CHARS = 1000;
const MAX_CONTEXT_CHARS = 12_000;
const MAX_BODY_BYTES = 16_384;
const MAX_RESPONSE_CHARS = 16_384;
const ENDPOINT = "/api/ai/plan";

export async function requestLocalDotAiPlan(
  prompt: string,
  scene: MultiObjectScene,
  options: LocalAiClientOptions = {}
): Promise<string> {
  if (
    typeof prompt !== "string" ||
    prompt.trim().length === 0 ||
    prompt.length > MAX_PROMPT_CHARS
  ) {
    throw new RangeError("AI prompt must contain 1–1000 characters");
  }

  // Strict allowlist; do not spread an object that might contain live particle
  // coordinates, ID counters, credentials, or untrusted model instructions.
  if (!scene || typeof scene !== "object" || !Array.isArray(scene.objects)) {
    throw new RangeError("Invalid DOT scene");
  }
  if (scene.objects.length > 128) {
    throw new RangeError("AI requests support at most 128 scene objects");
  }

  const clean = createMultiObjectScene({
    id: scene.id,
    name: scene.name,
    objects: scene.objects.map((object) => ({
      id: object.id,
      shape: object.shape,
      ...(object.label === undefined ? {} : { label: object.label }),
      position: { x: object.position.x, y: object.position.y },
      scale: object.scale,
      rotation: object.rotation,
    })),
  });
  const semanticScene = {
    id: clean.id,
    name: clean.name,
    objects: clean.objects,
  };
  const payload = JSON.stringify({ prompt, scene: semanticScene });
  if (
    payload.length > MAX_CONTEXT_CHARS ||
    new TextEncoder().encode(payload).length > MAX_BODY_BYTES
  ) {
    throw new RangeError("AI scene context is too large");
  }

  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: options.signal,
    });
  } catch {
    if (options.signal?.aborted) {
      throw new Error("AI request canceled");
    }
    throw new Error("AI planning request failed");
  }

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("Local AI planning is disabled or unavailable");
    }
    throw new Error("AI planning request failed (HTTP " + response.status + ")");
  }

  const advertised = Number(response.headers.get("content-length") ?? 0);
  if (
    (Number.isFinite(advertised) && advertised > MAX_RESPONSE_CHARS) ||
    response.status === 204
  ) {
    throw new RangeError("AI proposal response is invalid or too large");
  }

  let raw: string;
  try {
    raw = await response.text();
  } catch {
    throw new Error("AI proposal response could not be read");
  }
  if (raw.length === 0 || raw.length > MAX_RESPONSE_CHARS) {
    throw new RangeError("AI proposal response is invalid or too large");
  }

  let validated: ReturnType<typeof parseDotAiPlan>;
  try {
    validated = parseDotAiPlan(raw);
  } catch {
    // Do not echo server-supplied content in a browser-visible error.
    throw new RangeError("AI proposal failed DOT validation");
  }
  return JSON.stringify({
    format: validated.format,
    version: validated.version,
    summary: validated.summary,
    script: validated.script,
  });
}
