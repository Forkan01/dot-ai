import { handleInfographicAiHttpRequest } from "@/lib/infographicAiHttp";

/**
 * T24-M dedicated infographic-only local development route.
 * Distinct from existing /api/ai/plan DOT command endpoint.
 * Never enable this route in production without authentication,
 * persistent rate limiting, monitoring, spending and abuse limits.
 *
 * To opt in during local development, bind Next.js to loopback:
 * npm run dev -- --hostname 127.0.0.1
 * and set DOT_INFOGRAPHIC_AI_LOCAL_ENABLED=true in .env.local.
 * No provider call may occur without the explicit local opt-in.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleInfographicAiHttpRequest(request, {
    enabled: process.env.DOT_INFOGRAPHIC_AI_LOCAL_ENABLED === "true",
    isDevelopment: process.env.NODE_ENV === "development",
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
  });
}
