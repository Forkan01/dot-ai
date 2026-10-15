/** T25-A1 RED: curated prompt routing. No arbitrary AI generation. */
export type StudentLearningIntent = "explore" | "infographic";
export type StudentLearningPath =
  | "/explore?topic=sun-earth-motion"
  | "/infographic?topic=sun-earth-motion";

/** Explicitly unimplemented until contract RED verification. */
export function resolveStudentLearningPrompt(
  text: string,
  intent: StudentLearningIntent
): StudentLearningPath | null {
  void text;
  void intent;
  return null;
}
