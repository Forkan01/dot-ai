import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import {
  requestLocalInfographicAiPlan,
  type LocalInfographicAiClientOptions,
} from "@/lib/infographicAiClient";

/**
 * T24-M UI RED — a stale-response guard independent of React and providers.
 * A completed request is delivered ONLY if it is the latest request,
 * its source revision still matches, and the session is not disposed.
 *
 * Invalidation/abort must NEVER alter the editor history or trigger approval.
 */
export interface InfographicAiGenerationSession {
  readonly generate: (
    prompt: string, scene: MultiObjectScene, layer: DotInfographicLayerV1
  ) => Promise<void>;
  readonly cancel: () => void;
  readonly dispose: () => void;
}

export interface InfographicAiGenerationOptions {
  readonly request?: (
    prompt: string,
    scene: MultiObjectScene,
    layer: DotInfographicLayerV1,
    options: LocalInfographicAiClientOptions
  ) => Promise<string>;
  readonly currentRevision: () => string;
  readonly onProposal: (json: string) => void;
  readonly onStatus: (status: "generating" | "ready" | "canceled" | "error") => void;
}

export function createInfographicAiGenerationSession(
  _options: InfographicAiGenerationOptions
): InfographicAiGenerationSession {
  void requestLocalInfographicAiPlan;
  throw new Error("T24-M UI RED: create guarded infographic generation session");
}
