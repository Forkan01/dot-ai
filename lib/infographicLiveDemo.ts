import {
  buildInfographicPresentation,
  type InfographicPresentation,
} from "@/lib/infographicPresentation";
import { validateDotInfographicLayerV1, type DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { SceneDotGroup, MultiObjectScene } from "@/lib/multiObjectScenes";
import { updateMultiObjectSceneObject } from "@/lib/multiObjectScenes";
import { createEditableSceneFromPreview, type EditableScene } from "@/lib/sceneEditor";
import {
  createSceneTimeline,
  seekSceneTimeline,
  setSceneKeyframe,
  type SceneTimeline,
} from "@/lib/sceneTimeline";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

/**
 * T24-D — a reproducible, offline demonstration of one common scene driving
 * both the original DOT particles and infographic semantics. This is NOT an
 * astronomical simulation: the motion follows an explicitly authored T17
 * keyframe path.
 */
export const DOT_INFOGRAPHIC_DEMO_DURATION_MS = 4000;

export interface InfographicLiveFrame {
  readonly timeMs: number;
  readonly scene: MultiObjectScene;
  readonly groups: readonly SceneDotGroup[];
  readonly presentation: InfographicPresentation;
}

/** A static teaching layer; the visual-object references follow live T17 poses. */
const INFOGRAPHIC_LAYER: DotInfographicLayerV1 = {
  nodes: [
    {
      id: "lesson-heading",
      kind: "text",
      role: "heading",
      text: "How DOT animates an explanation",
      box: { x: 0.07, y: 0.16, width: 0.55, height: 0.12 },
    },
    {
      id: "lesson-panel",
      kind: "panel",
      role: "callout",
      box: { x: 0.06, y: 0.34, width: 0.45, height: 0.27 },
    },
    {
      id: "motion-note",
      kind: "text",
      role: "body",
      text: "A T17 keyframe changes Earth's position. The explanatory connector follows the same sampled scene.",
      box: { x: 0.08, y: 0.37, width: 0.41, height: 0.21 },
    },
    {
      id: "earth-ref",
      kind: "primitive-ref",
      role: "illustration",
      objectId: "earth",
    },
    {
      id: "scope-note",
      kind: "text",
      role: "caption",
      text: "Motion demonstration — not an orbital physics simulation.",
      box: { x: 0.06, y: 0.66, width: 0.53, height: 0.09 },
    },
  ],
  links: [
    {
      id: "motion-explanation",
      from: "motion-note",
      to: "earth-ref",
      relation: "explains",
    },
  ],
};

/**
 * T24-F: supply a strict deep-detached copy of the existing demonstration
 * lesson as an editable seed. Keep one authoritative source of lesson data;
 * never expose its mutable object identities to the authoring interface.
 */
export function createInfographicDemoLayer(): DotInfographicLayerV1 {
  return validateDotInfographicLayerV1(
    INFOGRAPHIC_LAYER, new Set(["sun", "earth"])
  );
}

/**
 * The canonical T17 teaching project: one complete source for live sampling
 * and portable T24-G export. No saved file is ever generated from a scrubbed
 * pose, so the original 100 particles and three Earth keyframes survive.
 */
export function createInfographicDemoProject(
  width: number,
  height: number
): { readonly editor: EditableScene; readonly timeline: SceneTimeline } {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic viewport must be finite and positive");
  }

  const source = createEditableSceneFromPreview(
    createSolarSystemPreview(width, height)
  );
  const moved = {
    ...source,
    scene: updateMultiObjectSceneObject(
      source.scene, "earth", { position: { x: 0.56, y: 0.3 } }
    ),
  };

  let timeline = createSceneTimeline(DOT_INFOGRAPHIC_DEMO_DURATION_MS);
  timeline = setSceneKeyframe(timeline, source, "earth", 0);
  timeline = setSceneKeyframe(timeline, moved, "earth", 2000);
  timeline = setSceneKeyframe(
    timeline, source, "earth", DOT_INFOGRAPHIC_DEMO_DURATION_MS
  );

  return { editor: source, timeline };
}

/**
 * Sample a complete fresh DOT scene at one playhead position. T17 seeking
 * preserves Sun dots and stable group IDs, while the Earth particle geometry
 * and infographic primitive-reference anchor use the same sampled pose.
 *
 * A fresh scene per call prevents hidden mutation of prior frame snapshots.
 * No network access, browser globals or model calls are involved.
 */
export function createInfographicLiveFrame(
  timeMs: number,
  width: number,
  height: number
): InfographicLiveFrame {
  if (!Number.isFinite(timeMs) ||
      timeMs < 0 || timeMs > DOT_INFOGRAPHIC_DEMO_DURATION_MS) {
    throw new RangeError("Infographic playhead time is out of range");
  }
  const { editor, timeline } = createInfographicDemoProject(width, height);
  const sampled = seekSceneTimeline(editor, timeline, timeMs, width, height);
  return {
    timeMs,
    scene: sampled.scene,
    groups: sampled.groups,
    presentation: buildInfographicPresentation(
      INFOGRAPHIC_LAYER, sampled.scene, width, height
    ),
  };
}
