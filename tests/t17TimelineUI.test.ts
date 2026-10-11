import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import SceneTimelinePanel from "@/components/SceneTimelinePanel";
import { createSceneTimeline, type SceneTimeline } from "@/lib/sceneTimeline";

function fixture(): SceneTimeline {
  return {
    durationMs: 2000,
    tracks: [
      {
        objectId: "sun",
        keyframes: [
          {
            timeMs: 0, position: { x: 0.28, y: 0.47 },
            scale: 0.55, rotation: 0, easing: "linear",
          },
          {
            timeMs: 1000, position: { x: 0.65, y: 0.47 },
            scale: 0.7, rotation: Math.PI, easing: "ease-in-out",
          },
        ],
      },
      {
        objectId: "earth",
        keyframes: [
          {
            timeMs: 500, position: { x: 0.72, y: 0.53 },
            scale: 0.3, rotation: 0, easing: "linear",
          },
        ],
      },
    ],
  };
}

function renderTimeline(
  timeline: SceneTimeline = fixture(),
  selectedObjectId: string | null = "sun",
  timeMs = 0,
  playing = false,
  status: string | null = null
) {
  return renderToStaticMarkup(createElement(SceneTimelinePanel, {
    timeline,
    timeMs,
    playing,
    selectedObjectId,
    status,
    onRecord: vi.fn(),
    onDelete: vi.fn(),
    onSeek: vi.fn(),
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onReset: vi.fn(),
  }));
}

function tagFor(html: string, label: string): string {
  const tag = (html.match(/<(?:button|input|select)[^>]*>/g) ?? [])
    .find((element) => element.includes('aria-label="' + label + '"'));
  expect(tag, `Expected accessible control: ${label}`).toBeDefined();
  return tag!;
}

describe("T17 accessible scene timeline controls", () => {
  it("provides the Timeline panel as a separately labeled landmark", () => {
    const html = renderTimeline();
    expect(html).toContain('aria-label="Scene timeline"');
    expect(html).toContain("Timeline");
  });

  it("displays a labeled scrubber with the correct duration and playhead", () => {
    const html = renderTimeline(fixture(), "sun", 750);
    const input = tagFor(html, "Timeline playhead");
    expect(input).toContain('type="range"');
    expect(input).toContain('min="0"');
    expect(input).toContain('max="2000"');
    expect(input).toContain('value="750"');
  });

  it("shows exact current and total seconds as human-readable labels", () => {
    const html = renderTimeline(fixture(), "sun", 1500);
    expect(html).toContain("1.50s");
    expect(html).toContain("2.00s");
  });

  it("shows a clear empty selection state instead of recording an arbitrary object", () => {
    const html = renderTimeline(fixture(), null);
    expect(html).toContain("Select an object");
    expect(tagFor(html, "Add Keyframe")).toMatch(/\sdisabled(?:\s|>|=)/);
  });

  it("enables Add Keyframe with a selected object, using a real button", () => {
    const html = renderTimeline(fixture(), "sun", 1000);
    const button = tagFor(html, "Add Keyframe");
    expect(button).toContain('type="button"');
    expect(button).not.toMatch(/\sdisabled(?:\s|>|=)/);
  });

  it("offers Delete Keyframe only when the selected object has a key at the playhead", () => {
    const existing = renderTimeline(fixture(), "sun", 1000);
    const missing = renderTimeline(fixture(), "sun", 750);
    const another = renderTimeline(fixture(), "earth", 1000);
    expect(tagFor(existing, "Delete Keyframe")).not.toMatch(/\sdisabled(?:\s|>|=)/);
    expect(tagFor(missing, "Delete Keyframe")).toMatch(/\sdisabled(?:\s|>|=)/);
    expect(tagFor(another, "Delete Keyframe")).toMatch(/\sdisabled(?:\s|>|=)/);
  });

  it("shows a selectable easing mode for outgoing keyframe segments", () => {
    const html = renderTimeline();
    expect(tagFor(html, "Keyframe easing")).toContain("<select");
    for (const easing of ["linear", "ease-in", "ease-out", "ease-in-out"]) {
      expect(html).toContain(`value="${easing}"`);
    }
  });

  it("shows selected-object keyframe markers in timestamp order", () => {
    const html = renderTimeline();
    expect(html).toContain('aria-label="Keyframe at 0ms"');
    expect(html).toContain('aria-label="Keyframe at 1000ms"');
    expect(html.indexOf('aria-label="Keyframe at 0ms"'))
      .toBeLessThan(html.indexOf('aria-label="Keyframe at 1000ms"'));
    expect(html).not.toContain('aria-label="Keyframe at 500ms"');
  });

  it("shows the selected object identity and number of recorded keys", () => {
    const html = renderTimeline(fixture(), "earth", 500);
    expect(html).toContain("earth");
    expect(html).toContain("1 keyframe");
  });

  it("provides Play and Reset actions when paused", () => {
    const html = renderTimeline();
    expect(tagFor(html, "Play timeline")).toContain('type="button"');
    expect(tagFor(html, "Reset timeline")).toContain('type="button"');
    expect(html).not.toContain('aria-label="Pause timeline"');
  });

  it("replaces Play with Pause during active animation", () => {
    const html = renderTimeline(fixture(), "sun", 500, true);
    expect(tagFor(html, "Pause timeline")).toContain('type="button"');
    expect(html).not.toContain('aria-label="Play timeline"');
  });

  it("disables Play for an empty timeline but allows a non-destructive scrub", () => {
    const html = renderTimeline(createSceneTimeline(2000), "sun", 0);
    expect(tagFor(html, "Play timeline")).toMatch(/\sdisabled(?:\s|>|=)/);
    expect(tagFor(html, "Timeline playhead")).toContain('type="range"');
  });

  it("includes accessible status messages to report commands", () => {
    const html = renderTimeline(fixture(), "sun", 0, false, "Keyframe recorded");
    expect(html).toContain('role="status"');
    expect(html).toContain("Keyframe recorded");
  });

  it("does not alter its input timeline while rendering", () => {
    const timeline = fixture();
    const before = JSON.stringify(timeline);
    renderTimeline(timeline, "sun", 500);
    expect(JSON.stringify(timeline)).toBe(before);
  });

  it("retains the legacy Shape Morph demo as the initial workspace screen", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).not.toContain('aria-label="Scene timeline"');
  });
});
