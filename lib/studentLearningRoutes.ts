/**
 * Safe deterministic routing to authored local teaching scenes. Never encode
 * raw user requests in URLs or make an AI/network request.
 */
export type StudentLearningIntent = "explore" | "infographic";
export type StudentLearningPath =
  | "/explore?topic=sun-earth-motion"
  | "/explore?topic=circuit-components"
  | "/infographic?topic=sun-earth-motion";

const SOLAR_TOPIC = /\b(?:sun|earth|solar\s+system|planets?|motion|orbits?)\b/i;
const CIRCUIT_TOPIC = /\b(?:circuits?|batter(?:y|ies)|switch(?:es)?|light\s+bulbs?|bulbs?)\b/i;
const SOLAR_EXPLORE: StudentLearningPath = "/explore?topic=sun-earth-motion";
const SOLAR_INFOGRAPHIC: StudentLearningPath = "/infographic?topic=sun-earth-motion";
const CIRCUIT_EXPLORE: StudentLearningPath = "/explore?topic=circuit-components";

export function resolveStudentLearningPrompt(
  text: string,
  intent: StudentLearningIntent
): StudentLearningPath | null {
  if (intent !== "explore" && intent !== "infographic") {
    throw new RangeError("Unsupported DOT learning view");
  }
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (trimmed.length < 1 || trimmed.length > 500) return null;

  // Preserve all accepted T25-A1 Sun/Earth mappings, including mixed topics.
  if (SOLAR_TOPIC.test(trimmed)) {
    return intent === "explore" ? SOLAR_EXPLORE : SOLAR_INFOGRAPHIC;
  }
  // Only Explore has a validated authored circuit fixture at this stage.
  if (intent === "explore" && CIRCUIT_TOPIC.test(trimmed)) {
    return CIRCUIT_EXPLORE;
  }
  return null;
}
