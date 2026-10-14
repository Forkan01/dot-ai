import {
  buildInfographicAiRequest,
  parseInfographicAiPlan,
  type InfographicAiPlan,
} from "@/lib/infographicAiPlanning";
import { generateOpenAiInfographicPlan } from "@/lib/openAiInfographicGateway";
import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import { validateDotInfographicLayerV1, type DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { VisualObject } from "@/lib/visualObjects";

/**
 * T24-M server-only, development-only, user-opt-in HTTP boundary.
 * This is NOT a public-authenticated API; bind the dev server to loopback.
 * No model call occurs until every early rejection and validation passes.
 */
export interface LocalInfographicAiDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateOpenAiInfographicPlan;
}

const MAX_BODY_BYTES = 16_384;
const MAX_OBJECTS = 128;
class BodyTooLarge extends Error {}

function response(status: number, error: string): Response {
  return Response.json({ error }, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function keys(
  value: Record<string, unknown>,
  allowed: readonly string[],
  required: readonly string[] = allowed
): void {
  if (Object.keys(value).some((key) => !allowed.includes(key)) ||
      required.some((key) => !Object.prototype.hasOwnProperty.call(value, key))) {
    throw new RangeError("Invalid infographic request fields");
  }
}

function localSameOrigin(req: Request): boolean {
  let url: URL;
  try {
    url = new URL(req.url);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.username !== "" || url.password !== "" ||
      url.pathname !== "/api/ai/infographic" || url.search !== "") {
    return false;
  }
  if (req.headers.get("origin") !== url.origin) return false;
  const host = req.headers.get("host");
  if (host !== null && host !== url.host) return false;
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;
  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedHost !== null && forwardedHost !== url.host) return false;
  const forwardedProto = req.headers.get("x-forwarded-proto");
  if (forwardedProto !== null && forwardedProto !== "http") return false;
  return true;
}

async function limitedBody(req: Request): Promise<string> {
  const advertised = req.headers.get("content-length");
  if (advertised !== null) {
    const size = Number(advertised);
    if (!Number.isSafeInteger(size) || size < 0) {
      throw new RangeError("Invalid content length");
    }
    if (size > MAX_BODY_BYTES) throw new BodyTooLarge("Body exceeds size limit");
  }
  if (!req.body) throw new RangeError("Missing request body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLarge("Body exceeds size limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw new RangeError("Empty request body");
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function validatedContext(body: unknown): {
  prompt: string;
  scene: ReturnType<typeof createMultiObjectScene>;
  infographic: DotInfographicLayerV1;
} {
  if (!record(body)) throw new RangeError("Invalid request JSON object");
  keys(body, ["prompt", "scene", "infographic"]);
  if (typeof body.prompt !== "string" ||
      !body.prompt.trim() || body.prompt.length > 1000) {
    throw new RangeError("Invalid infographic generation prompt");
  }
  if (!record(body.scene)) throw new RangeError("Invalid DOT scene");
  keys(body.scene, ["id", "name", "objects"]);
  if (!Array.isArray(body.scene.objects) ||
      body.scene.objects.length > MAX_OBJECTS) {
    throw new RangeError("Invalid or oversized DOT scene objects");
  }
  for (const obj of body.scene.objects) {
    if (!record(obj)) throw new RangeError("Invalid DOT visual object");
    keys(obj, ["id", "shape", "label", "position", "scale", "rotation"], ["id", "shape"]);
    if (obj.position !== undefined) {
      if (!record(obj.position)) throw new RangeError("Invalid DOT position");
      keys(obj.position, ["x", "y"]);
    }
  }
  const scene = createMultiObjectScene({
    id: body.scene.id as string,
    name: body.scene.name as string,
    objects: body.scene.objects as VisualObject[],
  });
  const infographic = validateDotInfographicLayerV1(
    body.infographic as DotInfographicLayerV1,
    new Set(scene.objects.map((obj) => obj.id))
  );
  return { prompt: body.prompt, scene, infographic };
}

/**
 * Returns only a validated, uncommitted AI plan. No editor history, T17 DOT
 * object identities, particle groups or portable document bytes are touched.
 */
export async function handleInfographicAiHttpRequest(
  request: Request,
  dependencies: LocalInfographicAiDependencies
): Promise<Response> {
  if (!dependencies?.enabled || !dependencies.isDevelopment) {
    return response(403, "Local infographic AI planning is disabled");
  }
  if (!localSameOrigin(request)) {
    return response(403, "Only local same-origin requests are permitted");
  }
  if (request.method !== "POST") return response(405, "POST required");
  const mime = request.headers.get("content-type")
    ?.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") return response(415, "JSON content required");
  if (typeof dependencies.apiKey !== "string" ||
      !dependencies.apiKey.trim() ||
      typeof dependencies.model !== "string" ||
      !dependencies.model.trim()) {
    return response(503, "Local AI provider is not configured");
  }

  let raw: string;
  try {
    raw = await limitedBody(request);
  } catch (error) {
    return error instanceof BodyTooLarge
      ? response(413, "JSON request too large")
      : response(400, "Invalid request body");
  }

  let context: ReturnType<typeof validatedContext>;
  try {
    context = validatedContext(JSON.parse(raw) as unknown);
  } catch {
    return response(400, "Invalid infographic request context");
  }

  try {
    const providerRequest = buildInfographicAiRequest(
      context.prompt, context.infographic, context.scene
    );
    const generate = dependencies.generate ?? generateOpenAiInfographicPlan;
    const untrusted = await generate(providerRequest, {
      apiKey: dependencies.apiKey,
      model: dependencies.model,
    });
    // Even injected test providers are untrusted; reject unknown fields and
    // any autoExecute or autoApprove instead of silently stripping them.
    const validated = parseInfographicAiPlan(JSON.stringify(untrusted));
    return Response.json(validated, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Vary": "Origin",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    // Never disclose API credentials, upstream bodies or provider errors.
    return response(502, "Infographic AI planning request failed");
  }
}

export type { InfographicAiPlan };
