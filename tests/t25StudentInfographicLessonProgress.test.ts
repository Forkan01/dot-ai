import { describe, expect, it, vi } from "vitest";
import { createStudentInfographicLessonProgress } from "@/lib/studentInfographicLessonProgress";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import {
  createInfographicGuidePlayback,
  reduceInfographicGuidePlayback,
} from "@/lib/infographicGuidePlayback";
import type { InfographicGuidePlaybackState } from "@/lib/infographicGuidePlayback";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";

function guide(): InfographicGuideV1 {
  const result = createInfographicDemoGuide(
    createEditableInfographicDemoLayer(),
    createInfographicLiveFrame(0, 800, 600).scene
  );
  if (!result) throw new Error("Expected the existing authored T24 guide");
  return result;
}
const manual = (g: InfographicGuideV1) => createInfographicGuidePlayback(g);
const at = (g: InfographicGuideV1, n: number) => {
  let state = manual(g);
  for (let i = 0; i < n; i += 1) {
    state = reduceInfographicGuidePlayback(g, state, {
      type: "navigate", direction: "next",
    });
  }
  return state;
};

describe("T25-A3-B RED — truthful, validated and independent lesson progress model", () => {
  it("projects the actual authored step count, IDs, titles and source order", () => {
    const g = guide();
    const result = createStudentInfographicLessonProgress(g, manual(g));
    expect(result.totalSteps).toBe(g.steps.length);
    expect(result.steps.map((step) => step.id)).toEqual(g.steps.map((step) => step.id));
    expect(result.steps.map((step) => step.title)).toEqual(g.steps.map((step) => step.title));
  });

  it("starts at the real one-based first step", () => {
    const g = guide(), result = createStudentInfographicLessonProgress(g, manual(g));
    expect(result.currentStep).toBe(1);
    expect(result.totalSteps).toBe(3);
  });

  it("labels exactly the first step current, with the others upcoming", () => {
    const g = guide(), result = createStudentInfographicLessonProgress(g, manual(g));
    expect(result.steps.map((step) => step.position))
      .toEqual(["current", "upcoming", "upcoming"]);
  });

  it("marks only the middle step current after valid T24 Next navigation", () => {
    const g = guide(), result = createStudentInfographicLessonProgress(g, at(g, 1));
    expect(result.currentStep).toBe(2);
    expect(result.steps.map((step) => step.position))
      .toEqual(["past", "current", "upcoming"]);
  });

  it("marks the final authored recap current after navigating to the end", () => {
    const g = guide(), result = createStudentInfographicLessonProgress(g, at(g, 2));
    expect(result.currentStep).toBe(3);
    expect(result.steps.map((step) => step.position))
      .toEqual(["past", "past", "current"]);
  });

  it("copies only the current authored step title and narration", () => {
    const g = guide();
    const result = createStudentInfographicLessonProgress(g, at(g, 1));
    expect(result.currentTitle).toBe(g.steps[1].title);
    expect(result.currentNarration).toBe(g.steps[1].narration);
    expect(result.currentNarration).not.toBe(g.steps[0].narration);
  });

  it("numbers each guide step based on its actual order", () => {
    const g = guide(), result = createStudentInfographicLessonProgress(g, manual(g));
    expect(result.steps.map((step) => step.number)).toEqual([1, 2, 3]);
  });

  it("follows the existing independently animated guide seek rather than the DOT clock", () => {
    const g = guide();
    const animating = reduceInfographicGuidePlayback(g, manual(g), { type: "start" });
    const sought = reduceInfographicGuidePlayback(g, animating, { type: "seek", timeMs: 1750 });
    const result = createStudentInfographicLessonProgress(g, sought);
    expect(result.currentStep).toBe(2);
    expect(result.steps[1].position).toBe("current");
  });

  it("keeps the same step during an animated guide pause", () => {
    const g = guide();
    const active = reduceInfographicGuidePlayback(g, manual(g), { type: "start" });
    const middle = reduceInfographicGuidePlayback(g, active, { type: "seek", timeMs: 1300 });
    const stopped = reduceInfographicGuidePlayback(g, middle, { type: "pause" });
    expect(createStudentInfographicLessonProgress(g, stopped))
      .toEqual(createStudentInfographicLessonProgress(g, middle));
  });

  it("resets the outline when the existing guide reducer restarts from zero", () => {
    const g = guide();
    const active = reduceInfographicGuidePlayback(g, manual(g), { type: "start" });
    const middle = reduceInfographicGuidePlayback(g, active, { type: "seek", timeMs: 1800 });
    const restarted = reduceInfographicGuidePlayback(g, middle, { type: "restart" });
    expect(createStudentInfographicLessonProgress(g, restarted).currentStep).toBe(1);
  });

  it("supports a one-step validated guide without hardcoded three-step assumptions", () => {
    const source = guide();
    const single: InfographicGuideV1 = { ...source, steps: source.steps.slice(0, 1) };
    const result = createStudentInfographicLessonProgress(single, manual(single));
    expect(result.totalSteps).toBe(1);
    expect(result.currentStep).toBe(1);
    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].position).toBe("current");
  });

  it("handles new authored steps without manufacturing hardcoded lesson copy", () => {
    const source = guide();
    const custom: InfographicGuideV1 = {
      ...source,
      steps: [...source.steps, {
        ...source.steps[2], id: "extra-reflection",
        title: "Reflect on these DOT relationships",
        narration: "Look at the source diagram and review its motion labels.",
      }],
    };
    const result = createStudentInfographicLessonProgress(custom, at(custom, 3));
    expect(result.totalSteps).toBe(4);
    expect(result.currentTitle).toBe(custom.steps[3].title);
    expect(result.currentNarration).toBe(custom.steps[3].narration);
  });

  it("rejects malformed or missing guide inputs without returning invented progress", () => {
    expect(() => createStudentInfographicLessonProgress(null as never, manual(guide())))
      .toThrow(RangeError);
    expect(() => createStudentInfographicLessonProgress(
      { ...guide(), steps: [] }, manual(guide())
    )).toThrow(RangeError);
  });

  it("rejects invalid guide step index instead of clamping or lying", () => {
    const g = guide();
    expect(() => createStudentInfographicLessonProgress(g, {
      ...manual(g), stepIndex: 7,
    })).toThrow(RangeError);
  });

  it("rejects a manual guide state with invented timing", () => {
    const g = guide();
    expect(() => createStudentInfographicLessonProgress(g, {
      ...manual(g), timeMs: 999,
    })).toThrow(RangeError);
  });

  it("rejects an animated guide state inconsistent with its own time", () => {
    const g = guide();
    expect(() => createStudentInfographicLessonProgress(g, {
      mode: "animated", playing: true, timeMs: 1900, stepIndex: 0,
    } satisfies InfographicGuidePlaybackState)).toThrow(RangeError);
  });

  it("is deterministic and creates detached arrays without mutating guide or playback", () => {
    const g = guide(), state = at(g, 1);
    const original = JSON.stringify({ g, state });
    const first = createStudentInfographicLessonProgress(g, state);
    const second = createStudentInfographicLessonProgress(g, state);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.steps).not.toBe(second.steps);
    expect(JSON.stringify({ g, state })).toBe(original);
  });

  it("does not invoke external providers or browser APIs during calculation", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const g = guide();
      createStudentInfographicLessonProgress(g, at(g, 2));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
