import { describe, expect, it } from "vitest";
import {
  applyDotTextCommands,
  parseDotCommandScript,
  type DotTextCommand,
} from "@/lib/textCommands";
import {
  createEditableSceneFromPreview,
  createEmptyEditableScene,
} from "@/lib/sceneEditor";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";

const W = 800;
const H = 600;

function run(script: string) {
  return applyDotTextCommands(
    createEmptyEditableScene(), parseDotCommandScript(script), W, H
  );
}

describe("T19 RED — deterministic Text-to-DOT parser", () => {
  it("accepts an empty script, whitespace and full-line comments", () => {
    expect(parseDotCommandScript(" \n # demo\n\t\n# end")).toEqual([]);
  });

  it("parses all five supported visual primitive types", () => {
    const shapes = ["dot", "circle", "square", "line", "triangle"];
    for (const shape of shapes) {
      expect(parseDotCommandScript("add " + shape + " at 0.25 0.75"))
        .toEqual([{ type: "add", shape, position: { x: 0.25, y: 0.75 } }]);
    }
  });

  it("parses explicit scale and degree rotation for new shapes", () => {
    expect(parseDotCommandScript(
      "add circle at .2 0.8 scale 0.4 rotate -90"
    )).toEqual([{
      type: "add", shape: "circle",
      position: { x: 0.2, y: 0.8 },
      scale: 0.4, rotationDegrees: -90,
    }]);
  });

  it("parses move, scale, rotate and delete while preserving object ID spelling", () => {
    expect(parseDotCommandScript(
      "move Dot-1 to 0.1 0.9\nscale Dot-1 to 1.5\n" +
      "rotate Dot-1 to 180\ndelete Dot-1"
    )).toEqual([
      { type: "move", objectId: "Dot-1", position: { x: 0.1, y: 0.9 } },
      { type: "scale", objectId: "Dot-1", scale: 1.5 },
      { type: "rotate", objectId: "Dot-1", rotationDegrees: 180 },
      { type: "delete", objectId: "Dot-1" },
    ]);
  });

  it("supports whitespace, case-insensitive keywords, and newlines", () => {
    expect(parseDotCommandScript(
      "  ADD\tDOT at 0.5 0.5 \n  MoVe dot-1 TO 0.6 0.7  "
    )).toEqual([
      { type: "add", shape: "dot", position: { x: 0.5, y: 0.5 } },
      { type: "move", objectId: "dot-1", position: { x: 0.6, y: 0.7 } },
    ]);
  });

  it("rejects unknown commands, unsupported shapes and trailing tokens", () => {
    for (const script of [
      "paint circle", "add hexagon at 0.5 0.5",
      "add dot at 0.5 0.5 extra", "delete dot-1 now",
      "add dot at 0.5 0.5; delete dot-1",
      "fetch https://example.com",
    ]) {
      expect(() => parseDotCommandScript(script)).toThrow();
    }
  });

  it("rejects missing numbers, nonfinite values and invalid coordinate ranges", () => {
    for (const script of [
      "add dot at 0.5", "move sun to 1.1 0.5",
      "add dot at -0.1 0.5",
      "add dot at Infinity 0.5", "add dot at NaN 0.5",
      "move sun to 0.5 nope", "rotate sun to Infinity",
    ]) {
      expect(() => parseDotCommandScript(script)).toThrow();
    }
  });

  it("rejects nonpositive scales, malformed numeric strings and unknown syntax", () => {
    for (const script of [
      "scale sun to 0", "scale sun to -1",
      "add circle at 0.5 0.5 scale 0",
      "add square at 0.5 0.5 rotate ninety",
      "move sun 0.1 0.2",
    ]) {
      expect(() => parseDotCommandScript(script)).toThrow();
    }
  });

  it("identifies the failing line for actionable UI errors", () => {
    expect(() => parseDotCommandScript(
      "# Intro\nadd dot at 0.2 0.2\nmove sun to 2 0.5"
    )).toThrow(/line 3/i);
  });

  it("rejects oversized scripts and more than 32 executable commands", () => {
    expect(() => parseDotCommandScript("#" + "a".repeat(8192))).toThrow();
    expect(() => parseDotCommandScript(
      Array.from({ length: 33 }, () => "add dot at 0.5 0.5").join("\n")
    )).toThrow();
  });

  it("parsing produces a deterministic structured command object", () => {
    const script = "add dot at 0.2 0.4";
    const commands = parseDotCommandScript(script);
    expect(commands).toEqual([{
      type: "add", shape: "dot", position: { x: 0.2, y: 0.4 },
    }]);
    expect(script).toBe("add dot at 0.2 0.4");
  });
});

describe("T19 RED — transactional DOT scene command executor", () => {
  it("adds a single-particle Dot with a stable object ID", () => {
    const scene = run("add dot at 0.25 0.75");
    expect(scene.scene.objects).toHaveLength(1);
    expect(scene.scene.objects[0]).toMatchObject({
      id: "dot-1", shape: "dot", position: { x: 0.25, y: 0.75 },
    });
    expect(scene.groups).toHaveLength(1);
    expect(scene.groups[0].objectId).toBe("dot-1");
    expect(scene.groups[0].dots).toHaveLength(1);
  });

  it("adds two objects in script order with defaults and explicit transforms", () => {
    const scene = run(
      "add dot at 0.1 0.2\nadd circle at 0.6 0.4 scale 0.5 rotate 90"
    );
    expect(scene.scene.objects.map((object) => object.id))
      .toEqual(["dot-1", "circle-2"]);
    expect(scene.scene.objects[0].scale).toBe(0.35);
    expect(scene.scene.objects[1].scale).toBe(0.5);
    expect(scene.scene.objects[1].rotation).toBeCloseTo(Math.PI / 2);
    expect(scene.groups[1].dots).toHaveLength(48);
  });

  it("moves, scales and rotates by ID without recreating particles", () => {
    const original = createEditableSceneFromPreview(
      createSolarSystemPreview(W, H)
    );
    const originalDotIds = original.groups[0].dots.map((dot) => dot.id);
    const originalPositions = original.groups[0].dots.map(
      (dot) => ({ x: dot.x, y: dot.y })
    );
    const moved = applyDotTextCommands(original, parseDotCommandScript(
      "move sun to 0.4 0.6\nscale sun to 0.7\nrotate sun to 45"
    ), W, H);

    expect(moved.scene.objects.find((object) => object.id === "sun"))
      .toMatchObject({
        position: { x: 0.4, y: 0.6 },
        scale: 0.7,
      });
    expect(moved.scene.objects.find((object) => object.id === "sun")!.rotation)
      .toBeCloseTo(Math.PI / 4);
    expect(moved.groups[0].dots.map((dot) => dot.id)).toEqual(originalDotIds);
    expect(moved.groups[0].dots.map((dot) => ({ x: dot.x, y: dot.y })))
      .toEqual(originalPositions);
    expect(moved.groups[0].dots.some((dot, index) =>
      dot.targetX !== original.groups[0].dots[index].targetX ||
      dot.targetY !== original.groups[0].dots[index].targetY
    )).toBe(true);
  });

  it("deletes only the target object's group and never reuses object IDs", () => {
    const scene = run(
      "add dot at 0.2 0.2\nadd square at 0.5 0.5\n" +
      "delete dot-1\nadd dot at 0.9 0.9"
    );
    expect(scene.scene.objects.map((object) => object.id))
      .toEqual(["square-2", "dot-3"]);
    expect(scene.groups.map((group) => group.objectId))
      .toEqual(["square-2", "dot-3"]);
  });

  it("fails on unknown objects and leaves the entire input editor untouched", () => {
    const original = createEditableSceneFromPreview(
      createSolarSystemPreview(W, H)
    );
    const before = JSON.stringify(original);
    const commands = parseDotCommandScript(
      "move sun to 0.1 0.3\nmove missing to 0.5 0.5"
    );
    expect(() => applyDotTextCommands(original, commands, W, H))
      .toThrow();
    expect(JSON.stringify(original)).toBe(before);
  });

  it("does not leak valid earlier additions when a later command fails", () => {
    const original = createEmptyEditableScene();
    const before = JSON.stringify(original);
    const commands = parseDotCommandScript(
      "add circle at 0.5 0.5\ndelete nonexistent"
    );
    expect(() => applyDotTextCommands(original, commands, W, H))
      .toThrow();
    expect(JSON.stringify(original)).toBe(before);
  });

  it("rejects invalid viewport dimensions without mutating the editor", () => {
    const original = createEmptyEditableScene();
    const before = JSON.stringify(original);
    expect(() => applyDotTextCommands(original, parseDotCommandScript(
      "add dot at 0.5 0.5"
    ), 0, H)).toThrow();
    expect(JSON.stringify(original)).toBe(before);
  });

  it("does not accept unsupported runtime command objects", () => {
    const invalid = [
      { type: "eval", script: "alert(1)" },
    ] as unknown as DotTextCommand[];
    expect(() => applyDotTextCommands(
      createEmptyEditableScene(), invalid, W, H
    )).toThrow();
  });

  it("treats a parsed empty script as a no-op", () => {
    const original = createEmptyEditableScene();
    const result = applyDotTextCommands(
      original, parseDotCommandScript(" # nothing "), W, H
    );
    expect(result).toEqual(original);
  });

  it("preserves the caller's scene and particles after successful edits", () => {
    const original = createEditableSceneFromPreview(
      createSolarSystemPreview(W, H)
    );
    const before = JSON.stringify(original);
    const changed = applyDotTextCommands(original, parseDotCommandScript(
      "move sun to 0.2 0.3\nadd dot at 0.5 0.5"
    ), W, H);
    expect(JSON.stringify(original)).toBe(before);
    expect(changed.groups[0]).not.toBe(original.groups[0]);
    expect(changed.groups[0].dots[0]).not.toBe(original.groups[0].dots[0]);
    expect(changed.scene.objects).toHaveLength(3);
  });

  it("rejects malformed direct structured commands before changing anything", () => {
    const original = createEmptyEditableScene();
    const before = JSON.stringify(original);
    const invalid = [
      { type: "add", shape: "dot", position: { x: NaN, y: 0.5 } },
      { type: "move", objectId: "dot-1", position: { x: 2, y: 0.5 } },
      { type: "scale", objectId: "dot-1", scale: 0 },
      { type: "rotate", objectId: "dot-1", rotationDegrees: Infinity },
      { type: "delete", objectId: "dot-1", extra: "not allowed" },
    ] as unknown as DotTextCommand[];
    for (const command of invalid) {
      expect(() => applyDotTextCommands(
        original, [command], W, H
      )).toThrow();
    }
    expect(JSON.stringify(original)).toBe(before);
  });

  it("rejects unbounded runtime command arrays", () => {
    const commands = Array.from({ length: 33 }, () => ({
      type: "add" as const, shape: "dot" as const,
      position: { x: 0.5, y: 0.5 },
    }));
    expect(() => applyDotTextCommands(
      createEmptyEditableScene(), commands, W, H
    )).toThrow(/32/);
  });

});
