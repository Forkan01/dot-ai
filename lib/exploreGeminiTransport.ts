import type { ExploreAiMockProviderTransportV1 } from "@/lib/exploreAiProviderGateway";

/**
 * E4-B3C-A RED ONLY — inert server-side Gemini Interactions transport.
 * Explicit injection allows tests to provide synthetic HTTP responses.
 * This file contains no default network client, SDK, environment secrets,
 * live API route, or UI integration. GREEN needs separate authorization.
 */
export type ExploreGeminiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreGeminiTransportOptionsV1 {
  readonly apiKey: string;
  readonly model: string;
  readonly httpClient: ExploreGeminiHttpClientV1;
  readonly timeoutMs?: number;
}

/** Compile-safe intentionally unfinished RED placeholder. */
export function createExploreGeminiTransport(
  options: ExploreGeminiTransportOptionsV1
): ExploreAiMockProviderTransportV1 {
  void options;
  return async payload => {
    void payload;
    throw new Error("E4-B3C-A RED placeholder: offline Gemini adapter not implemented");
  };
}
