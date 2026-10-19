import {
  buildExploreAiPlanningRequest,
  previewExploreAiPlanningResponse,
  type ExploreAiPlanningPreviewV1,
  type ExploreAiPlanningRequestV1,
} from "@/lib/exploreAiPlanningContract";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

/**
 * E4-B1: provider-independent, server-owned mock boundary only.
 * This module has no network fallback, external SDK, credentials or UI import.
 */
export type ExploreAiMockGatewayInputV1 =
  | Readonly<{
      mode: "explain-object";
      prompt: string;
      lessonId: string;
      objectId: string;
    }>
  | Readonly<{
      mode: "propose-lesson";
      prompt: string;
    }>;

export interface ExploreAiMockProviderPayloadV1 {
  readonly model: "mock-explore-v1";
  readonly input: readonly [
    Readonly<{ role: "system"; content: string }>,
    Readonly<{ role: "user"; content: string }>
  ];
  readonly text: Readonly<{
    format: Readonly<{
      type: "json_schema";
      name: "dot_explore_explain_v1" | "dot_explore_lesson_v1";
      strict: true;
      schema: Readonly<Record<string, unknown>>;
    }>;
  }>;
  readonly max_output_tokens: 4096;
  readonly store: false;
  readonly tools: readonly [];
}

export type ExploreAiMockProviderTransportV1 =
  (payload: ExploreAiMockProviderPayloadV1) => Promise<unknown>;

export interface ExploreAiMockProviderDependenciesV1 {
  readonly transport: ExploreAiMockProviderTransportV1;
  readonly resolveLesson: (id: string) => ExploreLessonV1 | null;
}

type Schema = Record<string, unknown>;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const MAX_MOCK_ENVELOPE_CHARS = 65_536;
const MAX_MOCK_TEXT_CHARS = 32_768;

/**
 * New schema records and arrays on every request: no shared mutable schema
 * tree and no reliance on the old primitive-command proposal format.
 */
function scalar(type: "string" | "number" | "integer"): Schema {
  return { type };
}

function choice(type: "string" | "integer", values: readonly (string | number)[]): Schema {
  return { type, enum: [...values] };
}

function nullableString(): Schema {
  return { type: ["string", "null"] };
}

function array(items: Schema): Schema {
  return { type: "array", items };
}

function object(properties: Record<string, Schema>): Schema {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

function explanationSchema(): Schema {
  return object({
    format: choice("string", ["dot-explore-ai-proposal"]),
    version: choice("integer", [1]),
    kind: choice("string", ["explain-object"]),
    summary: scalar("string"),
    evidenceStatus: choice("string", ["unverified"]),
    lessonId: scalar("string"),
    objectId: scalar("string"),
    explanation: scalar("string"),
    question: scalar("string"),
  });
}

function newLessonSchema(): Schema {
  const visualObject = object({
    id: scalar("string"),
    label: scalar("string"),
    shape: choice("string", ["dot", "circle", "square", "line", "triangle"]),
    position: object({
      x: scalar("number"),
      y: scalar("number"),
    }),
    scale: scalar("number"),
    rotation: scalar("number"),
  });
  const lesson = object({
    format: choice("string", ["dot-explore-lesson"]),
    version: choice("integer", [1]),
    id: scalar("string"),
    title: scalar("string"),
    scene: object({
      id: scalar("string"),
      name: scalar("string"),
      objects: array(visualObject),
    }),
    dotCounts: array(object({
      objectId: scalar("string"),
      count: scalar("integer"),
    })),
    teaching: array(object({
      objectId: scalar("string"),
      role: scalar("string"),
      explanation: scalar("string"),
      question: scalar("string"),
    })),
    relations: array(object({
      id: scalar("string"),
      from: scalar("string"),
      to: scalar("string"),
      kind: choice("string", ["relative-to", "connects-to", "controls"]),
      description: scalar("string"),
    })),
  });
  const viewpoints = object({
    format: choice("string", ["dot-explore-viewpoints"]),
    version: choice("integer", [1]),
    lessonId: scalar("string"),
    views: array(object({
      id: scalar("string"),
      kind: choice("string", ["overview", "focus"]),
      title: scalar("string"),
      description: scalar("string"),
      focusObjectId: nullableString(),
      zoom: scalar("number"),
    })),
  });
  const sequence = object({
    format: choice("string", ["dot-explore-teaching-sequence"]),
    version: choice("integer", [1]),
    lessonId: scalar("string"),
    steps: array(object({
      id: scalar("string"),
      title: scalar("string"),
      summary: scalar("string"),
      viewpointId: scalar("string"),
      objectId: nullableString(),
    })),
  });
  return object({
    format: choice("string", ["dot-explore-ai-proposal"]),
    version: choice("integer", [1]),
    kind: choice("string", ["propose-lesson"]),
    summary: scalar("string"),
    evidenceStatus: choice("string", ["unverified"]),
    lesson,
    viewpoints,
    sequence,
  });
}

function asRecord(input: unknown, label: string): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new RangeError(label + " must be a plain object");
  }
  return input as Record<string, unknown>;
}

function exactKeys(
  input: Record<string, unknown>,
  keys: readonly string[],
  label: string
): void {
  if (Object.keys(input).length !== keys.length ||
      Object.keys(input).some(key => !keys.includes(key))) {
    throw new RangeError(label + " has missing or unexpected fields");
  }
}

function safeId(input: unknown, label: string): string {
  if (typeof input !== "string" || !SAFE_ID.test(input)) {
    throw new RangeError(label + " must be a safe identifier");
  }
  return input;
}

/** Prepare only from allowlisted data, with the existing E4-A validator. */
function prepareRequest(
  input: ExploreAiMockGatewayInputV1,
  resolveLesson: (id: string) => ExploreLessonV1 | null
): ExploreAiPlanningRequestV1 {
  if (typeof resolveLesson !== "function") {
    throw new RangeError("Trusted Explore lesson resolver is required");
  }
  const proposed = asRecord(input, "Explore gateway input");
  if (proposed.mode === "propose-lesson") {
    exactKeys(proposed, ["mode", "prompt"], "New Explore lesson request");
    return buildExploreAiPlanningRequest(
      proposed.prompt as string, "propose-lesson"
    );
  }
  if (proposed.mode !== "explain-object") {
    throw new RangeError("Unsupported Explore gateway mode");
  }
  exactKeys(proposed, [
    "mode", "prompt", "lessonId", "objectId",
  ], "Explore object explanation request");
  const lessonId = safeId(proposed.lessonId, "Explore lesson ID");
  const objectId = safeId(proposed.objectId, "Explore object ID");

  // The client cannot supply or overwrite a canonical Explore lesson.
  let resolved: ExploreLessonV1 | null;
  try {
    resolved = resolveLesson(lessonId);
  } catch {
    throw new RangeError("Trusted Explore lesson could not be resolved");
  }
  if (!resolved || typeof resolved !== "object" ||
      resolved.id !== lessonId) {
    throw new RangeError("No matching server-owned Explore lesson");
  }
  return buildExploreAiPlanningRequest(
    proposed.prompt as string,
    "explain-object",
    resolved,
    objectId
  );
}

function payloadFromRequest(
  request: ExploreAiPlanningRequestV1
): ExploreAiMockProviderPayloadV1 {
  const explanation = request.mode === "explain-object";
  return {
    model: "mock-explore-v1",
    input: [
      { role: "system", content: request.systemInstruction },
      { role: "user", content: request.userMessage },
    ],
    text: {
      format: {
        type: "json_schema",
        name: explanation ? "dot_explore_explain_v1" : "dot_explore_lesson_v1",
        strict: true,
        schema: explanation ? explanationSchema() : newLessonSchema(),
      },
    },
    max_output_tokens: 4096,
    store: false,
    tools: [],
  };
}

/** Synchronously constructs a mock-only request; no transport is called. */
export function buildExploreAiMockPayload(
  input: ExploreAiMockGatewayInputV1,
  resolveLesson: (id: string) => ExploreLessonV1 | null
): ExploreAiMockProviderPayloadV1 {
  return payloadFromRequest(prepareRequest(input, resolveLesson));
}

/**
 * Require exactly one completed assistant text response from the injected mock.
 * Never return untrusted raw provider metadata or attempt a second response.
 */
function extractMockOutput(response: unknown): string {
  let encoded: string | undefined;
  try {
    encoded = JSON.stringify(response);
  } catch {
    throw new RangeError("Invalid mock Explore response envelope");
  }
  if (typeof encoded !== "string" || !encoded ||
      encoded.length > MAX_MOCK_ENVELOPE_CHARS) {
    throw new RangeError("Invalid or oversized mock Explore response envelope");
  }

  const root = asRecord(response, "Mock Explore response");
  // A mock can simulate an optional Responses-style ID, not supply arbitrary
  // commands, approvals or hidden output fields.
  if (Object.keys(root).some(key => !["status", "output", "id"].includes(key))) {
    throw new RangeError("Unexpected mock Explore response fields");
  }
  if (root.status !== "completed" ||
      !Array.isArray(root.output) || root.output.length !== 1) {
    throw new RangeError("Mock Explore response was not completed once");
  }

  const message = asRecord(root.output[0], "Mock Explore assistant message");
  if (Object.keys(message).some(key =>
      !["id", "type", "role", "status", "content"].includes(key)) ||
      message.type !== "message" || message.role !== "assistant" ||
      message.status !== "completed" ||
      !Array.isArray(message.content) || message.content.length !== 1) {
    throw new RangeError("Mock Explore response must contain one completed assistant message");
  }
  const part = asRecord(message.content[0], "Mock Explore output");
  exactKeys(part, ["type", "text"], "Mock Explore output");
  if (part.type !== "output_text" ||
      typeof part.text !== "string" || !part.text.trim() ||
      part.text.length > MAX_MOCK_TEXT_CHARS) {
    throw new RangeError("Mock Explore output must be bounded assistant JSON text");
  }
  return part.text;
}

function mockDependencies(
  value: ExploreAiMockProviderDependenciesV1
): ExploreAiMockProviderDependenciesV1 {
  const input = asRecord(value, "Explore mock dependencies");
  exactKeys(input, ["transport", "resolveLesson"], "Explore mock dependencies");
  if (typeof input.transport !== "function" ||
      typeof input.resolveLesson !== "function") {
    throw new RangeError("Offline transport and trusted resolver are both required");
  }
  return {
    transport: input.transport as ExploreAiMockProviderTransportV1,
    resolveLesson: input.resolveLesson as (id: string) => ExploreLessonV1 | null,
  };
}

/**
 * One offline mocked transport call; E4-A is always the final validation
 * and human-approval preview gate. Nothing is applied, saved or rendered.
 */
export async function previewExploreAiMockProvider(
  input: ExploreAiMockGatewayInputV1,
  dependencies: ExploreAiMockProviderDependenciesV1
): Promise<ExploreAiPlanningPreviewV1> {
  const mock = mockDependencies(dependencies);
  const request = prepareRequest(input, mock.resolveLesson);
  const payload = payloadFromRequest(request);

  let rawMockResponse: unknown;
  try {
    rawMockResponse = await mock.transport(payload);
  } catch {
    // Do not leak injected transport errors or account-like mock data.
    throw new Error("Offline Explore mock transport failed");
  }

  const proposalText = extractMockOutput(rawMockResponse);
  try {
    return previewExploreAiPlanningResponse(proposalText, request);
  } catch {
    throw new RangeError("Untrusted mock Explore proposal failed validation");
  }
}
