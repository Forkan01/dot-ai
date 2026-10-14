import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

/**
 * T24-M client RED — browser-only transport to the existing localhost API.
 * No provider URL, credentials, system instructions or particle buffers.
 * Returns a *validated plan JSON string*, not a committed scene edit.
 */
export interface LocalInfographicAiClientOptions {
  readonly fetchImpl?: typeof fetch;
  readonly signal?: AbortSignal;
}

export async function requestLocalInfographicAiPlan(
  _prompt: string,
  _scene: MultiObjectScene,
  _layer: DotInfographicLayerV1,
  _options: LocalInfographicAiClientOptions = {}
): Promise<string> {
  throw new Error("T24-M UI RED: request local infographic AI plan");
}
