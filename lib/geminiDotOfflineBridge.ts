import { createExploreLessonPreview, type ExploreLessonV1 } from "@/lib/exploreLessonContract";
import { createExploreTeachingStepPreview, type ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import { type ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import {
  buildExploreAiPlanningRequest, previewExploreAiPlanningResponse,
  type ExploreAiPlanningPreviewV1,
} from "@/lib/exploreAiPlanningContract";
import { createMultiObjectScene } from "@/lib/multiObjectScenes";
import { createVisualObject } from "@/lib/visualObjects";
import { createInfographicEditor, type InfographicEditorHistory } from "@/lib/infographicEditor";
import {
  parseInfographicAiPlan, previewInfographicAiPlan,
  type InfographicAiPreview,
} from "@/lib/infographicAiPlanning";

/**
 * E4-B3C-AC: OFFLINE ONLY, pure bridge from ONE returned Gemini
 * generateContent text to validated, review-only DOT Explore + Infographic
 * representations. No transport, key, cache, file, API route, or UI mutation.
 *
 * This pilot accepts exactly three marked teaching steps. Unknown/free-form
 * provider output MUST fail closed rather than becoming executable scene data.
 * It is intentionally not a general-purpose LLM planning agent.
 */

export interface GeminiDotTeachingStepV1 {
  readonly index: 1 | 2 | 3;
  readonly heading: string;
  readonly explanation: string;
}

export interface GeminiDotOfflineReviewV1 {
  readonly status: "offline-review-only";
  readonly source: "gemini-generateContent-text";
  readonly evidenceStatus: "unverified";
  readonly requiresApproval: true;
  readonly providerRequests: 0;
  readonly credentialRead: false;
  readonly dispatchAllowed: false;
  readonly steps: readonly GeminiDotTeachingStepV1[];
  readonly explore: {
    readonly preview: ExploreAiPlanningPreviewV1;
    readonly dots: ReturnType<typeof createExploreLessonPreview>;
    readonly firstFocus: ReturnType<typeof createExploreTeachingStepPreview>;
  };
  readonly infographic: {
    readonly preview: InfographicAiPreview;
    readonly sourceHistory: InfographicEditorHistory;
  };
}

const MAX_ENVELOPE_CHARS = 16_384;
const MAX_TEXT_CHARS = 1_000;
const SAFE_TEACHING = /^[^<>{}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/;
const MARKER = /([1-3])\.\s+\*\*([A-Za-z][A-Za-z ]{1,23}):\*\*\s*/g;
const FIXED_PROMPT =
  "Explain photosynthesis to a student in exactly three short steps.";

function plainRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    throw new RangeError("AC expected a plain Gemini response object");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Object.values(descriptors).some(d => !Object.hasOwn(d, "value"))) {
    throw new RangeError("AC rejects getter-based provider objects");
  }
  return value as Record<string, unknown>;
}

/** Extract only candidate[0].content.parts[0].text, discard all metadata. */
export function extractGeminiTeachingText(envelope: unknown): string {
  const root = plainRecord(envelope);
  // Check envelope size without serializing accessors or circular input.
  let encoded: string;
  try {
    encoded = JSON.stringify(root);
  } catch {
    throw new RangeError("AC invalid Gemini envelope");
  }
  if (encoded.length > MAX_ENVELOPE_CHARS) {
    throw new RangeError("AC oversized Gemini envelope");
  }
  if (!Array.isArray(root.candidates) || root.candidates.length !== 1) {
    throw new RangeError("AC requires exactly one Gemini candidate");
  }
  const candidate = plainRecord(root.candidates[0]);
  if (candidate.finishReason !== "STOP") {
    throw new RangeError("AC Gemini candidate was not completed");
  }
  const content = plainRecord(candidate.content);
  if (content.role !== "model" ||
      !Array.isArray(content.parts) || content.parts.length !== 1) {
    throw new RangeError("AC requires one model text part");
  }
  const part = plainRecord(content.parts[0]);
  if (Object.keys(part).length !== 1 || typeof part.text !== "string") {
    throw new RangeError("AC non-text Gemini part rejected");
  }
  if (part.text.trim().length === 0 ||
      part.text.length > MAX_TEXT_CHARS ||
      !SAFE_TEACHING.test(part.text) ||
      part.text.includes("".padEnd(3, "\u0060"))) {
    throw new RangeError("AC unsafe or oversized educational text");
  }
  return part.text;
}

/** Parse the observed model's three numbered bold-heading sentences only. */
export function parseGeminiThreeSteps(text: string): readonly GeminiDotTeachingStepV1[] {
  if (typeof text !== "string" || text.trim().length === 0 ||
      text.length > MAX_TEXT_CHARS || !SAFE_TEACHING.test(text) ||
      text.includes("".padEnd(3, "\u0060"))) {
    throw new RangeError("AC unsafe educational steps");
  }
  const source = text.trim();
  const tags = [...source.matchAll(MARKER)];
  if (tags.length !== 3 || tags[0].index !== 0) {
    throw new RangeError("AC requires three numbered and titled steps");
  }
  return tags.map((tag, idx) => {
    if (Number(tag[1]) !== idx + 1) {
      throw new RangeError("AC steps must be consecutively numbered");
    }
    const heading = tag[2].trim();
    const end = idx + 1 < tags.length ? tags[idx + 1].index : source.length;
    const explanation = source.slice(tag.index! + tag[0].length, end).trim();
    if (heading.length < 2 || heading.length > 24 ||
        explanation.length < 15 || explanation.length > 180 ||
        explanation.includes("**") || explanation.includes("\u0060")) {
      throw new RangeError("AC step text cannot fit a DOT teaching preview");
    }
    return {
      index: (idx + 1) as 1 | 2 | 3, heading, explanation,
    };
  });
}

function exploreProposal(steps: readonly GeminiDotTeachingStepV1[]) {
  const ids = ["stage-one", "stage-two", "stage-three"];
  const scene = createMultiObjectScene({
    id: "gemini-photosynthesis-stages-scene",
    name: "Photosynthesis — three conceptual stages",
    objects: steps.map((step, index) => createVisualObject({
      id: ids[index],
      label: step.heading,
      shape: (["circle", "square", "triangle"] as const)[index],
      position: { x: [0.20, 0.50, 0.80][index], y: 0.48 },
      scale: 0.30,
      rotation: 0,
    })),
  });
  const lesson: ExploreLessonV1 = {
    format: "dot-explore-lesson", version: 1,
    id: "gemini-photosynthesis-three-steps",
    title: "Photosynthesis: three steps (AI draft)",
    scene,
    dotCounts: ids.map(objectId => ({ objectId, count: 24 })),
    teaching: steps.map((step, index) => ({
      objectId: ids[index],
      role: "Conceptual step " + step.index,
      explanation: step.explanation,
      question: "What does the " + step.heading.toLowerCase() +
        " step contribute to the overall process?",
    })),
    relations: [0, 1].map((index) => ({
      id: "stage-relation-" + (index + 1),
      from: ids[index], to: ids[index + 1],
      kind: "connects-to" as const,
      description: "Conceptual teaching sequence, not a physics simulation.",
    })),
  };
  const viewpoints: ExploreViewpointSetV1 = {
    format: "dot-explore-viewpoints", version: 1,
    lessonId: lesson.id,
    views: [
      { id: "overview", kind: "overview",
        title: "Three-step overview",
        description: "Review the three conceptual stages before focusing.",
        focusObjectId: null, zoom: 1 },
      ...steps.map((step, index) => ({
        id: "focus-stage-" + (index + 1),
        kind: "focus" as const,
        title: step.heading,
        description: step.explanation,
        focusObjectId: ids[index],
        zoom: 1.6,
      })),
    ],
  };
  const sequence: ExploreTeachingSequenceV1 = {
    format: "dot-explore-teaching-sequence", version: 1,
    lessonId: lesson.id,
    steps: [
      { id: "start", title: "Overview",
        summary: "Three conceptual teaching stages, pending human review.",
        viewpointId: "overview", objectId: null },
      ...steps.map((step, index) => ({
        id: "teach-" + (index + 1),
        title: step.heading,
        summary: step.explanation,
        viewpointId: "focus-stage-" + (index + 1),
        objectId: ids[index],
      })),
    ],
  };
  return {
    format: "dot-explore-ai-proposal" as const,
    version: 1 as const,
    kind: "propose-lesson" as const,
    summary: "AI-generated three-stage photosynthesis lesson for review.",
    evidenceStatus: "unverified" as const,
    lesson, viewpoints, sequence,
  };
}

/**
 * Uses the SAME validated lesson geometry in the Explore and infographic
 * previews, but never applies either one to the DOT editor or application.
 */
export function previewGeminiAsDotLessons(
  envelope: unknown, width = 800, height = 600
): GeminiDotOfflineReviewV1 {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width < 320 || height < 240 || width > 2560 || height > 1600) {
    throw new RangeError("AC preview viewport is unsupported");
  }
  const steps = parseGeminiThreeSteps(extractGeminiTeachingText(envelope));
  const proposed = exploreProposal(steps);
  const request = buildExploreAiPlanningRequest(FIXED_PROMPT, "propose-lesson");
  const explorePreview = previewExploreAiPlanningResponse(
    JSON.stringify(proposed), request
  );
  if (explorePreview.proposal.kind !== "propose-lesson") {
    throw new RangeError("AC Explore proposal must remain review-only");
  }
  const { lesson, viewpoints, sequence } = explorePreview.proposal;
  const dots = createExploreLessonPreview(lesson, width, height);
  const firstFocus = createExploreTeachingStepPreview(
    sequence, lesson, viewpoints, dots.scene.objects, 1, width, height
  );

  const infographicPlan = parseInfographicAiPlan(JSON.stringify({
    format: "dot-infographic-ai-plan", version: 1,
    summary: "AI-generated photosynthesis steps. Review before applying.",
    diagram: {
      kind: "process-flow", title: "Photosynthesis — three steps",
      steps: steps.map(step => step.heading + ": " + step.explanation),
    },
  }));
  const sourceHistory = createInfographicEditor(
    { nodes: [], links: [] }, lesson.scene
  );
  const infographicPreview = previewInfographicAiPlan(
    infographicPlan, sourceHistory, lesson.scene, width, height
  );
  return {
    status: "offline-review-only",
    source: "gemini-generateContent-text",
    evidenceStatus: "unverified",
    requiresApproval: true,
    providerRequests: 0, credentialRead: false, dispatchAllowed: false,
    steps,
    explore: { preview: explorePreview, dots, firstFocus },
    infographic: { preview: infographicPreview, sourceHistory },
  };
}

/**
 * Source text is the *public educational explanation* from the first live
 * trial, reproduced as a synthetic envelope to avoid a second provider call.
 * Not a copied credential, provider receipt, project ID or usage metadata.
 */
export function acSyntheticPhotosynthesisEnvelope(): unknown {
  return {
    candidates: [{
      content: { role: "model", parts: [{
        text: "1. **Capture:** The plant traps sunlight using green leaves. " +
          "2. **Mix:** It combines the sunlight with water from the soil and " +
          "carbon dioxide from the air. " +
          "3. **Make:** It turns these ingredients into sugar for food and " +
          "releases fresh oxygen for us to breathe.",
      }] },
      finishReason: "STOP",
    }],
  };
}
