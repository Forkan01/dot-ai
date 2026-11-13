import type {
  StudentLearningIntent, StudentLearningPath,
} from "./studentLearningRoutes";

/**
 * C7A: a strictly allowlisted, offline lesson identity for the shared DOT
 * homepage. No raw prompt, arbitrary URL, AI request, or serialized scene.
 */
export interface DotAliveLesson {
  readonly intent: StudentLearningIntent;
  readonly topic: "sun-earth-motion" | "circuit-components" | "adaptive-dot-objects";
}

export function dotAliveLessonFromRoute(
  path: StudentLearningPath | "/explore?experience=adaptive",
): DotAliveLesson {
  switch (path) {
    case "/explore?topic=sun-earth-motion":
      return { intent: "explore", topic: "sun-earth-motion" };
    case "/explore?topic=circuit-components":
      return { intent: "explore", topic: "circuit-components" };
    case "/infographic?topic=sun-earth-motion":
      return { intent: "infographic", topic: "sun-earth-motion" };
    case "/explore?experience=adaptive":
      return { intent: "explore", topic: "adaptive-dot-objects" };
  }
  // Runtime safety when an unchecked caller tries to pass an unknown path.
  throw new RangeError("Unsupported DOT Alive offline lesson");
}

/** Only Sun/Earth has both verified authored modes. */
export function dotAliveAlternativeLesson(
  lesson: DotAliveLesson,
): DotAliveLesson | null {
  if (lesson.topic !== "sun-earth-motion") return null;
  return {
    topic: "sun-earth-motion",
    intent: lesson.intent === "explore" ? "infographic" : "explore",
  };
}

export function dotAliveLessonTitle(lesson: DotAliveLesson): string {
  return lesson.topic === "circuit-components"
    ? "Circuit components"
    : lesson.topic === "adaptive-dot-objects"
      ? "Adaptive DOT objects"
      : "Sun and Earth motion";
}
