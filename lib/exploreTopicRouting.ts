/** E1-B — allowlisted local Explore topic identity; no UI, I/O or model calls. */
export type ExploreTopicId = "sun-earth-motion" | "circuit-components";

export interface ExploreTopicResolution {
  readonly topicId: ExploreTopicId;
  readonly warning: string | null;
}

/**
 * Intentionally RED. Resolve a raw browser query without executing paths or
 * accepting uncurated lesson identities. GREEN is gated on user-run RED tests.
 */
export function resolveExploreTopicQuery(search: string): ExploreTopicResolution {
  void search;
  return { topicId: "sun-earth-motion", warning: null };
}
