/** E1-B — allowlisted local Explore topic identity; no UI, I/O or model calls. */
export type ExploreTopicId = "sun-earth-motion" | "circuit-components";

export interface ExploreTopicResolution {
  readonly topicId: ExploreTopicId;
  readonly warning: string | null;
}

const DEFAULT_TOPIC: ExploreTopicId = "sun-earth-motion";
const UNSUPPORTED = "Unsupported Explore lesson. Showing Sun and Earth instead.";

/**
 * Resolve a query using a literal, curated allowlist.
 * Never interpret raw URL input as a file, scene document, or model request.
 */
export function resolveExploreTopicQuery(search: string): ExploreTopicResolution {
  if (typeof search !== "string" || search.length > 256) {
    return { topicId: DEFAULT_TOPIC, warning: UNSUPPORTED };
  }

  if (search.length === 0) {
    return { topicId: DEFAULT_TOPIC, warning: null };
  }

  let parameters: URLSearchParams;
  try {
    parameters = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  } catch {
    return { topicId: DEFAULT_TOPIC, warning: UNSUPPORTED };
  }

  const topics = parameters.getAll("topic");
  if (topics.length === 0) {
    return { topicId: DEFAULT_TOPIC, warning: null };
  }

  if (topics.length !== 1) {
    return { topicId: DEFAULT_TOPIC, warning: UNSUPPORTED };
  }

  const topic = topics[0];
  if (topic === DEFAULT_TOPIC || topic === "circuit-components") {
    return { topicId: topic, warning: null };
  }
  return { topicId: DEFAULT_TOPIC, warning: UNSUPPORTED };
}
