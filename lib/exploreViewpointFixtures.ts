import {
  createExploreViewpointSet,
  type ExploreViewpointSetV1,
} from "@/lib/exploreViewpointContract";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

/**
 * Offline authored camera viewpoints over the accepted E1-A circuit sketch.
 * Focus is on the *existing* DOT line representing Switch; no new geometry,
 * current-flow simulation, inside view, model provider or storage.
 */
export function getCircuitExploreViewpoints(): ExploreViewpointSetV1 {
  const circuit = getExploreLessonFixture("circuit-components");
  if (!circuit) {
    throw new RangeError("The authored circuit lesson is unavailable");
  }
  return createExploreViewpointSet({
    format: "dot-explore-viewpoints",
    version: 1,
    lessonId: "circuit-components",
    views: [
      {
        id: "circuit-overview",
        kind: "overview",
        title: "Circuit overview",
        description:
          "See the battery, switch and bulb together in a conceptual DOT circuit sketch.",
        focusObjectId: null,
        zoom: 1,
      },
      {
        id: "switch-focus",
        kind: "focus",
        title: "Inspect switch",
        description:
          "Focus on the switch illustrated by a simple DOT line, not a standardized electrical schematic symbol.",
        focusObjectId: "switch",
        zoom: 2,
      },
    ],
  }, circuit);
}
