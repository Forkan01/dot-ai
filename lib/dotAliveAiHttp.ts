import {
  generateDotAliveGeminiVisualPlan, DotAliveGeminiFailure,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  parseAmVisualPlanJson,
  type AmVisualPlanV1,
} from "@/lib/safeVisualPlanning";

export interface DotAliveAiGate {
  inFlight: boolean;
  nextAllowedAt: number;
}
export function createDotAliveAiGate(): DotAliveAiGate {
  return { inFlight: false, nextAllowedAt: 0 };
}

/** Local process-only throttle, NOT durable multi-user or production billing protection. */
const localGate = createDotAliveAiGate();

export interface DotAliveAiHttpDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateDotAliveGeminiVisualPlan;
  readonly gate?: DotAliveAiGate;
  readonly now?: () => number;
}
const MAX_BODY_BYTES = 2048;
const COOLDOWN_MS = 60000;

function respond(status: number, value: Record<string, unknown>): Response {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Next.js 16 can normalize a route Request URL to localhost while keeping
 * the original 127.0.0.1 Host / X-Forwarded-Host. Verify all authorities are
 * loopback *and on the same port*, instead of comparing hostname strings.
 * External Host/forwarding aliases, userinfo and differing ports still fail.
 */
function loopbackAuthority(value: string | null, port: string): boolean {
  if (!value || /[\s,/@\\]/.test(value)) return false;
  try {
    const parsed = new URL("http://" + value);
    return LOOPBACK_HOSTS.has(parsed.hostname) &&
      parsed.host === value &&
      (parsed.port || "80") === port &&
      !parsed.username && !parsed.password &&
      parsed.pathname === "/" && !parsed.search && !parsed.hash;
  } catch {
    return false;
  }
}

/**
 * Shared local-only host boundary for C8A, C8D and the new G5
 * mesh pilot. Reject every path except the three explicitly owned
 * endpoints. The full origin check for POST is applied by each handler.
 */
export function dotAliveLocalOnlyRequest(
  req: Request, expectedPath: "/api/ai/alive" | "/api/ai/alive/animate" | "/api/ai/mesh/generate" | "/api/ai/mesh/animation-plan" | "/api/ai/mesh/experience" | "/api/ai/mesh/general",
): boolean {
  let url: URL;
  try { url = new URL(req.url); } catch { return false; }
  if (url.protocol !== "http:" ||
      !LOOPBACK_HOSTS.has(url.hostname) ||
      url.username || url.password ||
      url.pathname !== expectedPath || url.search || url.hash) return false;
  const port = url.port || "80";
  const host = req.headers.get("host");
  if (host !== null && !loopbackAuthority(host, port)) return false;
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin" && site !== "none") return false;
  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedHost !== null &&
      !loopbackAuthority(forwardedHost, port)) return false;
  const forwardedProto = req.headers.get("x-forwarded-proto");
  if (forwardedProto !== null && forwardedProto !== "http") return false;
  return true;
}

function localRequest(req: Request): boolean {
  return dotAliveLocalOnlyRequest(req, "/api/ai/alive");
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function readLimitedDotAliveJson(request: Request): Promise<unknown> {
  const advertised = request.headers.get("content-length");
  if (advertised !== null &&
      (!Number.isSafeInteger(Number(advertised)) ||
        Number(advertised) < 0 || Number(advertised) > MAX_BODY_BYTES)) {
    throw new RangeError("Invalid request length");
  }
  if (!request.body) throw new RangeError("Missing JSON body");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new RangeError("AI visual request body exceeds limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  if (total === 0) throw new RangeError("Empty JSON body");
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
}

/**
 * C8A: local-dev-only, same-origin, explicitly opted-in API. GET performs
 * zero model calls. POST issues at most one provider attempt per accepted
 * click, with a process-local cooldown and no retries.
 */
export async function handleDotAliveAiHttp(
  request: Request, deps: DotAliveAiHttpDependencies,
): Promise<Response> {
  if (!localRequest(request)) {
    return respond(403, { error: "Only local same-origin AI access is permitted" });
  }
  const configured = deps.enabled && deps.isDevelopment &&
    typeof deps.apiKey === "string" && deps.apiKey.trim().length > 0 &&
    typeof deps.model === "string" && deps.model.trim().length > 0;
  if (request.method === "GET") {
    return respond(200, { enabled: configured });
  }
  if (request.method !== "POST") {
    return respond(405, { error: "POST required" });
  }
  if (!configured) {
    return respond(403, { error: "Local AI visual search is disabled or unconfigured" });
  }
  // Compare browser Origin to its actual Host header. Next.js may rewrite
  // request.url to localhost even when the browser used 127.0.0.1.
  const actualHost = request.headers.get("host") ?? new URL(request.url).host;
  if (request.headers.get("origin") !== "http://" + actualHost) {
    return respond(403, { error: "Same-origin request required" });
  }
  const mime = request.headers.get("content-type")
    ?.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") {
    return respond(415, { error: "JSON content required" });
  }

  let topic: string;
  let intent: string;
  try {
    const input = await readLimitedDotAliveJson(request);
    if (!object(input) || Object.keys(input).length !== 2 ||
        !Object.hasOwn(input, "topic") || !Object.hasOwn(input, "intent") ||
        typeof input.topic !== "string" ||
        input.topic !== input.topic.trim() ||
        input.topic.length < 4 || input.topic.length > 120 ||
        /[<>{}\u0000-\u001f\u007f]/.test(input.topic) ||
        (input.intent !== "explore" && input.intent !== "infographic")) {
      throw new RangeError("Invalid AI visual search input");
    }
    topic = input.topic;
    intent = input.intent;
  } catch {
    return respond(400, { error: "Enter a valid 4–120 character learning topic" });
  }

  const gate = deps.gate ?? localGate;
  const now = (deps.now ?? Date.now)();
  if (gate.inFlight || now < gate.nextAllowedAt) {
    return respond(429, { error: "Local AI visual search is busy or cooling down" });
  }
  // Synchronous admission before the first async provider operation prevents
  // concurrent requests within this Node process. Not a durable quota ledger.
  gate.inFlight = true;
  gate.nextAllowedAt = now + COOLDOWN_MS;
  try {
    const generate = deps.generate ?? generateDotAliveGeminiVisualPlan;
    const untrusted: AmVisualPlanV1 = await generate(topic, {
      apiKey: deps.apiKey!,
      model: deps.model!,
    });
    // Re-run the strict AM validator even for an injected test provider.
    const validated = parseAmVisualPlanJson(JSON.stringify(untrusted));
    return respond(200, { intent, plan: validated.plan, reviewRequired: true });
  } catch (error) {
    // Redacted finite diagnostic code, not a provider body, arbitrary error,
    // key, URL or generated prompt. Do NOT automatically retry: a failed
    // upstream attempt may still have consumed quota.
    const code = error instanceof DotAliveGeminiFailure
      ? error.code : "dot-plan-rejected";
    return respond(502, {
      error: "AI visual generation failed. Check model availability or provider usage before another attempt.",
      code,
    });
  } finally {
    gate.inFlight = false;
  }
}
