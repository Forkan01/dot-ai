import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/** T21 browser-only transport contract; never contains provider credentials. */
export interface LocalAiClientOptions {
  readonly fetchImpl?: typeof fetch;
  readonly signal?: AbortSignal;
}

/**
 * Send just the user's prompt and allowlisted semantic scene data to the
 * same-origin /api/ai/plan endpoint. Return the strict T20 proposal envelope
 * as JSON text, which must still be reviewed and explicitly approved.
 *
 * RED placeholder until the isolated fetch tests turn GREEN.
 */
export async function requestLocalDotAiPlan(
  _prompt: string,
  _scene: MultiObjectScene,
  _options: LocalAiClientOptions = {}
): Promise<string> {
  throw new Error("T21 UI RED: implement semantic-only local plan request");
}
