import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type {
  ExploreAiPlanningPreviewV1,
} from "@/lib/exploreAiPlanningContract";

/**
 * E4-B1 RED-only, provider-independent, server-owned mock boundary.
 * Deliberately no fetch, model SDK, API key, environment or runtime importer.
 */
export type ExploreAiMockGatewayInputV1 =
  | Readonly<{
      mode: "explain-object";
      prompt: string;
      lessonId: string;
      objectId: string;
    }>
  | Readonly<{
      mode: "propose-lesson";
      prompt: string;
    }>;

export interface ExploreAiMockProviderPayloadV1 {
  readonly model: "mock-explore-v1";
  readonly input: readonly [
    Readonly<{ role: "system"; content: string }>,
    Readonly<{ role: "user"; content: string }>
  ];
  readonly text: Readonly<{
    format: Readonly<{
      type: "json_schema";
      name: "dot_explore_explain_v1" | "dot_explore_lesson_v1";
      strict: true;
      schema: Readonly<Record<string, unknown>>;
    }>;
  }>;
  readonly max_output_tokens: 4096;
  readonly store: false;
  readonly tools: readonly [];
}

export type ExploreAiMockProviderTransportV1 =
  (payload: ExploreAiMockProviderPayloadV1) => Promise<unknown>;

export interface ExploreAiMockProviderDependenciesV1 {
  readonly transport: ExploreAiMockProviderTransportV1;
  readonly resolveLesson: (id: string) => ExploreLessonV1 | null;
}

/** RED: intentionally fails; do not manufacture a provider payload yet. */
export function buildExploreAiMockPayload(
  input: ExploreAiMockGatewayInputV1,
  resolveLesson: (id: string) => ExploreLessonV1 | null
): ExploreAiMockProviderPayloadV1 {
  void input;
  void resolveLesson;
  throw new RangeError("E4-B1 RED placeholder: mocked Explore provider request not implemented");
}

/** RED: intentionally fails; never starts real or mocked transport yet. */
export async function previewExploreAiMockProvider(
  input: ExploreAiMockGatewayInputV1,
  dependencies: ExploreAiMockProviderDependenciesV1
): Promise<ExploreAiPlanningPreviewV1> {
  void input;
  void dependencies;
  throw new RangeError("E4-B1 RED placeholder: mocked Explore provider preview not implemented");
}
