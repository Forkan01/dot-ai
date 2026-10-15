import {
  reduceInfographicGuidePlayback,
  validateInfographicGuidePlaybackState,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";
import {
  sampleInfographicGuidedStep,
  type InfographicGuideV1,
  type InfographicGuideFrame,
} from "@/lib/infographicGuidedExplanation";
import {
  sampleInfographicGuideChoreography,
  type InfographicGuideChoreographyFrame,
} from "@/lib/infographicGuideChoreography";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T24-R3-B2-B — pure independent DOT and teaching clock coordination.
 * No browser APIs, scene mutation, storage or network calls.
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
  if (!dot || typeof dot !== "object" || Array.isArray(dot) ||
      typeof dot.playing !== "boolean" ||
      typeof dot.timeMs !== "number" || !Number.isFinite(dot.timeMs) ||
      typeof dotDurationMs !== "number" ||
      !Number.isFinite(dotDurationMs) || dotDurationMs <= 0 ||
      dot.timeMs < 0 || dot.timeMs > dotDurationMs ||
      typeof deltaMs !== "number" || !Number.isFinite(deltaMs)) {
    throw new RangeError("Invalid DOT/guide playback clocks or delta");
  }
  if (guided !== null &&
      (!guided || typeof guided !== "object" || Array.isArray(guided))) {
    throw new RangeError("Invalid guided playback session");
  }

  const validatedGuide = guided === null ? null
    : validateInfographicGuidePlaybackState(guided.guide, guided.state);

  const nextDotTime = dot.playing
    ? Math.min(dotDurationMs, dot.timeMs + Math.max(0, deltaMs))
    : dot.timeMs;
  const nextDot: InfographicDotPlaybackClock = {
    timeMs: nextDotTime,
    playing: dot.playing && nextDotTime < dotDurationMs,
  };

  const nextGuide = validatedGuide === null ? null
    : reduceInfographicGuidePlayback(
        guided!.guide, validatedGuide,
        { type: "tick", deltaMs }
      );
  return { dot: nextDot, guide: nextGuide };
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
  if (typeof reducedMotion !== "boolean") {
    throw new RangeError("Reduced motion must be a boolean");
  }
  const current = validateInfographicGuidePlaybackState(guide, playback);
  if (current.mode === "manual") {
    return {
      guidedFrame: sampleInfographicGuidedStep(
        guide, layer, scene, width, height, current.stepIndex
      ),
      choreography: null,
    };
  }

  const choreography = sampleInfographicGuideChoreography(
    guide, layer, scene, width, height, current.timeMs, reducedMotion
  );
  return { guidedFrame: choreography.guideFrame, choreography };
}
