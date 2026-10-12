import {
  buildDotAiRequest,
  parseDotAiPlan,
} from "@/lib/aiCommandAdapter";
import { generateOpenAiPlan } from "@/lib/openAiPlanGateway";
import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import type { EditableScene } from "@/lib/sceneEditor";

/**
 * T21: local-development-only JSON gateway. This is NOT a substitute for
 * user authentication and persistent rate limiting on a public deployment.
 * The real Next.js route passes its own server-side environment settings.
 */
export interface LocalAiPlanDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateOpenAiPlan;
}

const MAX_BODY_BYTES = 16_384;
const MAX_OBJECTS = 128;

class TooLargeError extends Error {}

function reply(status: number, message: string): Response {
  return Response.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Vary": "Origin",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function exactKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
  required: readonly string[]
): void {
  if (
    Object.keys(value).some((key) => !allowed.includes(key)) ||
    required.some((key) => !Object.prototype.hasOwnProperty.call(value, key))
  ) {
    throw new RangeError("Unexpected or missing JSON field");
  }
}

function localSameOrigin(request: Request): boolean {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return false;
  }

  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username !== "" ||
    url.password !== "" ||
    url.pathname !== "/api/ai/plan" ||
    url.search !== ""
  ) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin !== url.origin) return false;

  const host = request.headers.get("host");
  if (host !== null && host !== url.host) return false;

  // Reject a browser attempting a cross-site request, even if a proxy
  // rewrites some headers. Never rely on these checks for public auth.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite !== null && fetchSite !== "same-origin") return false;

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost !== null && forwardedHost !== url.host) return false;

  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto !== null && forwardedProto !== "http") return false;

  return true;
}

async function boundedText(request: Request): Promise<string> {
  const advertised = request.headers.get("content-length");
  if (advertised !== null) {
    const length = Number(advertised);
    if (!Number.isSafeInteger(length) || length < 0) {
      throw new RangeError("Invalid Content-Length");
    }
    if (length > MAX_BODY_BYTES) throw new TooLargeError("Request too large");
  }

  const body = request.body;
  if (body === null) throw new RangeError("Missing JSON body");

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new TooLargeError("Request too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (size === 0) throw new RangeError("Empty JSON body");

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/**
 * Reject excess/unknown client data before constructing a T20 request.
 * No caller-supplied system instruction, particle arrays, credentials,
 * model name, endpoint URL, or pre-parsed commands are accepted.
 */
function semanticEditor(body: unknown): {
  prompt: string;
  editor: EditableScene;
} {
  if (!isObject(body)) throw new RangeError("Expected a JSON object");
  exactKeys(body, ["prompt", "scene"], ["prompt", "scene"]);

  if (
    typeof body.prompt !== "string" ||
    body.prompt.trim().length === 0 ||
    body.prompt.length > 1000
  ) {
    throw new RangeError("Prompt must contain 1–1000 characters");
  }

  if (!isObject(body.scene)) throw new RangeError("Invalid scene");
  exactKeys(body.scene, ["id", "name", "objects"], ["id", "name", "objects"]);
  if (!Array.isArray(body.scene.objects) ||
      body.scene.objects.length > MAX_OBJECTS) {
    throw new RangeError("Too many or invalid scene objects");
  }

  const objects = body.scene.objects.map((value: unknown) => {
    if (!isObject(value)) throw new RangeError("Invalid scene object");
    exactKeys(value,
      ["id", "shape", "label", "position", "scale", "rotation"],
      ["id", "shape"]
    );
    if (value.position !== undefined) {
      if (!isObject(value.position)) throw new RangeError("Invalid position");
      exactKeys(value.position, ["x", "y"], ["x", "y"]);
    }
    return value;
  });

  // Scene validator checks shape types, IDs, transforms and duplicate IDs.
  const scene = createMultiObjectScene({
    id: body.scene.id as string,
    name: body.scene.name as string,
    objects: objects as unknown as EditableScene["scene"]["objects"],
  });

  // T20 request construction reads only validated scene metadata.
  // Particle groups and allocation counters are never sent to the model.
  return {
    prompt: body.prompt,
    editor: { scene, groups: [], nextObjectSerial: 1, nextDotId: 0 },
  };
}

/**
 * Return ONLY a validated proposal. Never invoke the T19 scene executor,
 * write local storage, or expose upstream bodies, secrets or stack traces.
 */
export async function handleAiPlanHttpRequest(
  request: Request,
  dependencies: LocalAiPlanDependencies
): Promise<Response> {
  if (!dependencies.enabled || !dependencies.isDevelopment) {
    return reply(403, "Local AI planning is disabled");
  }

  if (!localSameOrigin(request)) {
    return reply(403, "Only local same-origin requests are permitted");
  }
  if (request.method !== "POST") {
    return reply(405, "POST required");
  }

  const mime = request.headers.get("content-type")
    ?.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") {
    return reply(415, "JSON content required");
  }

  if (
    typeof dependencies.apiKey !== "string" ||
    dependencies.apiKey.trim().length === 0 ||
    typeof dependencies.model !== "string" ||
    dependencies.model.trim().length === 0
  ) {
    return reply(503, "Local AI provider is not configured");
  }

  let raw: string;
  try {
    raw = await boundedText(request);
  } catch (error) {
    return error instanceof TooLargeError
      ? reply(413, "JSON request too large")
      : reply(400, "Invalid request body");
  }

  let context: ReturnType<typeof semanticEditor>;
  try {
    context = semanticEditor(JSON.parse(raw));
  } catch {
    return reply(400, "Invalid AI request or scene");
  }

  try {
    const aiRequest = buildDotAiRequest(context.prompt, context.editor);
    const provider = dependencies.generate ?? generateOpenAiPlan;
    const proposed = await provider(aiRequest, {
      apiKey: dependencies.apiKey,
      model: dependencies.model,
    });

    // Revalidate even an injected provider before crossing the HTTP boundary.
    const safe = parseDotAiPlan(JSON.stringify({
      format: proposed.format,
      version: proposed.version,
      summary: proposed.summary,
      script: proposed.script,
    }));

    return Response.json(
      {
        format: safe.format,
        version: safe.version,
        summary: safe.summary,
        script: safe.script,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "Vary": "Origin",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    // Do not reflect upstream account errors, model output or secret values.
    return reply(502, "AI planning request failed");
  }
}
