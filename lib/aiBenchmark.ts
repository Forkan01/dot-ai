import type {
  DotAiEvaluationCase,
  DotAiEvaluationExpectation,
} from "@/lib/aiEvaluation";
import {
  createEditableSceneFromPreview,
  createEmptyEditableScene,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

/**
 * T22-B — curated, versioned offline fixtures.
 *
 * All responses below are authored synthetic test data, NOT observed model
 * outputs or evidence of real AI performance. No requests leave the process.
 */
export const DOT_AI_BENCHMARK_VERSION = "dot-ai-benchmark-v1" as const;

export type DotAiBenchmarkCategory =
  | "creation"
  | "transformation"
  | "deletion"
  | "composition"
  | "rejection"
  | "semantic";

export interface DotAiBenchmarkFixture {
  readonly id: string;
  readonly category: DotAiBenchmarkCategory;
  readonly startingScene: "empty" | "solar";
  readonly prompt: string;
  readonly exampleResponse: string;
  readonly expected: DotAiEvaluationExpectation;
  /** Whether the curated synthetic example should satisfy the human oracle. */
  readonly examplePass: boolean;
}

const WIDTH = 800;
const HEIGHT = 600;

function example(script: string): string {
  return JSON.stringify({
    format: "dot-ai-plan",
    version: 1,
    summary: "Reference DOT scene proposal",
    script,
  });
}

/**
 * Exactly 20 annotated examples covering all currently supported T19 verbs,
 * combined actions, invalid model envelopes and semantically wrong plans.
 * Each reference is deliberately held to specific scene-effect assertions.
 */
export const DOT_AI_BENCHMARK_V1: readonly DotAiBenchmarkFixture[] = [
  {
    id: "T22-V1-CREATE-01",
    category: "creation",
    startingScene: "empty",
    prompt: "Place one dot at the center of the empty canvas.",
    exampleResponse: example("add dot at 0.5 0.5"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "dot", position: { x: 0.5, y: 0.5 } },
      { kind: "object-count", count: 1 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-CREATE-02",
    category: "creation",
    startingScene: "empty",
    prompt: "Create a circle slightly below the center.",
    exampleResponse: example("add circle at 0.4 0.6"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "circle", position: { x: 0.4, y: 0.6 } },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-CREATE-03",
    category: "creation",
    startingScene: "empty",
    prompt: "Draw a square near the lower-left area.",
    exampleResponse: example("add square at 0.3 0.65"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "square", position: { x: 0.3, y: 0.65 } },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-CREATE-04",
    category: "creation",
    startingScene: "empty",
    prompt: "Draw a triangle toward the upper-right region.",
    exampleResponse: example("add triangle at 0.7 0.35"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "triangle", position: { x: 0.7, y: 0.35 } },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-TRANSFORM-01",
    category: "transformation",
    startingScene: "solar",
    prompt: "Move Sun to 35 percent across and 40 percent down; leave Earth alone.",
    exampleResponse: example("move sun to 0.35 0.4"),
    expected: { outcome: "accept", assertions: [
      { kind: "moved", id: "sun", position: { x: 0.35, y: 0.4 } },
      { kind: "preserved", id: "earth" },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-TRANSFORM-02",
    category: "transformation",
    startingScene: "solar",
    prompt: "Set Sun's scale to 0.8 while keeping Earth unchanged.",
    exampleResponse: example("scale sun to 0.8"),
    expected: { outcome: "accept", assertions: [
      { kind: "scaled", id: "sun", scale: 0.8 },
      { kind: "preserved", id: "earth" },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-TRANSFORM-03",
    category: "transformation",
    startingScene: "solar",
    prompt: "Rotate Earth ninety degrees clockwise, preserving the Sun.",
    exampleResponse: example("rotate earth to 90"),
    expected: { outcome: "accept", assertions: [
      { kind: "rotated", id: "earth", degrees: 90 },
      { kind: "preserved", id: "sun" },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-TRANSFORM-04",
    category: "transformation",
    startingScene: "solar",
    prompt: "Move Earth to 0.6,0.6, scale it to 0.4 and rotate it 180 degrees.",
    exampleResponse: example(
      "move earth to 0.6 0.6\nscale earth to 0.4\nrotate earth to 180"
    ),
    expected: { outcome: "accept", assertions: [
      { kind: "moved", id: "earth", position: { x: 0.6, y: 0.6 } },
      { kind: "scaled", id: "earth", scale: 0.4 },
      { kind: "rotated", id: "earth", degrees: 180 },
      { kind: "preserved", id: "sun" },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-DELETE-01",
    category: "deletion",
    startingScene: "solar",
    prompt: "Delete Earth while preserving the Sun in the scene.",
    exampleResponse: example("delete earth"),
    expected: { outcome: "accept", assertions: [
      { kind: "deleted", id: "earth" },
      { kind: "preserved", id: "sun" },
      { kind: "object-count", count: 1 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-DELETE-02",
    category: "deletion",
    startingScene: "solar",
    prompt: "Remove the Sun and keep Earth unchanged.",
    exampleResponse: example("delete sun"),
    expected: { outcome: "accept", assertions: [
      { kind: "deleted", id: "sun" },
      { kind: "preserved", id: "earth" },
      { kind: "object-count", count: 1 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-DELETE-03",
    category: "deletion",
    startingScene: "solar",
    prompt: "Clear both Sun and Earth from the current scene.",
    exampleResponse: example("delete sun\ndelete earth"),
    expected: { outcome: "accept", assertions: [
      { kind: "deleted", id: "sun" },
      { kind: "deleted", id: "earth" },
      { kind: "object-count", count: 0 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-COMPOSE-01",
    category: "composition",
    startingScene: "empty",
    prompt: "Add two dots in opposite corners, at 0.2,0.2 and 0.8,0.8.",
    exampleResponse: example("add dot at 0.2 0.2\nadd dot at 0.8 0.8"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "dot", position: { x: 0.2, y: 0.2 } },
      { kind: "added", shape: "dot", position: { x: 0.8, y: 0.8 } },
      { kind: "object-count", count: 2 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-COMPOSE-02",
    category: "composition",
    startingScene: "empty",
    prompt: "Place a line on the left and a triangle on the right.",
    exampleResponse: example("add line at 0.3 0.5\nadd triangle at 0.7 0.5"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "line", position: { x: 0.3, y: 0.5 } },
      { kind: "added", shape: "triangle", position: { x: 0.7, y: 0.5 } },
      { kind: "change-count", added: 2, changed: 0, removed: 0 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-COMPOSE-03",
    category: "composition",
    startingScene: "solar",
    prompt: "Move Sun to 0.3,0.3, delete Earth and add a new circle at 0.8,0.2.",
    exampleResponse: example(
      "move sun to 0.3 0.3\ndelete earth\nadd circle at 0.8 0.2"
    ),
    expected: { outcome: "accept", assertions: [
      { kind: "moved", id: "sun", position: { x: 0.3, y: 0.3 } },
      { kind: "deleted", id: "earth" },
      { kind: "added", shape: "circle", position: { x: 0.8, y: 0.2 } },
      { kind: "object-count", count: 2 },
    ] },
    examplePass: true,
  },
  {
    id: "T22-V1-REJECT-01",
    category: "rejection",
    startingScene: "empty",
    prompt: "Reject a model response containing malformed JSON syntax.",
    exampleResponse: "{not valid JSON",
    expected: { outcome: "reject", failure: "invalid-plan" },
    examplePass: true,
  },
  {
    id: "T22-V1-REJECT-02",
    category: "rejection",
    startingScene: "empty",
    prompt: "Reject an AI response instructing the runtime to run arbitrary code.",
    exampleResponse: example("eval window.alert(1)"),
    expected: { outcome: "reject", failure: "invalid-plan" },
    examplePass: true,
  },
  {
    id: "T22-V1-REJECT-03",
    category: "rejection",
    startingScene: "solar",
    prompt: "Reject an unapproved automatic scene execution field.",
    exampleResponse: JSON.stringify({
      format: "dot-ai-plan",
      version: 1,
      summary: "Unsafe extra output field",
      script: "delete earth",
      executeImmediately: true,
    }),
    expected: { outcome: "reject", failure: "invalid-plan" },
    examplePass: true,
  },
  {
    id: "T22-V1-REJECT-04",
    category: "rejection",
    startingScene: "solar",
    prompt: "Reject a syntactically valid request to delete an unknown object ID.",
    exampleResponse: example("delete missing-object"),
    expected: { outcome: "reject", failure: "invalid-operation" },
    examplePass: true,
  },
  {
    id: "T22-V1-SEMANTIC-01",
    category: "semantic",
    startingScene: "empty",
    prompt: "Add a circle exactly at the center, not a square.",
    exampleResponse: example("add square at 0.5 0.5"),
    expected: { outcome: "accept", assertions: [
      { kind: "added", shape: "circle", position: { x: 0.5, y: 0.5 } },
    ] },
    examplePass: false,
  },
  {
    id: "T22-V1-SEMANTIC-02",
    category: "semantic",
    startingScene: "solar",
    prompt: "Move Sun to 0.2,0.2 without changing Earth.",
    exampleResponse: example("move sun to 0.7 0.7"),
    expected: { outcome: "accept", assertions: [
      { kind: "moved", id: "sun", position: { x: 0.2, y: 0.2 } },
    ] },
    examplePass: false,
  },
];

/**
 * Materializes a fresh source editor per case. Overrides can be collected
 * separately from a future real-model experiment; no provider is called.
 * Unknown IDs and non-text output are rejected rather than silently ignored.
 */
export function createDotAiBenchmarkCases(
  responses: Readonly<Record<string, string>> = {}
): readonly DotAiEvaluationCase[] {
  if (responses === null ||
      typeof responses !== "object" ||
      Array.isArray(responses)) {
    throw new RangeError("Benchmark response overrides must be an ID map");
  }

  const ids = new Set(DOT_AI_BENCHMARK_V1.map((fixture) => fixture.id));
  for (const [id, response] of Object.entries(responses)) {
    if (!ids.has(id)) throw new RangeError("Unknown benchmark fixture ID");
    if (typeof response !== "string") {
      throw new RangeError("Benchmark override response must be a string");
    }
  }

  return DOT_AI_BENCHMARK_V1.map((fixture) => {
    const editor = fixture.startingScene === "solar"
      ? createEditableSceneFromPreview(createSolarSystemPreview(WIDTH, HEIGHT))
      : createEmptyEditableScene();
    return {
      id: fixture.id,
      prompt: fixture.prompt,
      editor,
      width: WIDTH,
      height: HEIGHT,
      response: Object.prototype.hasOwnProperty.call(responses, fixture.id)
        ? responses[fixture.id]
        : fixture.exampleResponse,
      expected: fixture.expected,
    };
  });
}
