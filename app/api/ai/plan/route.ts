import { handleAiPlanHttpRequest } from "@/lib/aiPlanHttp";

/**
 * T21 local-development-only server route.
 *
 * This endpoint is disabled unless explicitly enabled in .env.local and
 * NODE_ENV is development. A production deployment always rejects requests.
 * Before enabling, run Next.js bound to loopback, not to a LAN interface:
 *   npm run dev -- --hostname 127.0.0.1
 *
 * Public deployment needs real user authentication, durable rate limiting,
 * spending limits, monitoring and a separate security review.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleAiPlanHttpRequest(request, {
    enabled: process.env.DOT_AI_LOCAL_API_ENABLED === "true",
    isDevelopment: process.env.NODE_ENV === "development",
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
  });
}
