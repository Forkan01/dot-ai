/**
 * T25-A1 — safe, deterministic routing to an authored local teaching scene.
 * We do not interpret arbitrary prompts as AI generations or encode private
 * user input in URLs. New topics require explicit, validated scene fixtures.
 */
export type StudentLearningIntent = "explore" | "infographic";
export type StudentLearningPath =
  | "/explore?topic=sun-earth-motion"
  | "/infographic?topic=sun-earth-motion";

const KNOWN_TOPIC = /\b(?:sun|earth|solar\s+system|planets?|motion|orbits?)\b/i;
const LOCAL_ROUTE: Readonly<Record<StudentLearningIntent, StudentLearningPath>> = {
  explore: "/explore?topic=sun-earth-motion",
  infographic: "/infographic?topic=sun-earth-motion",
};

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
  if (!KNOWN_TOPIC.test(trimmed)) return null;
  return LOCAL_ROUTE[intent];
}
