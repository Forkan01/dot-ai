import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";
import type { InfographicGuideV1, InfographicGuideFrame } from "@/lib/infographicGuidedExplanation";
import type { InfographicGuideChoreographyFrame } from "@/lib/infographicGuideChoreography";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T24-R3-B2-B RED contract: pure, separately clocked guide/DOT coordination.
 * Intentionally unfinished until focused RED tests are confirmed locally.
 * Does not alter the existing browser preview, R2 navigation or DOT player.
 */
export interface InfographicDotPlaybackClock {
  readonly timeMs: number;
  readonly playing: boolean;
}

export interface InfographicLivePlaybackClocks {
  readonly dot: InfographicDotPlaybackClock;
  readonly guide: InfographicGuidePlaybackState | null;
}

export interface InfographicGuideProjection {
  readonly guidedFrame: InfographicGuideFrame;
  readonly choreography: InfographicGuideChoreographyFrame | null;
}

export function advanceInfographicLivePlaybackClocks(
  dot: InfographicDotPlaybackClock,
  guided: { readonly guide: InfographicGuideV1; readonly state: InfographicGuidePlaybackState } | null,
  deltaMs: number,
  dotDurationMs: number
): InfographicLivePlaybackClocks {
  void dot;
  void guided;
  void deltaMs;
  void dotDurationMs;
  throw new Error("T24-R3-B2-B RED: dual clock coordination not implemented");
}

export function projectInfographicLiveGuide(
  guide: InfographicGuideV1,
  playback: InfographicGuidePlaybackState,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  reducedMotion: boolean
): InfographicGuideProjection {
  void guide;
  void playback;
  void layer;
  void scene;
  void width;
  void height;
  void reducedMotion;
  throw new Error("T24-R3-B2-B RED: live guide projection not implemented");
}
