import { handleExploreAiMockHttpRequest } from "@/lib/exploreAiMockHttp";

/**
 * E4-B2 RED-only local mock Explore API. Disabled by default.
 * No real AI provider, credentials, SDK, live mock, UI or public access.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const enabled = process.env.DOT_EXPLORE_AI_LOCAL_ENABLED === "true";
  const isDevelopment = process.env.NODE_ENV === "development";

  if (!enabled || !isDevelopment) {
    return Response.json(
      { error: "Local Explore mock HTTP is disabled" },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
          "Vary": "Origin",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }

  // No transport supplied: any enabled behavior is unfinished in RED and
  // cannot contact a network provider or generate a candidate lesson.
  return handleExploreAiMockHttpRequest(request, {
    enabled,
    isDevelopment,
  });
}
