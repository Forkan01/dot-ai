import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreAiMockProviderTransportV1 } from "@/lib/exploreAiProviderGateway";

/**
 * E4-B2 RED-only HTTP contract. No transport, network or live provider calls.
 * GREEN implementation requires a new explicit user approval.
 */
export interface LocalExploreMockHttpDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly transport?: ExploreAiMockProviderTransportV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
}

/**
 * Disabled requests have a safe 403 response even in RED.
 * Enabled mock handling is intentionally unimplemented for behavioral RED.
 */
export async function handleExploreAiMockHttpRequest(
  request: Request,
  dependencies: LocalExploreMockHttpDependencies
): Promise<Response> {
  void request;
  if (!dependencies?.enabled || !dependencies.isDevelopment) {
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
  throw new RangeError("E4-B2 RED placeholder: local mocked Explore HTTP handling is not implemented");
}
