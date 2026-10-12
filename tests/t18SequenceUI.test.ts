import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import SceneSequencePanel, {
  type SceneSequencePanelProps,
} from "@/components/SceneSequencePanel";
import { createSceneSequence, type SceneSequence } from "@/lib/sceneSequence";
import { createSceneTimeline, type SceneTimeline } from "@/lib/sceneTimeline";
import type { VisualObject } from "@/lib/visualObjects";

const objects: readonly VisualObject[] = [
  { id: "sun", label: "Sun", shape: "circle",
    position: { x: 0.28, y: 0.47 }, scale: 0.55, rotation: 0 },
  { id: "earth", label: "Earth", shape: "circle",
    position: { x: 0.72, y: 0.53 }, scale: 0.3, rotation: 0 },
  { id: "dot-1", label: "Dot 1", shape: "dot",
    position: { x: 0.5, y: 0.5 }, scale: 0.35, rotation: 0 },
];

function track(objectId: string): SceneTimeline["tracks"][number] {
  return { objectId, keyframes: [
    { timeMs: 0, position: { x: 0.3, y: 0.4 },
      scale: 0.55, rotation: 0, easing: "linear" },
    { timeMs: 2000, position: { x: 0.7, y: 0.5 },
      scale: 0.55, rotation: 0, easing: "linear" },
  ] };
}
function timelineFixture(): SceneTimeline {
  return { durationMs: 4000, tracks: [track("sun"), track("earth")] };
}
function sequenceFixture(): SceneSequence {
  return {
    durationMs: 4000, clips: [
      { id: "sun-intro", label: "Introduce Sun", startMs: 0,
        durationMs: 1000, sourceStartMs: 0, sourceDurationMs: 1000,
        objectIds: ["sun"] },
      { id: "earth-intro", label: "Move Earth", startMs: 0,
        durationMs: 1000, sourceStartMs: 0, sourceDurationMs: 1000,
        objectIds: ["earth"] },
      { id: "sun-outro", label: "Sun Again", startMs: 1500,
        durationMs: 500, sourceStartMs: 1000, sourceDurationMs: 1000,
        objectIds: ["sun"] },
    ],
  };
}

function renderSequence(overrides: Partial<SceneSequencePanelProps> = {}): string {
  const props: SceneSequencePanelProps = {
    sequence: createSceneSequence(4000),
    timeline: timelineFixture(), objects, selectedObjectId: "sun",
    selectedClipId: null, timeMs: 0, playing: false, status: null,
    onAdd: vi.fn(), onUpdate: vi.fn(), onDelete: vi.fn(),
    onSelectClip: vi.fn(), onSeek: vi.fn(), onPlay: vi.fn(),
    onPause: vi.fn(), onReset: vi.fn(), ...overrides,
  };
  return renderToStaticMarkup(createElement(SceneSequencePanel, props));
}
function tagFor(html: string, label: string): string {
  const tag = (html.match(/<(?:button|input|select)[^>]*>/g) ?? [])
    .find((element) => element.includes('aria-label="' + label + '"'));
  expect(tag, "Expected accessible control: " + label).toBeDefined();
  return tag!;
}
function isDisabled(tag: string): boolean {
  return /\sdisabled(?:\s|>|=)/.test(tag);
}

describe("T18 accessible sequence editor controls", () => {
  it("provides a separate labeled sequence editor landmark", () => {
    expect(renderSequence()).toContain('aria-label="Scene sequence editor"');
  });

  it("shows a useful empty-clips state", () => {
    expect(renderSequence()).toContain("No sequence clips yet");
  });

  it("renders a seek slider with absolute millisecond duration and position", () => {
    const tag = tagFor(renderSequence({ timeMs: 1750 }), "Sequence playhead");
    expect(tag).toContain('type="range"');
    expect(tag).toContain('min="0"');
    expect(tag).toContain('max="4000"');
    expect(tag).toContain('value="1750"');
  });

  it("shows current and total seconds", () => {
    const html = renderSequence({ timeMs: 1500 });
    expect(html).toContain("1.50s");
    expect(html).toContain("4.00s");
  });

  it("provides Play and Reset controls for nonempty sequences", () => {
    const html = renderSequence({ sequence: sequenceFixture() });
    expect(tagFor(html, "Play sequence")).toContain('type="button"');
    expect(tagFor(html, "Reset sequence")).toContain('type="button"');
  });

  it("replaces Play with Pause during active sequence playback", () => {
    const html = renderSequence({ sequence: sequenceFixture(), playing: true });
    expect(tagFor(html, "Pause sequence")).toContain('type="button"');
    expect(html).not.toContain('aria-label="Play sequence"');
  });

  it("disables Play until sequence contains a clip, but Reset stays enabled", () => {
    expect(isDisabled(tagFor(renderSequence(), "Play sequence"))).toBe(true);
    expect(isDisabled(tagFor(renderSequence(), "Reset sequence"))).toBe(false);
    expect(isDisabled(tagFor(
      renderSequence({ sequence: sequenceFixture() }), "Play sequence"
    ))).toBe(false);
  });

  it("requires recorded T17 keyframes before offering clip creation", () => {
    const html = renderSequence({ timeline: createSceneTimeline(4000) });
    expect(html).toContain("Record keyframes");
    expect(isDisabled(tagFor(html, "Add sequence clip"))).toBe(true);
  });

  it("enables adding a clip only if an animated object is selected", () => {
    expect(isDisabled(tagFor(renderSequence(), "Add sequence clip"))).toBe(false);
    expect(isDisabled(tagFor(
      renderSequence({ selectedObjectId: null }), "Add sequence clip"
    ))).toBe(true);
  });

  it("only offers checkboxes for objects with T17 animation tracks", () => {
    const html = renderSequence();
    expect(tagFor(html, "Animate Sun")).toContain('type="checkbox"');
    expect(tagFor(html, "Animate Earth")).toContain('type="checkbox"');
    expect(html).not.toContain('aria-label="Animate Dot 1"');
  });

  it("initially checks the selected animated object", () => {
    const html = renderSequence();
    expect(tagFor(html, "Animate Sun")).toContain('checked=""');
    expect(tagFor(html, "Animate Earth")).not.toContain('checked=""');
  });

  it("provides draft name and four numerical clip timing fields", () => {
    const html = renderSequence();
    expect(tagFor(html, "Sequence clip label")).toContain('type="text"');
    for (const label of [
      "Clip start (ms)", "Clip duration (ms)",
      "Source start (ms)", "Source duration (ms)",
    ]) {
      expect(tagFor(html, label)).toContain('type="number"');
    }
  });

  it("renders clip labels in stable chronological order", () => {
    const html = renderSequence({ sequence: sequenceFixture() });
    expect(html.indexOf("Introduce Sun")).toBeGreaterThan(-1);
    expect(html.indexOf("Introduce Sun")).toBeLessThan(html.indexOf("Move Earth"));
    expect(html.indexOf("Move Earth")).toBeLessThan(html.indexOf("Sun Again"));
  });

  it("makes simultaneous clips independently selectable", () => {
    const html = renderSequence({ sequence: sequenceFixture() });
    for (const id of ["sun-intro", "earth-intro", "sun-outro"]) {
      expect(tagFor(html, "Select clip " + id)).toContain('type="button"');
    }
  });

  it("marks only the currently selected clip", () => {
    const html = renderSequence({
      sequence: sequenceFixture(), selectedClipId: "earth-intro",
    });
    expect(tagFor(html, "Select clip earth-intro")).toContain('aria-pressed="true"');
    expect(tagFor(html, "Select clip sun-intro")).toContain('aria-pressed="false"');
  });

  it("disables clip updates and deletion until a clip is selected", () => {
    const html = renderSequence({ sequence: sequenceFixture() });
    expect(isDisabled(tagFor(html, "Update selected clip"))).toBe(true);
    expect(isDisabled(tagFor(html, "Delete selected clip"))).toBe(true);
  });

  it("enables editing and removal for a selected clip", () => {
    const html = renderSequence({
      sequence: sequenceFixture(), selectedClipId: "sun-outro",
    });
    expect(isDisabled(tagFor(html, "Update selected clip"))).toBe(false);
    expect(isDisabled(tagFor(html, "Delete selected clip"))).toBe(false);
    expect(html).toContain("Sun Again");
    expect(html).toContain("1500");
  });

  it("shows timeline ownership and clip duration without inventing names", () => {
    const html = renderSequence({ sequence: sequenceFixture() });
    expect(html).toContain("sun");
    expect(html).toContain("earth");
    expect(html).toContain("1000ms");
  });

  it("reports sequence command status accessibly", () => {
    const html = renderSequence({ status: "Clip added to sequence" });
    expect(html).toContain('role="status"');
    expect(html).toContain("Clip added to sequence");
  });

  it("does not mutate source sequence, timeline, or objects on render", () => {
    const sequence = sequenceFixture();
    const timeline = timelineFixture();
    const old = [JSON.stringify(sequence), JSON.stringify(timeline), JSON.stringify(objects)];
    renderSequence({ sequence, timeline, objects });
    expect([JSON.stringify(sequence), JSON.stringify(timeline), JSON.stringify(objects)])
      .toEqual(old);
  });

  it("preserves the legacy Shape Morph workspace as the initial screen", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).not.toContain('aria-label="Scene sequence editor"');
  });
});
