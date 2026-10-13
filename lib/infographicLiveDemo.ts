import type { SceneDotGroup, MultiObjectScene } from "@/lib/multiObjectScenes";
import type { InfographicPresentation } from "@/lib/infographicPresentation";

/**
 * T24-D RED — reproducible integration of the original DOT particle scene,
 * T17 timeline sampling and the T24 accessible infographic presentation.
 *
 * This demonstrator is not an orbital-physics simulation or an AI request.
 */
export const DOT_INFOGRAPHIC_DEMO_DURATION_MS = 4000;

export interface InfographicLiveFrame {
  readonly timeMs: number;
  readonly scene: MultiObjectScene;
  readonly groups: readonly SceneDotGroup[];
  readonly presentation: InfographicPresentation;
}

/** RED: sample one existing DOT animation and project its semantic explanation. */
export function createInfographicLiveFrame(
  _timeMs: number,
  _width: number,
  _height: number
): InfographicLiveFrame {
  throw new Error("T24-D RED: sample live infographic scene");
}
