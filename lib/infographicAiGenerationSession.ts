import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import {
  requestLocalInfographicAiPlan,
  type LocalInfographicAiClientOptions,
} from "@/lib/infographicAiClient";

/**
 * T24-M — browser request lifecycle, independent of React and the provider.
 * A new request supersedes the prior one; cancel/dispose invalidates callbacks
 * even for transports that ignore the AbortSignal.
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
  options: InfographicAiGenerationOptions
): InfographicAiGenerationSession {
  const transport = options.request ?? requestLocalInfographicAiPlan;
  let serial = 0;
  let controller: AbortController | null = null;
  let disposed = false;

  const cancel = () => {
    if (disposed) return;
    serial += 1;
    const active = controller;
    controller = null;
    if (active) {
      active.abort();
      options.onStatus("canceled");
    }
  };

  return {
    async generate(prompt, scene, layer) {
      if (disposed) throw new Error("Infographic AI generation session disposed");
      if (controller) controller.abort();
      const revision = options.currentRevision();
      const currentSerial = ++serial;
      const active = new AbortController();
      controller = active;
      options.onStatus("generating");

      try {
        const response = await transport(prompt, scene, layer, {
          signal: active.signal,
        });
        // Revision and request identity are checked after *every* asynchronous
        // boundary. A late or aborted result can never be shown for approval.
        if (disposed || serial !== currentSerial || active.signal.aborted) return;
        controller = null;
        if (options.currentRevision() !== revision) {
          options.onStatus("canceled");
          return;
        }
        options.onProposal(response);
        options.onStatus("ready");
      } catch {
        if (disposed || serial !== currentSerial || active.signal.aborted) return;
        controller = null;
        // Provider failures are reported by category only, never raw messages.
        options.onStatus("error");
      }
    },
    cancel,
    dispose() {
      if (disposed) return;
      disposed = true;
      serial += 1;
      controller?.abort();
      controller = null;
    },
  };
}
