import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";
import { parseInfographicAiPlan } from "@/lib/infographicAiPlanning";

/**
 * T24-M — browser-only safe transport to the opt-in localhost infographic
 * endpoint. Never invokes a provider directly or modifies editor history.
 */
export interface LocalInfographicAiClientOptions {
  readonly fetchImpl?: typeof fetch;
  readonly signal?: AbortSignal;
}

const ENDPOINT = "/api/ai/infographic";
const MAX_PROMPT_CHARS = 1000;
const MAX_REQUEST_CHARS = 12_000;
const MAX_REQUEST_BYTES = 16_384;
const MAX_RESPONSE_CHARS = 8192;

export async function requestLocalInfographicAiPlan(
  prompt: string,
  scene: MultiObjectScene,
  layer: DotInfographicLayerV1,
  options: LocalInfographicAiClientOptions = {}
): Promise<string> {
  if (typeof prompt !== "string" || !prompt.trim() ||
      prompt.length > MAX_PROMPT_CHARS) {
    throw new RangeError("Infographic AI prompt must contain 1–1000 characters");
  }
  if (!scene || typeof scene !== "object" || !Array.isArray(scene.objects) ||
      scene.objects.length > 128) {
    throw new RangeError("Invalid or oversized DOT scene");
  }

  // Always rebuild from a field allowlist. Never spread untrusted objects:
  // accidental ID counters, dot buffers, provider settings or API secrets
  // must not be sent even if a caller adds them at runtime.
  const cleanScene = createMultiObjectScene({
    id: scene.id,
    name: scene.name,
    objects: scene.objects.map((obj) => ({
      id: obj.id,
      shape: obj.shape,
      ...(obj.label === undefined ? {} : { label: obj.label }),
      position: { x: obj.position.x, y: obj.position.y },
      scale: obj.scale,
      rotation: obj.rotation,
    })),
  });
  const cleanLayer = validateDotInfographicLayerV1(
    layer, new Set(cleanScene.objects.map((obj) => obj.id))
  );
  const payload = JSON.stringify({
    prompt,
    scene: { id: cleanScene.id, name: cleanScene.name, objects: cleanScene.objects },
    infographic: cleanLayer,
  });
  if (payload.length > MAX_REQUEST_CHARS ||
      new TextEncoder().encode(payload).length > MAX_REQUEST_BYTES) {
    throw new RangeError("Infographic AI request context is too large");
  }

  if (options.signal?.aborted) throw new Error("Infographic AI request canceled");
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
    if (options.signal?.aborted) throw new Error("Infographic AI request canceled");
    throw new Error("Infographic AI planning request failed");
  }

  if (options.signal?.aborted) throw new Error("Infographic AI request canceled");
  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("Local infographic AI generation is disabled or unavailable");
    }
    throw new Error("Infographic AI planning request failed (HTTP " + response.status + ")");
  }
  const advertised = Number(response.headers.get("content-length") ?? 0);
  if (response.status === 204 ||
      (Number.isFinite(advertised) && advertised > MAX_RESPONSE_CHARS)) {
    throw new RangeError("Infographic AI proposal response is invalid or too large");
  }

  let raw: string;
  try {
    raw = await response.text();
  } catch {
    if (options.signal?.aborted) throw new Error("Infographic AI request canceled");
    throw new Error("Infographic AI proposal could not be read");
  }
  if (options.signal?.aborted) throw new Error("Infographic AI request canceled");
  if (!raw || raw.length > MAX_RESPONSE_CHARS) {
    throw new RangeError("Infographic AI proposal response is invalid or too large");
  }
  try {
    // Validate even the local server's output as untrusted.
    const plan = parseInfographicAiPlan(raw);
    return JSON.stringify(plan);
  } catch {
    throw new RangeError("Infographic AI proposal failed strict validation");
  }
}
