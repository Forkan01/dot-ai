import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";

/**
 * E2-C2 offline-only lesson choreography. Every reference points to existing
 * E1-A circuit teaching records and E2-A camera viewpoints. No new physics,
 * renderer, object semantics or autonomous animation are defined here.
 */
export function getCircuitExploreTeachingSequence(): ExploreTeachingSequenceV1 {
  return {
    format: "dot-explore-teaching-sequence",
    version: 1,
    lessonId: "circuit-components",
    steps: [
      {
        id: "circuit-overview-step",
        title: "Circuit overview",
        summary: "See an authored DOT sketch of a simple circuit, not a working electrical simulation.",
        viewpointId: "circuit-overview",
        objectId: null,
      },
      {
        id: "battery-step",
        title: "Meet the battery",
        summary: "Understand the role of a battery in a real electrical circuit.",
        viewpointId: "circuit-overview",
        objectId: "battery",
      },
      {
        id: "switch-step",
        title: "Inspect the switch",
        summary: "Explore how a switch controls a conducting path in a real circuit.",
        viewpointId: "switch-focus",
        objectId: "switch",
      },
      {
        id: "bulb-step",
        title: "Understand the bulb",
        summary: "Learn what a bulb does when a real electrical circuit is complete.",
        viewpointId: "circuit-overview",
        objectId: "bulb",
      },
    ],
  };
}

/** Only the authored circuit currently has an optional teaching sequence. */
export function getExploreTeachingSequenceFixture(
  lessonId: string
): ExploreTeachingSequenceV1 | null {
  return lessonId === "circuit-components"
    ? getCircuitExploreTeachingSequence()
    : null;
}
