import type { EditableScene } from "@/lib/sceneEditor";
import type { DotTextCommand } from "@/lib/textCommands";

/**
 * T20 — provider-independent AI-to-DOT adapter contract.
 *
 * The future server-side AI provider may propose a plan, but only the
 * deterministic T19 grammar can alter DOT scenes. No model-authored code,
 * CSS or arbitrary JSON is executed. No API key belongs in this module.
 */
export interface DotAiRequest {
  readonly systemInstruction: string;
  readonly userMessage: string;
}

/** Accepted untrusted AI output envelope, after strict validation. */
export interface DotAiPlan {
  readonly format: "dot-ai-plan";
  readonly version: 1;
  readonly summary: string;
  readonly script: string;
  readonly commands: readonly DotTextCommand[];
}

export interface DotAiPreview {
  /** Completely separate proposed editor. The input editor is unchanged. */
  readonly proposed: EditableScene;
  readonly changes: {
    readonly addedObjectIds: readonly string[];
    readonly removedObjectIds: readonly string[];
    readonly changedObjectIds: readonly string[];
  };
}

/**
 * Build an instruction/data pair for a future server-only model call.
 * Include only normalized visual object metadata, never particle arrays.
 * User-provided text is data and must never be interpolated into the
 * system instruction.
 */
export function buildDotAiRequest(
  _userPrompt: string,
  _editor: EditableScene
): DotAiRequest {
  throw new Error("T20 RED: build a bounded AI command request");
}

/**
 * Accept exactly one bounded JSON envelope:
 * {
 *   "format": "dot-ai-plan",
 *   "version": 1,
 *   "summary": "Short explanation",
 *   "script": "add circle at 0.5 0.5"
 * }
 * No Markdown fences or extra keys. Script validation delegates to T19.
 */
export function parseDotAiPlan(_response: string): DotAiPlan {
  throw new Error("T20 RED: validate model-authored DOT plans");
}

/**
 * Dry-run a validated plan transactionally against independent scene data.
 * This function must never commit a change to the caller's editor.
 * The UI will explicitly approve a proposed plan before applying it.
 */
export function previewDotAiPlan(
  _editor: EditableScene,
  _plan: DotAiPlan,
  _width: number,
  _height: number
): DotAiPreview {
  throw new Error("T20 RED: preview AI-proposed DOT edits");
}
