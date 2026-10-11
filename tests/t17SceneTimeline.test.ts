import { describe, expect, it } from "vitest";

import type { EasingType } from "@/lib/easing";
import { createVisualObjectTargets } from "@/lib/visualObjects";
import { setPreviewObjectProperties } from "@/lib/objectProperties";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  createEmptyEditableScene,
  type EditableScene,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import {
  createSceneTimeline,
  removeSceneKeyframe,
  sampleSceneTimeline,
  seekSceneTimeline,
  setSceneKeyframe,
  type SceneTimeline,
} from "@/lib/sceneTimeline";

const W = 800;
const H = 600;

function fixture(): EditableScene {
  let editor = createEditableSceneFromPreview(createSolarSystemPreview(W, H));
  editor = addEditableObject(editor, {
    shape: "dot", position: { x: 0.5, y: 0.5 },
  }, W, H);
  return editor;
}

function editPose(
  editor: EditableScene,
  objectId: string,
  changes: {
    x?: number;
    y?: number;
    scale?: number;
    rotationDegrees?: number;
  }
): EditableScene {
  const updated = setPreviewObjectProperties(
    editor, objectId, changes, W, H
  );
  return { ...editor, scene: updated.scene, groups: updated.groups };
}

function sunAnimation() {
  const original = fixture();
  const final = editPose(original, "sun", {
    x: 0.68, y: 0.27, scale: 0.75, rotationDegrees: 180,
  });
  let timeline = createSceneTimeline(1000);
  timeline = setSceneKeyframe(timeline, original, "sun", 0);
  timeline = setSceneKeyframe(timeline, final, "sun", 1000);
  return { original, final, timeline };
}

describe("T17 keyframe timeline creation and editing", () => {
  it("creates an empty timeline with an explicit duration in milliseconds", () => {
    expect(createSceneTimeline(5000)).toEqual({
      durationMs: 5000, tracks: [],
    });
  });

  it("rejects zero, negative, infinite, NaN, and non-numeric duration", () => {
    for (const invalid of [0, -10, Infinity, NaN, "1000"]) {
      expect(() => createSceneTimeline(invalid as number)).toThrow(RangeError);
    }
  });

  it("records a complete keyframe at time zero with linear easing by default", () => {
    const editor = fixture();
    const timeline = setSceneKeyframe(
      createSceneTimeline(2000), editor, "sun", 0
    );
    expect(timeline).toEqual({
      durationMs: 2000,
      tracks: [{
        objectId: "sun",
        keyframes: [{
          timeMs: 0,
          position: { x: 0.28, y: 0.47 },
          scale: 0.55,
          rotation: 0,
          easing: "linear",
        }],
      }],
    });
  });

  it("records normalized object positions, scale and rotation in radians", () => {
    const changed = editPose(fixture(), "sun", {
      x: 0.1, y: 0.9, scale: 1.2, rotationDegrees: 90,
    });
    const timeline = setSceneKeyframe(
      createSceneTimeline(2000), changed, "sun", 1500, "ease-in-out"
    );
    expect(timeline.tracks[0].keyframes[0]).toMatchObject({
      timeMs: 1500,
      position: { x: 0.1, y: 0.9 },
      scale: 1.2,
      easing: "ease-in-out",
    });
    expect(timeline.tracks[0].keyframes[0].rotation).toBeCloseTo(Math.PI / 2);
  });

  it("does not mutate a source scene or existing timeline when recording", () => {
    const editor = fixture();
    const baseline = createSceneTimeline(2000);
    const sceneBefore = JSON.parse(JSON.stringify(editor));
    const timelineBefore = JSON.parse(JSON.stringify(baseline));

    const updated = setSceneKeyframe(baseline, editor, "earth", 500);
    expect(editor).toEqual(sceneBefore);
    expect(baseline).toEqual(timelineBefore);
    expect(updated).not.toBe(baseline);
    expect(updated.tracks[0].keyframes[0].position)
      .not.toBe(editor.scene.objects[1].position);
  });

  it("keeps keyframes sorted regardless of recording order", () => {
    const editor = fixture();
    let timeline = createSceneTimeline(3000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 3000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 1000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 0);
    expect(timeline.tracks[0].keyframes.map(frame => frame.timeMs))
      .toEqual([0, 1000, 3000]);
  });

  it("replaces a keyframe recorded at the same time rather than duplicating it", () => {
    const initial = fixture();
    const moved = editPose(initial, "sun", { x: 0.9 });
    let timeline = setSceneKeyframe(
      createSceneTimeline(1000), initial, "sun", 500
    );
    const previous = timeline;
    timeline = setSceneKeyframe(timeline, moved, "sun", 500, "ease-out");

    expect(previous.tracks[0].keyframes[0].position.x).toBe(0.28);
    expect(timeline.tracks[0].keyframes).toHaveLength(1);
    expect(timeline.tracks[0].keyframes[0]).toMatchObject({
      position: { x: 0.9, y: 0.47 }, easing: "ease-out",
    });
  });

  it("creates independent tracks for Sun, Earth, and one-particle Dot", () => {
    const editor = fixture();
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 0);
    timeline = setSceneKeyframe(timeline, editor, "earth", 0);
    timeline = setSceneKeyframe(timeline, editor, "dot-1", 0);
    expect(timeline.tracks.map(track => track.objectId))
      .toEqual(["sun", "earth", "dot-1"]);
    expect(timeline.tracks.every(track => track.keyframes.length === 1))
      .toBe(true);
  });

  it("rejects a keyframe for a missing or empty object ID", () => {
    for (const id of ["", "unknown", "SUN"]) {
      expect(() => setSceneKeyframe(
        createSceneTimeline(1000), fixture(), id, 0
      )).toThrow(RangeError);
    }
  });

  it("rejects invalid or out-of-duration keyframe times", () => {
    const editor = fixture();
    for (const time of [-1, 1001, NaN, Infinity, -Infinity]) {
      expect(() => setSceneKeyframe(
        createSceneTimeline(1000), editor, "sun", time
      )).toThrow(RangeError);
    }
  });

  it("rejects unsupported easing names rather than silently interpreting them", () => {
    expect(() => setSceneKeyframe(
      createSceneTimeline(1000), fixture(), "sun", 0,
      "bounce" as EasingType
    )).toThrow(RangeError);
  });

  it("removes a single keyframe and leaves other keyframes untouched", () => {
    const editor = fixture();
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 0);
    timeline = setSceneKeyframe(timeline, editor, "sun", 500);
    timeline = setSceneKeyframe(timeline, editor, "sun", 1000);
    const before = timeline;
    timeline = removeSceneKeyframe(timeline, "sun", 500);
    expect(timeline.tracks[0].keyframes.map(f => f.timeMs))
      .toEqual([0, 1000]);
    expect(before.tracks[0].keyframes).toHaveLength(3);
  });

  it("removes an empty track without altering another object's keyframes", () => {
    const editor = fixture();
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, editor, "sun", 0);
    timeline = setSceneKeyframe(timeline, editor, "earth", 0);
    timeline = removeSceneKeyframe(timeline, "sun", 0);
    expect(timeline.tracks.map(track => track.objectId)).toEqual(["earth"]);
  });

  it("rejects removal of a missing track, missing time or invalid timestamp", () => {
    const editor = fixture();
    const timeline = setSceneKeyframe(
      createSceneTimeline(1000), editor, "sun", 0
    );
    for (const [objectId, time] of [
      ["earth", 0], ["sun", 1000], ["sun", -1], ["sun", NaN],
    ] as const) {
      expect(() => removeSceneKeyframe(timeline, objectId, time))
        .toThrow(RangeError);
    }
  });
});

describe("T17 deterministic timeline sampling", () => {
  it("returns the recorded poses at exact start and end keyframes", () => {
    const { original, final, timeline } = sunAnimation();
    const start = sampleSceneTimeline(timeline, original.scene, 0);
    const end = sampleSceneTimeline(timeline, original.scene, 1000);
    expect(start.objects[0]).toEqual(original.scene.objects[0]);
    expect(end.objects[0]).toEqual(final.scene.objects[0]);
  });

  it("linearly interpolates x/y position, scale and signed rotation", () => {
    const { original, timeline } = sunAnimation();
    const pose = sampleSceneTimeline(timeline, original.scene, 500).objects[0];
    expect(pose.position.x).toBeCloseTo(0.48, 12);
    expect(pose.position.y).toBeCloseTo(0.37, 12);
    expect(pose.scale).toBeCloseTo(0.65, 12);
    expect(pose.rotation).toBeCloseTo(Math.PI / 2, 12);
  });

  it("uses the outgoing keyframe's easing for each segment", () => {
    const { original } = sunAnimation();
    const final = editPose(original, "sun", { x: 0.68 });
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, original, "sun", 0, "ease-in");
    timeline = setSceneKeyframe(timeline, final, "sun", 1000);
    const atHalf = sampleSceneTimeline(timeline, original.scene, 500);
    // ease-in at 50% time is 25% of the position change.
    expect(atHalf.objects[0].position.x).toBeCloseTo(0.38, 12);
  });

  it("supports ease-out and ease-in-out without adding a new player", () => {
    const { original } = sunAnimation();
    const moved = editPose(original, "sun", { x: 0.68 });
    for (const [easing, expectedX] of [
      ["ease-out", 0.58],
      ["ease-in-out", 0.33],
    ] as const) {
      let timeline = createSceneTimeline(1000);
      timeline = setSceneKeyframe(timeline, original, "sun", 0, easing);
      timeline = setSceneKeyframe(timeline, moved, "sun", 1000);
      const timeMs = easing === "ease-in-out" ? 250 : 500;
      const pose = sampleSceneTimeline(timeline, original.scene, timeMs);
      expect(pose.objects[0].position.x).toBeCloseTo(expectedX, 12);
    }
  });

  it("holds its first pose before the first frame and last pose after the final frame", () => {
    const initial = fixture();
    const later = editPose(initial, "sun", { x: 0.8 });
    let timeline = createSceneTimeline(3000);
    timeline = setSceneKeyframe(timeline, later, "sun", 1000);
    timeline = setSceneKeyframe(timeline, initial, "sun", 2000);
    const early = sampleSceneTimeline(timeline, initial.scene, 0);
    const late = sampleSceneTimeline(timeline, initial.scene, 3000);
    expect(early.objects[0].position.x).toBe(0.8);
    expect(late.objects[0].position.x).toBe(0.28);
  });

  it("clamps finite out-of-range seek times to the timeline endpoints", () => {
    const { original, timeline } = sunAnimation();
    expect(sampleSceneTimeline(timeline, original.scene, -50).objects[0].position.x)
      .toBe(0.28);
    expect(sampleSceneTimeline(timeline, original.scene, 99999).objects[0].position.x)
      .toBe(0.68);
  });

  it("rejects NaN/Infinity sampling timestamps", () => {
    const { original, timeline } = sunAnimation();
    for (const time of [NaN, Infinity, -Infinity]) {
      expect(() => sampleSceneTimeline(timeline, original.scene, time))
        .toThrow(RangeError);
    }
  });

  it("keeps all untracked objects and their order unchanged", () => {
    const { original, timeline } = sunAnimation();
    const sampled = sampleSceneTimeline(timeline, original.scene, 500);
    expect(sampled.objects.map(object => object.id))
      .toEqual(original.scene.objects.map(object => object.id));
    expect(sampled.objects.slice(1)).toEqual(original.scene.objects.slice(1));
    expect(sampled.id).toBe(original.scene.id);
    expect(sampled.name).toBe(original.scene.name);
  });

  it("returns the unchanged scene when the timeline has no keyframes", () => {
    const original = fixture();
    const timeline = createSceneTimeline(1000);
    expect(sampleSceneTimeline(timeline, original.scene, 500))
      .toEqual(original.scene);
  });

  it("preserves signed multi-turn rotation rather than wrapping to the shortest angle", () => {
    const original = fixture();
    const spun = editPose(original, "sun", { rotationDegrees: 720 });
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, original, "sun", 0);
    timeline = setSceneKeyframe(timeline, spun, "sun", 1000);
    const pose = sampleSceneTimeline(timeline, original.scene, 250).objects[0];
    expect(pose.rotation).toBeCloseTo(Math.PI, 12);
  });

  it("samples two independent objects at the same time", () => {
    const original = fixture();
    const sunEnd = editPose(original, "sun", { x: 0.68 });
    const earthEnd = editPose(original, "earth", { y: 0.33, scale: 0.6 });
    let timeline = createSceneTimeline(1000);
    for (const objectId of ["sun", "earth"]) {
      timeline = setSceneKeyframe(timeline, original, objectId, 0);
    }
    timeline = setSceneKeyframe(timeline, sunEnd, "sun", 1000);
    timeline = setSceneKeyframe(timeline, earthEnd, "earth", 1000);
    const scene = sampleSceneTimeline(timeline, original.scene, 500);
    expect(scene.objects[0].position.x).toBeCloseTo(0.48, 12);
    expect(scene.objects[1].position.y).toBeCloseTo(0.43, 12);
    expect(scene.objects[1].scale).toBeCloseTo(0.45, 12);
    expect(scene.objects[2]).toEqual(original.scene.objects[2]);
  });

  it("does not mutate timeline or source scene while sampling", () => {
    const { original, timeline } = sunAnimation();
    const savedScene = JSON.parse(JSON.stringify(original.scene));
    const savedTimeline = JSON.parse(JSON.stringify(timeline));
    const a = sampleSceneTimeline(timeline, original.scene, 200);
    const b = sampleSceneTimeline(timeline, original.scene, 800);
    expect(a.objects[0].position.x).not.toBe(b.objects[0].position.x);
    expect(original.scene).toEqual(savedScene);
    expect(timeline).toEqual(savedTimeline);
  });

  it("rejects an unknown animation track rather than modifying scene identities", () => {
    const { original, timeline } = sunAnimation();
    const invalid: SceneTimeline = {
      ...timeline,
      tracks: [{ ...timeline.tracks[0], objectId: "missing" }],
    };
    expect(() => sampleSceneTimeline(invalid, original.scene, 500))
      .toThrow(RangeError);
  });

  it("rejects duplicated keyframe timestamps in corrupted runtime tracks", () => {
    const { original, timeline } = sunAnimation();
    const sameFrame = timeline.tracks[0].keyframes[0];
    const invalid: SceneTimeline = {
      ...timeline,
      tracks: [{ ...timeline.tracks[0],
        keyframes: [sameFrame, { ...sameFrame }],
      }],
    };
    expect(() => sampleSceneTimeline(invalid, original.scene, 500))
      .toThrow(RangeError);
  });

  it("rejects zero-scale and invalid eased keyframes before sampling", () => {
    const { original, timeline } = sunAnimation();
    for (const patch of [
      { scale: 0 },
      { easing: "unknown" as EasingType },
      { position: { x: NaN, y: 0.2 } },
    ]) {
      const keyframe = { ...timeline.tracks[0].keyframes[0], ...patch };
      const invalid: SceneTimeline = {
        ...timeline,
        tracks: [{
          objectId: "sun", keyframes: [
            keyframe, timeline.tracks[0].keyframes[1],
          ],
        }],
      };
      expect(() => sampleSceneTimeline(invalid, original.scene, 500))
        .toThrow(RangeError);
    }
  });
});

describe("T17 scene seeking and particle identity", () => {
  it("updates semantic object pose and pixel geometry at exactly half-time", () => {
    const { original, timeline } = sunAnimation();
    const seeked = seekSceneTimeline(original, timeline, 500, W, H);
    const sun = seeked.scene.objects[0];
    const group = seeked.groups.find(g => g.objectId === "sun")!;
    const points = createVisualObjectTargets(sun, group.dots.length, W, H);
    expect(sun.position.x).toBeCloseTo(0.48, 12);
    group.dots.forEach((dot, index) => {
      expect(dot.x).toBeCloseTo(points[index].x, 9);
      expect(dot.y).toBeCloseTo(points[index].y, 9);
      expect(dot.targetX).toBe(dot.x);
      expect(dot.targetY).toBe(dot.y);
    });
  });

  it("keeps every original particle ID, radius, opacity and group owner", () => {
    const { original, timeline } = sunAnimation();
    const seeked = seekSceneTimeline(original, timeline, 500, W, H);
    expect(seeked.groups.map(g => g.objectId))
      .toEqual(original.groups.map(g => g.objectId));
    expect(seeked.groups.flatMap(g => g.dots).map(d => ({
      id: d.id, radius: d.radius, opacity: d.opacity,
    }))).toEqual(original.groups.flatMap(g => g.dots).map(d => ({
      id: d.id, radius: d.radius, opacity: d.opacity,
    })));
    expect(seeked.nextDotId).toBe(original.nextDotId);
    expect(seeked.nextObjectSerial).toBe(original.nextObjectSerial);
  });

  it("preserves unanimated particle groups by reference without touching dots", () => {
    const { original, timeline } = sunAnimation();
    const seeked = seekSceneTimeline(original, timeline, 500, W, H);
    expect(seeked.groups[1]).toBe(original.groups[1]);
    expect(seeked.groups[2]).toBe(original.groups[2]);
    expect(seeked.groups[1].dots).toEqual(original.groups[1].dots);
    expect(seeked.groups[2].dots).toEqual(original.groups[2].dots);
    expect(seeked.groups[0]).not.toBe(original.groups[0]);
    expect(seeked.groups[0].dots[0]).not.toBe(original.groups[0].dots[0]);
  });

  it("animates a real Dot using its one and only original particle", () => {
    const initial = fixture();
    const changed = editPose(initial, "dot-1", {
      x: 0.8, y: 0.2, scale: 0.7,
    });
    let timeline = createSceneTimeline(1000);
    timeline = setSceneKeyframe(timeline, initial, "dot-1", 0);
    timeline = setSceneKeyframe(timeline, changed, "dot-1", 1000);
    const seeked = seekSceneTimeline(initial, timeline, 500, W, H);
    const group = seeked.groups[2];
    expect(group.dots).toHaveLength(1);
    expect(group.dots[0].id).toBe(initial.groups[2].dots[0].id);
    expect(group.dots[0].x).toBeCloseTo(0.65 * W, 9);
    expect(group.dots[0].y).toBeCloseTo(0.35 * H, 9);
  });

  it("allows deterministic reverse scrubbing without cumulative drift", () => {
    const { original, timeline } = sunAnimation();
    const at700 = seekSceneTimeline(original, timeline, 700, W, H);
    const rewound = seekSceneTimeline(at700, timeline, 0, W, H);
    const again = seekSceneTimeline(rewound, timeline, 700, W, H);
    expect(again).toEqual(at700);
    expect(rewound.scene.objects[0]).toEqual(original.scene.objects[0]);
    expect(original.scene.objects[0].position.x).toBe(0.28);
  });

  it("regenerates geometry correctly on a differently sized viewport", () => {
    const { original, timeline } = sunAnimation();
    const seeked = seekSceneTimeline(original, timeline, 500, 400, 300);
    const group = seeked.groups[0];
    const targets = createVisualObjectTargets(
      seeked.scene.objects[0], group.dots.length, 400, 300
    );
    group.dots.forEach((dot, i) => {
      expect(dot.x).toBeCloseTo(targets[i].x, 9);
      expect(dot.y).toBeCloseTo(targets[i].y, 9);
    });
  });

  it("rejects invalid viewports and leaves all live particles untouched", () => {
    const { original, timeline } = sunAnimation();
    const snapshot = JSON.parse(JSON.stringify(original));
    for (const [width, height] of [
      [0, H], [-1, H], [W, Infinity], [W, NaN],
    ]) {
      expect(() => seekSceneTimeline(original, timeline, 500, width, height))
        .toThrow(RangeError);
    }
    expect(original).toEqual(snapshot);
  });

  it("fails atomically if any later track has an invalid object", () => {
    const { original, timeline } = sunAnimation();
    const snapshot = JSON.parse(JSON.stringify(original));
    const invalid: SceneTimeline = {
      ...timeline,
      tracks: [
        ...timeline.tracks,
        { ...timeline.tracks[0], objectId: "missing" },
      ],
    };
    expect(() => seekSceneTimeline(original, invalid, 500, W, H))
      .toThrow(RangeError);
    expect(original).toEqual(snapshot);
  });

  it("supports empty editable scenes and empty timelines", () => {
    const editor = createEmptyEditableScene();
    const timeline = createSceneTimeline(2000);
    expect(seekSceneTimeline(editor, timeline, 500, W, H))
      .toEqual(editor);
  });
});
