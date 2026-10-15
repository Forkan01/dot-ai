import type {
  InfographicGuideNavigation,
  InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";

/**
 * T24-R3-B2-A RED — deterministic independent guide-clock state contract.
 * Intentionally unimplemented until focused RED tests are observed.
 * Nothing in this module reads a browser clock or mutates T17/T18 animation.
 */
export type InfographicGuidePlaybackMode = "manual" | "animated";

export interface InfographicGuidePlaybackState {
  readonly mode: InfographicGuidePlaybackMode;
  readonly playing: boolean;
  readonly timeMs: number;
  readonly stepIndex: number;
}

export type InfographicGuidePlaybackAction =
  | { readonly type: "start" }
  | { readonly type: "tick"; readonly deltaMs: number }
  | { readonly type: "pause" }
  | { readonly type: "resume" }
  | { readonly type: "restart" }
  | { readonly type: "seek"; readonly timeMs: number }
  | { readonly type: "navigate"; readonly direction: InfographicGuideNavigation }
  | { readonly type: "exit-animation" };

export function infographicGuidePlaybackDuration(
  guide: InfographicGuideV1
): number {
  void guide;
  throw new Error("T24-R3-B2-A RED: duration not implemented");
}

export function createInfographicGuidePlayback(
  guide: InfographicGuideV1
): InfographicGuidePlaybackState {
  void guide;
  throw new Error("T24-R3-B2-A RED: state creation not implemented");
}

export function reduceInfographicGuidePlayback(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState,
  action: InfographicGuidePlaybackAction
): InfographicGuidePlaybackState {
  void guide;
  void state;
  void action;
  throw new Error("T24-R3-B2-A RED: guide reducer not implemented");
}
