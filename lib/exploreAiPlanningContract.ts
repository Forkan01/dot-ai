import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";

/** E4-A offline-only RED contract. No provider, UI or canvas integration. */
export type ExploreAiPlanningModeV1 = "explain-object" | "propose-lesson";

export interface ExploreAiPlanningRequestV1 {
  readonly mode: ExploreAiPlanningModeV1;
  readonly lessonId: string | null;
  readonly objectId: string | null;
  readonly systemInstruction: string;
  readonly userMessage: string;
}

export interface ExploreAiExplainObjectProposalV1 {
  readonly format: "dot-explore-ai-proposal";
  readonly version: 1;
  readonly kind: "explain-object";
  readonly summary: string;
  readonly evidenceStatus: "unverified";
  readonly lessonId: string;
  readonly objectId: string;
  readonly explanation: string;
  readonly question: string;
}

export interface ExploreAiNewLessonProposalV1 {
  readonly format: "dot-explore-ai-proposal";
  readonly version: 1;
  readonly kind: "propose-lesson";
  readonly summary: string;
  readonly evidenceStatus: "unverified";
  readonly lesson: ExploreLessonV1;
  readonly viewpoints: ExploreViewpointSetV1;
  readonly sequence: ExploreTeachingSequenceV1;
}

export type ExploreAiPlanningProposalV1 =
  | ExploreAiExplainObjectProposalV1
  | ExploreAiNewLessonProposalV1;

export interface ExploreAiPlanningPreviewV1 {
  readonly proposal: ExploreAiPlanningProposalV1;
  readonly requiresApproval: true;
  readonly warning: string;
}

/** Intentionally throwing RED placeholder; does not contact any model. */
export function buildExploreAiPlanningRequest(
  prompt: string,
  mode: ExploreAiPlanningModeV1,
  lesson: ExploreLessonV1 | null = null,
  objectId: string | null = null
): ExploreAiPlanningRequestV1 {
  void prompt; void mode; void lesson; void objectId;
  throw new RangeError("E4-A RED placeholder: semantic Explore planning request not implemented");
}

/** Intentionally throwing RED placeholder for strict untrusted model output. */
export function parseExploreAiPlanningResponse(
  rawResponse: string,
  request: ExploreAiPlanningRequestV1
): ExploreAiPlanningProposalV1 {
  void rawResponse; void request;
  throw new RangeError("E4-A RED placeholder: validated Explore proposal parser not implemented");
}

/** Intentionally throwing RED placeholder for human-review-only previews. */
export function previewExploreAiPlanningResponse(
  rawResponse: string,
  request: ExploreAiPlanningRequestV1
): ExploreAiPlanningPreviewV1 {
  void rawResponse; void request;
  throw new RangeError("E4-A RED placeholder: non-destructive Explore proposal preview not implemented");
}
