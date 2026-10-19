import type { ExploreAiMockProviderTransportV1 } from "@/lib/exploreAiProviderGateway";

/**
 * E4-B3A RED only. An HTTP-like callback must be injected for offline tests.
 * No API endpoint is contacted, and GREEN implementation needs new approval.
 */
export type ExploreOpenAiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreOpenAiTransportOptionsV1 {
  readonly apiKey: string;
  readonly model: string;
  readonly httpClient: ExploreOpenAiHttpClientV1;
  readonly timeoutMs?: number;
}

/**
 * Deliberately incomplete factory, while keeping source imports/types valid.
 * The returned callback always rejects without calling injected or global HTTP.
 */
export function createExploreOpenAiTransport(
  options: ExploreOpenAiTransportOptionsV1
): ExploreAiMockProviderTransportV1 {
  void options;
  return async payload => {
    void payload;
    throw new Error("E4-B3A RED placeholder: offline provider adapter not implemented");
  };
}
