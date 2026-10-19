import { handleExploreAiMockHttpRequest } from "@/lib/exploreAiMockHttp";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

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

  // A valid fixture resolver is server-owned, never client-supplied.
  // No transport is configured: even an opt-in local route returns 503
  // rather than silently calling a real model or generating content.
  return handleExploreAiMockHttpRequest(request, {
    enabled,
    isDevelopment,
    resolveLesson: getExploreLessonFixture,
  });
}
