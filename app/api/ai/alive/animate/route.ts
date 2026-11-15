import { handleDotAliveAnimationHttp } from "@/lib/dotAliveAnimationHttp";

/**
 * C8D LOCAL PILOT ONLY.
 *
 * The new animation planner is separately opt-in. A configured C8A static
 * Gemini key is NOT sufficient to activate paid arbitrary animation search.
 * This is deliberately disabled in production and on non-loopback origins.
 *
 * Local .env.local:
 * DOT_PARTICLE_AI_LOCAL_ENABLED=true (preferred dedicated particle flag)
 * DOT_LEGACY_PARTICLE_API_ENABLED=true (optional legacy alias)
 * DOT_ALIVE_AI_LOCAL_ENABLED=true
 * DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED=true
 * GEMINI_API_KEY=<private key>
 * DOT_PARTICLE_GEMINI_MODEL=gemini-3.5-flash-lite
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function config() {
  return {
    enabled: (process.env.DOT_PARTICLE_AI_LOCAL_ENABLED === "true" ||
      process.env.DOT_LEGACY_PARTICLE_API_ENABLED === "true") &&
      process.env.DOT_ALIVE_AI_LOCAL_ENABLED === "true" &&
      process.env.DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED === "true",
    isDevelopment: process.env.NODE_ENV === "development",
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.DOT_PARTICLE_GEMINI_MODEL ||
      process.env.DOT_ALIVE_GEMINI_MODEL || "gemini-3.5-flash-lite",
  };
}
export async function GET(request: Request): Promise<Response> {
  return handleDotAliveAnimationHttp(request, config());
}
export async function POST(request: Request): Promise<Response> {
  return handleDotAliveAnimationHttp(request, config());
}
