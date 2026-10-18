import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";

/**
 * E2-A deliberately RED: the authored circuit focus fixture is pending
 * the user's observed RED failures. E1-A circuit lesson is unchanged.
 */
export function getCircuitExploreViewpoints(): ExploreViewpointSetV1 {
  return {
    format: "dot-explore-viewpoints",
    version: 1,
    lessonId: "circuit-components",
    views: [
      {
        id: "circuit-overview",
        kind: "overview",
        title: "Circuit overview",
        description: "Overview of the conceptual DOT circuit illustration.",
        focusObjectId: null,
        zoom: 1,
      },
    ],
  };
}
