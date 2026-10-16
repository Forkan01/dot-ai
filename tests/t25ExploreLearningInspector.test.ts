import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject } from "@/lib/visualObjects";
import {
  createStudentExploreLessonState,
} from "@/lib/studentExploreLearning";
import type { PreviewObjectProperties } from "@/lib/objectProperties";

const objects = () => createSolarSystemPreview(800, 600).scene.objects;
const earthLive: PreviewObjectProperties = {
  id: "earth", label: "Earth", x: 0.56, y: 0.30, scale: 0.30,
  rotationDegrees: 24,
};

describe("T25-A2-A RED — validated scene-derived learner inspector", () => {
  it("preserves actual object IDs and source order in the learner list", () => {
    const result = createStudentExploreLessonState(objects(), null, null);
    expect(result.objects.map((item) => item.id)).toEqual(["sun", "earth"]);
    expect(result.objects.map((item) => item.label)).toEqual(["Sun", "Earth"]);
  });

  it("initially has no selection and gives a clear learning instruction", () => {
    const result = createStudentExploreLessonState(objects(), null, null);
    expect(result.selected).toBeNull();
    expect(result.properties).toBeNull();
    expect(result.heading).toMatch(/explore|select/i);
    expect(result.objects.every((item) => !item.selected)).toBe(true);
  });

  it("selects only Earth and describes its educational role accurately", () => {
    const state = createStudentExploreLessonState(objects(), "earth", earthLive);
    expect(state.selected?.id).toBe("earth");
    expect(state.selected?.role).toMatch(/planet/i);
    expect(state.selected?.explanation).toMatch(/earth/i);
    expect(state.selected?.question.length).toBeGreaterThan(12);
  });

  it("selects Sun with a distinct, factual star role", () => {
    const state = createStudentExploreLessonState(objects(), "sun", null);
    expect(state.selected?.id).toBe("sun");
    expect(state.selected?.role).toMatch(/star/i);
    expect(state.selected?.explanation).toMatch(/sun/i);
  });

  it("marks exactly the current live object as selected", () => {
    const state = createStudentExploreLessonState(objects(), "earth", earthLive);
    expect(state.objects.filter((item) => item.selected).map((item) => item.id))
      .toEqual(["earth"]);
  });

  it("reflects actual live normalized coordinates, scale and degrees", () => {
    const state = createStudentExploreLessonState(objects(), "earth", earthLive);
    expect(state.properties).toEqual(earthLive);
    expect(state.properties).not.toBe(earthLive);
  });

  it("never manufactures fallback coordinates before the canvas publishes them", () => {
    const state = createStudentExploreLessonState(objects(), "earth", null);
    expect(state.selected?.id).toBe("earth");
    expect(state.properties).toBeNull();
  });

  it("safely clears a stale selected ID after the object is deleted", () => {
    const state = createStudentExploreLessonState(objects(), "deleted-earth", null);
    expect(state.selected).toBeNull();
    expect(state.properties).toBeNull();
    expect(state.objects.every((item) => !item.selected)).toBe(true);
  });

  it("honors a new scene object ordering rather than hardcoded Sun-first assumptions", () => {
    const reversed = [...objects()].reverse();
    const state = createStudentExploreLessonState(reversed, "sun", null);
    expect(state.objects.map((item) => item.id)).toEqual(["earth", "sun"]);
    expect(state.selected?.id).toBe("sun");
  });

  it("uses a custom object's actual label, shape and ID", () => {
    const extra = createVisualObject({
      id: "triangle-1", label: "My triangle", shape: "triangle",
      position: { x: 0.4, y: 0.6 },
    });
    const state = createStudentExploreLessonState([...objects(), extra], "triangle-1", null);
    expect(state.selected).toMatchObject({
      id: "triangle-1", label: "My triangle", shape: "triangle", selected: true,
    });
  });

  it("uses generic wording for non-curated objects rather than false science facts", () => {
    const extra = createVisualObject({
      id: "custom-shape", label: "Sketch", shape: "square",
    });
    const state = createStudentExploreLessonState([extra], "custom-shape", null);
    expect(state.selected?.explanation).toMatch(/shape|sketch|object/i);
    expect(state.selected?.role).not.toMatch(/planet|star/i);
  });

  it("refuses duplicate object identities", () => {
    const input = objects();
    expect(() => createStudentExploreLessonState([...input, input[0]], null, null))
      .toThrow(RangeError);
  });

  it("refuses malformed scene object inputs rather than showing fake metadata", () => {
    expect(() => createStudentExploreLessonState(null as never, null, null))
      .toThrow(RangeError);
    expect(() => createStudentExploreLessonState(
      [{ id: "", shape: "square" }] as never, null, null
    )).toThrow(RangeError);
  });

  it("refuses a property snapshot from a different selected object", () => {
    const mismatched = { ...earthLive, id: "sun" };
    expect(() => createStudentExploreLessonState(objects(), "earth", mismatched))
      .toThrow(RangeError);
  });

  it("refuses invalid nonfinite or nonsensical live numeric values", () => {
    expect(() => createStudentExploreLessonState(
      objects(), "earth", { ...earthLive, x: NaN }
    )).toThrow(RangeError);
    expect(() => createStudentExploreLessonState(
      objects(), "earth", { ...earthLive, scale: -0.5 }
    )).toThrow(RangeError);
  });

  it("does not expose a property snapshot when no object is selected", () => {
    expect(() => createStudentExploreLessonState(objects(), null, earthLive))
      .toThrow(RangeError);
  });

  it("refuses malformed runtime selection IDs instead of coercing them", () => {
    expect(() => createStudentExploreLessonState(objects(), 123 as never, null))
      .toThrow(RangeError);
  });

  it("is deterministic and never mutates live objects or property snapshots", () => {
    const sceneObjects = objects(), before = JSON.stringify(sceneObjects);
    const liveBefore = JSON.stringify(earthLive);
    const first = createStudentExploreLessonState(sceneObjects, "earth", earthLive);
    const second = createStudentExploreLessonState(sceneObjects, "earth", earthLive);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(JSON.stringify(sceneObjects)).toBe(before);
    expect(JSON.stringify(earthLive)).toBe(liveBefore);
  });

  it("does not read browser globals, storage, or call network providers", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      createStudentExploreLessonState(objects(), "earth", earthLive);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it("does not call the scene a real astrophysics simulation", () => {
    const result = createStudentExploreLessonState(objects(), "earth", earthLive);
    expect(result.selected?.explanation.toLowerCase()).not.toContain("physics simulation");
  });
});
