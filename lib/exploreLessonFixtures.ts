import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject } from "@/lib/visualObjects";
import {
  createExploreLesson, type ExploreLessonV1,
} from "@/lib/exploreLessonContract";

export interface ExploreLessonFixtureInfo {
  readonly id: string;
  readonly title: string;
}

const FIXTURES: readonly ExploreLessonFixtureInfo[] = [
  { id: "sun-earth-motion", title: "Sun and Earth" },
  { id: "circuit-components", title: "Simple circuit components" },
];

function sunEarthFixture(): ExploreLessonV1 {
  return {
    format: "dot-explore-lesson",
    version: 1,
    id: "sun-earth-motion",
    title: "Sun and Earth",
    // Identical canonical T12 semantic scene: no duplicate geometry model.
    scene: createSolarSystemPreview(800, 600).scene,
    dotCounts: [
      { objectId: "sun", count: 64 },
      { objectId: "earth", count: 36 },
    ],
    teaching: [
      {
        objectId: "sun",
        role: "Star • reference point",
        explanation:
          "The Sun is a star. In this simplified DOT scene it provides the reference point for comparing Earth's position and movement.",
        question: "How does Earth's position change relative to the Sun?",
      },
      {
        objectId: "earth",
        role: "Planet • moving object",
        explanation:
          "Earth is a planet. Select or move Earth to see how its dot-based shape changes position in this authored illustration.",
        question: "What happens to Earth's position when you choose Move Earth?",
      },
    ],
    relations: [
      {
        id: "earth-sun-position",
        from: "earth",
        to: "sun",
        kind: "relative-to",
        description:
          "Compare Earth's illustrated position with the Sun. This is not a gravitational simulation.",
      },
    ],
  };
}

/**
 * An offline educational sketch showing electrical components, not current
 * flow or working circuit physics. Actual DOT dot/line/circle/square shapes.
 */
function circuitComponentsFixture(): ExploreLessonV1 {
  const scene = createMultiObjectScene({
    id: "circuit-components-scene",
    name: "Simple circuit components",
    objects: [
      createVisualObject({
        id: "battery", label: "Battery", shape: "square",
        position: { x: 0.22, y: 0.48 }, scale: 0.32,
      }),
      createVisualObject({
        id: "switch", label: "Switch", shape: "line",
        position: { x: 0.5, y: 0.48 }, scale: 0.24,
      }),
      createVisualObject({
        id: "bulb", label: "Bulb", shape: "circle",
        position: { x: 0.78, y: 0.48 }, scale: 0.32,
      }),
    ],
  });
  return {
    format: "dot-explore-lesson",
    version: 1,
    id: "circuit-components",
    title: "Simple circuit components",
    scene,
    dotCounts: [
      { objectId: "battery", count: 48 },
      { objectId: "switch", count: 16 },
      { objectId: "bulb", count: 36 },
    ],
    teaching: [
      {
        objectId: "battery",
        role: "Battery • energy source",
        explanation:
          "A battery supplies electrical energy in a simple circuit. The square is a DOT illustration, not a standardized schematic symbol.",
        question: "What role does the battery play in the circuit?",
      },
      {
        objectId: "switch",
        role: "Switch • control component",
        explanation:
          "A switch can open or close a conducting path. This DOT line is only a conceptual illustration; moving it does not change a simulated current.",
        question: "What does opening a switch do in a real circuit?",
      },
      {
        objectId: "bulb",
        role: "Bulb • output component",
        explanation:
          "A bulb can convert electrical energy into light. This circle illustrates a bulb without simulating voltage, resistance or light output.",
        question: "Why does a bulb need a complete conducting path?",
      },
    ],
    relations: [
      {
        id: "battery-switch",
        from: "battery",
        to: "switch",
        kind: "connects-to",
        description: "The battery connects to the switch in the conceptual circuit.",
      },
      {
        id: "switch-bulb",
        from: "switch",
        to: "bulb",
        kind: "controls",
        description: "The switch controls whether a real conducting path is open or closed.",
      },
    ],
  };
}

/** Only known, authored offline fixtures may be loaded. */
export function getExploreLessonFixture(id: string): ExploreLessonV1 | null {
  if (id === "sun-earth-motion") {
    return createExploreLesson(sunEarthFixture());
  }
  if (id === "circuit-components") {
    return createExploreLesson(circuitComponentsFixture());
  }
  return null;
}

/** Return a detached catalog description, not mutable internal fixtures. */
export function listExploreLessonFixtures(): readonly ExploreLessonFixtureInfo[] {
  return FIXTURES.map(({ id, title }) => ({ id, title }));
}
