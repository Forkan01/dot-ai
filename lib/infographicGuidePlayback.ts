import {
  navigateInfographicGuide,
  type InfographicGuideNavigation,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";

/**
 * T24-R3-B2-A — deterministic independent semantic teaching clock.
 * Browser time, particles, network requests and storage are deliberately
 * absent. All state/actions are checked before a new state is produced.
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

function validatedGuideDuration(guide: InfographicGuideV1): number {
  // Use R1's complete structural validation without requiring a DOT scene.
  // navigate validates IDs, durations, text, referential focus and the
  // five-minute upper bound before calculating authored step boundaries.
  navigateInfographicGuide(guide, 0, "first");
  return guide.steps.reduce((total, step) => total + step.durationMs, 0);
}

function startOfStep(guide: InfographicGuideV1, stepIndex: number): number {
  return guide.steps.slice(0, stepIndex)
    .reduce((total, step) => total + step.durationMs, 0);
}

function atTime(guide: InfographicGuideV1, timeMs: number): number {
  let elapsed = 0;
  for (let i = 0; i < guide.steps.length - 1; i += 1) {
    elapsed += guide.steps[i].durationMs;
    if (timeMs < elapsed) return i;
  }
  return guide.steps.length - 1;
}

function requireObject(value: unknown, fields: readonly string[], name: string):
  Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid infographic " + name);
  }
  const raw = value as Record<string, unknown>;
  const keys = Object.keys(raw);
  if (keys.length !== fields.length ||
      fields.some((field) => !Object.prototype.hasOwnProperty.call(raw, field))) {
    throw new RangeError("Invalid infographic " + name + " fields");
  }
  return raw;
}

function validatedState(
  guide: InfographicGuideV1,
  duration: number,
  input: InfographicGuidePlaybackState
): InfographicGuidePlaybackState {
  const value = requireObject(
    input, ["mode", "playing", "timeMs", "stepIndex"], "guide playback state"
  );
  if ((value.mode !== "manual" && value.mode !== "animated") ||
      typeof value.playing !== "boolean" ||
      !Number.isInteger(value.timeMs) ||
      (value.timeMs as number) < 0 || (value.timeMs as number) > duration ||
      !Number.isInteger(value.stepIndex) ||
      (value.stepIndex as number) < 0 ||
      (value.stepIndex as number) >= guide.steps.length) {
    throw new RangeError("Invalid infographic guide playback state");
  }
  const timeMs = value.timeMs as number;
  const stepIndex = value.stepIndex as number;
  if (value.mode === "manual") {
    if (value.playing || timeMs !== startOfStep(guide, stepIndex)) {
      throw new RangeError("Invalid manual infographic guide playback state");
    }
  } else if (stepIndex !== atTime(guide, timeMs) ||
             (timeMs === duration && value.playing)) {
    throw new RangeError("Inconsistent animated infographic guide clock");
  }
  return {
    mode: value.mode as InfographicGuidePlaybackMode,
    playing: value.playing,
    timeMs,
    stepIndex,
  };
}

/** Validate and detach a state for accessible controls or other UI. */
export function validateInfographicGuidePlaybackState(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState
): InfographicGuidePlaybackState {
  const duration = validatedGuideDuration(guide);
  return validatedState(guide, duration, state);
}

export function infographicGuidePlaybackDuration(
  guide: InfographicGuideV1
): number {
  return validatedGuideDuration(guide);
}

export function createInfographicGuidePlayback(
  guide: InfographicGuideV1
): InfographicGuidePlaybackState {
  validatedGuideDuration(guide);
  return { mode: "manual", playing: false, timeMs: 0, stepIndex: 0 };
}

export function reduceInfographicGuidePlayback(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState,
  action: InfographicGuidePlaybackAction
): InfographicGuidePlaybackState {
  const duration = validatedGuideDuration(guide);
  const prior = validatedState(guide, duration, state);
  if (!action || typeof action !== "object" || Array.isArray(action)) {
    throw new RangeError("Invalid infographic playback action");
  }

  const checkAction = (fields: readonly string[]) =>
    requireObject(action, fields, "guide playback action");
  const manualAt = (index: number): InfographicGuidePlaybackState => ({
    mode: "manual", playing: false,
    timeMs: startOfStep(guide, index), stepIndex: index,
  });
  const animatedAt = (timeMs: number, playing: boolean):
    InfographicGuidePlaybackState => ({
      mode: "animated", playing,
      timeMs, stepIndex: atTime(guide, timeMs),
    });
  const unchanged = (): InfographicGuidePlaybackState => ({ ...prior });

  switch (action.type) {
    case "start":
      checkAction(["type"]);
      return animatedAt(0, true);
    case "tick": {
      checkAction(["type", "deltaMs"]);
      if (typeof action.deltaMs !== "number" ||
          !Number.isFinite(action.deltaMs)) {
        throw new RangeError("Invalid infographic playback frame delta");
      }
      if (prior.mode !== "animated" || !prior.playing) return unchanged();
      const delta = Math.round(Math.max(0, action.deltaMs));
      const next = Math.min(duration, prior.timeMs + delta);
      return animatedAt(next, next < duration);
    }
    case "pause":
      checkAction(["type"]);
      return prior.mode === "animated"
        ? animatedAt(prior.timeMs, false) : unchanged();
    case "resume":
      checkAction(["type"]);
      if (prior.mode === "manual") return unchanged();
      return animatedAt(
        prior.timeMs === duration ? 0 : prior.timeMs, true
      );
    case "restart":
      checkAction(["type"]);
      return prior.mode === "animated" ? animatedAt(0, false) : unchanged();
    case "seek": {
      checkAction(["type", "timeMs"]);
      if (typeof action.timeMs !== "number" ||
          !Number.isFinite(action.timeMs)) {
        throw new RangeError("Invalid infographic guide seek time");
      }
      if (prior.mode === "manual") {
        throw new RangeError("Start animation before seeking");
      }
      const next = Math.round(Math.max(0, Math.min(duration, action.timeMs)));
      return animatedAt(next, false);
    }
    case "navigate": {
      checkAction(["type", "direction"]);
      const index = navigateInfographicGuide(
        guide, prior.stepIndex, action.direction
      );
      return manualAt(index);
    }
    case "exit-animation":
      checkAction(["type"]);
      return manualAt(prior.stepIndex);
    default:
      throw new RangeError("Unknown infographic guide playback action");
  }
}
