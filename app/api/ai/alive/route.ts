import { handleDotAliveAiHttp } from "@/lib/dotAliveAiHttp";

/**
 * C8A restricted local Gemini visual search:
 * - disabled in production under all configurations;
 * - loopback-only, same-origin POST with bounded input;
 * - never trusts browser-provided credentials or model selection;
 * - no public BYOK/auth assertion, automatic retry or persisted scene.
 *
 * Start locally with:
 * npm run dev -- --hostname 127.0.0.1
 * Legacy route disabled by G5.4 unless DOT_LEGACY_PARTICLE_API_ENABLED=true
 * in addition to DOT_ALIVE_AI_LOCAL_ENABLED=true and the private API key.
 * Mesh-first generation does NOT use this endpoint.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function configuration() {
  return {
    enabled: process.env.DOT_LEGACY_PARTICLE_API_ENABLED === "true" &&
      process.env.DOT_ALIVE_AI_LOCAL_ENABLED === "true",
    isDevelopment: process.env.NODE_ENV === "development",
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.DOT_ALIVE_GEMINI_MODEL || "gemini-3.5-flash-lite",
  };
}

export async function GET(request: Request): Promise<Response> {
  return handleDotAliveAiHttp(request, configuration());
}
export async function POST(request: Request): Promise<Response> {
  return handleDotAliveAiHttp(request, configuration());
}
