import {
  buildExploreAiMockPayload,
  previewExploreAiMockProvider,
  type ExploreAiMockGatewayInputV1,
  type ExploreAiMockProviderTransportV1,
} from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B2: local-development-only HTTP boundary around the accepted E4-B1
 * offline mock gateway. No provider SDK, global network, environment access,
 * persistent state or client-controlled model/transport/resolver.
 */
export interface LocalExploreMockHttpDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly transport?: ExploreAiMockProviderTransportV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
}

const MAX_BODY_BYTES = 4_096;
const INPUT_EXPLAIN = ["mode", "prompt", "lessonId", "objectId"] as const;
const INPUT_PROPOSE = ["mode", "prompt"] as const;

class BodyTooLargeError extends Error {}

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

function reviewReply(preview: Awaited<ReturnType<typeof previewExploreAiMockProvider>>): Response {
  return Response.json(
    {
      proposal: preview.proposal,
      requiresApproval: preview.requiresApproval,
      warning: preview.warning,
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
}

/** Local-only, same-origin POST guard; never suitable for public authentication. */
function permittedLocalOrigin(request: Request): boolean {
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
    url.pathname !== "/api/ai/explore" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    return false;
  }

  if (request.headers.get("origin") !== url.origin) return false;

  const host = request.headers.get("host");
  if (host !== null && host !== url.host) return false;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite !== null && fetchSite !== "same-origin") return false;

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost !== null && forwardedHost !== url.host) return false;

  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto !== null && forwardedProto !== "http") return false;

  return true;
}

async function boundedJsonText(request: Request): Promise<string> {
  const advertised = request.headers.get("content-length");
  if (advertised !== null) {
    const length = Number(advertised);
    if (!Number.isSafeInteger(length) || length < 0) {
      throw new RangeError("Invalid advertised body length");
    }
    if (length > MAX_BODY_BYTES) throw new BodyTooLargeError();
  }

  if (request.body === null) {
    throw new RangeError("Missing JSON body");
  }

  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError();
      }
      parts.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }

  if (size === 0) throw new RangeError("Missing JSON body");
  const bytes = new Uint8Array(size);
  let cursor = 0;
  for (const chunk of parts) {
    bytes.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function asRecord(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError("Explore mock HTTP input must be a JSON object");
  }
  return input as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, keys: readonly string[]): void {
  if (Object.keys(record).length !== keys.length ||
    Object.keys(record).some(key => !(keys as readonly string[]).includes(key))) {
    throw new RangeError("Explore mock HTTP input has invalid fields");
  }
}

/**
 * Only these two exact JSON intents may cross into accepted E4-B1. Input is
 * parsed but not trusted as a semantic lesson, preview or provider payload.
 */
function parseIntent(body: unknown): ExploreAiMockGatewayInputV1 {
  const input = asRecord(body);
  if (input.mode === "explain-object") {
    exactKeys(input, INPUT_EXPLAIN);
    return {
      mode: "explain-object",
      prompt: input.prompt as string,
      lessonId: input.lessonId as string,
      objectId: input.objectId as string,
    };
  }
  if (input.mode === "propose-lesson") {
    exactKeys(input, INPUT_PROPOSE);
    return {
      mode: "propose-lesson",
      prompt: input.prompt as string,
    };
  }
  throw new RangeError("Unsupported Explore HTTP intent");
}

/**
 * Errors from injected transports and untrusted AI output are never echoed
 * to the browser. No retry, global fetch, API key or scene application.
 */
export async function handleExploreAiMockHttpRequest(
  request: Request,
  dependencies: LocalExploreMockHttpDependencies
): Promise<Response> {
  if (!dependencies?.enabled || !dependencies.isDevelopment) {
    return reply(403, "Local Explore mock HTTP is disabled");
  }
  if (!permittedLocalOrigin(request)) {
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

  let raw: string;
  try {
    raw = await boundedJsonText(request);
  } catch (error) {
    return error instanceof BodyTooLargeError
      ? reply(413, "Explore JSON request too large")
      : reply(400, "Invalid Explore JSON body");
  }

  let intent: ExploreAiMockGatewayInputV1;
  try {
    intent = parseIntent(JSON.parse(raw));
  } catch {
    return reply(400, "Invalid Explore AI request");
  }

  // Missing mock dependencies never trigger a resolver or any fallback.
  if (typeof dependencies.transport !== "function" ||
    typeof dependencies.resolveLesson !== "function") {
    return reply(503, "Local Explore mock provider is unavailable");
  }

  // Fail invalid prompt, lesson and object *before* invoking mock transport.
  try {
    buildExploreAiMockPayload(intent, dependencies.resolveLesson);
  } catch {
    return reply(400, "Invalid Explore AI request");
  }

  try {
    const safe = await previewExploreAiMockProvider(intent, {
      transport: dependencies.transport,
      resolveLesson: dependencies.resolveLesson,
    });
    return reviewReply(safe);
  } catch {
    return reply(502, "Mock Explore provider response was rejected");
  }
}
