import type { ShapeType } from "@/lib/dotEngine";
import {
  addEditableObject,
  removeEditableObject,
  type EditableScene,
} from "@/lib/sceneEditor";
import { setPreviewObjectProperties } from "@/lib/objectProperties";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * T19 — Deterministic Text-to-DOT command contract.
 *
 *   add <dot|circle|square|line|triangle> at <x> <y> [scale <n>] [rotate <degrees>]
 *   move <object-id> to <x> <y>
 *   scale <object-id> to <n>
 *   rotate <object-id> to <degrees>
 *   delete <object-id>
 *
 * Coordinates use normalized canvas positions [0,1], and rotations are
 * specified in degrees. One command per line; blank lines and full-line
 * comments beginning with # are ignored. No AI, eval or network is involved.
 */
export type DotTextCommand =
  | {
      readonly type: "add";
      readonly shape: ShapeType;
      readonly position: ObjectPosition;
      readonly scale?: number;
      readonly rotationDegrees?: number;
    }
  | {
      readonly type: "move";
      readonly objectId: string;
      readonly position: ObjectPosition;
    }
  | { readonly type: "scale"; readonly objectId: string; readonly scale: number }
  | {
      readonly type: "rotate";
      readonly objectId: string;
      readonly rotationDegrees: number;
    }
  | { readonly type: "delete"; readonly objectId: string };

const MAX_SCRIPT_LENGTH = 8192;
const MAX_COMMANDS = 32;
const SHAPES: readonly ShapeType[] = [
  "dot", "circle", "square", "line", "triangle",
];
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const OBJECT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

function numberFromToken(token: string | undefined, label: string): number {
  if (!token || !NUMBER_PATTERN.test(token)) {
    throw new RangeError(label + " must be a numeric literal");
  }
  const value = Number(token);
  if (!Number.isFinite(value)) {
    throw new RangeError(label + " must be finite");
  }
  return value;
}

function positionFromValues(x: unknown, y: unknown): ObjectPosition {
  if (
    typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > 1 ||
    typeof y !== "number" || !Number.isFinite(y) || y < 0 || y > 1
  ) {
    throw new RangeError("Coordinates must be finite numbers between 0 and 1");
  }
  return { x, y };
}

function positiveScale(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError("Scale must be finite and greater than zero");
  }
  return value;
}

function validRotation(value: unknown): number {
  if (
    typeof value !== "number" || !Number.isFinite(value) ||
    !Number.isFinite(value * (Math.PI / 180))
  ) {
    throw new RangeError("Rotation must be finite in degrees and radians");
  }
  return value;
}

function objectIdFromValue(value: unknown): string {
  if (typeof value !== "string" || !OBJECT_ID_PATTERN.test(value)) {
    throw new RangeError("Object ID must be a non-empty identifier");
  }
  return value;
}

function shapeFromValue(value: unknown): ShapeType {
  if (typeof value !== "string" || !SHAPES.includes(value as ShapeType)) {
    throw new RangeError("Unsupported visual primitive");
  }
  return value as ShapeType;
}

function keyword(token: string | undefined, expected: string): boolean {
  return token?.toLowerCase() === expected;
}

function parseLine(raw: string): DotTextCommand {
  const words = raw.trim().split(/\s+/);
  const action = words[0].toLowerCase();

  switch (action) {
    case "add": {
      if (words.length < 5 || !keyword(words[2], "at")) {
        throw new RangeError("Expected: add <shape> at <x> <y>");
      }

      const shape = shapeFromValue(words[1].toLowerCase());
      const position = positionFromValues(
        numberFromToken(words[3], "X"),
        numberFromToken(words[4], "Y")
      );
      let index = 5;
      let scale: number | undefined;
      let rotationDegrees: number | undefined;

      if (keyword(words[index], "scale")) {
        scale = positiveScale(numberFromToken(words[index + 1], "Scale"));
        index += 2;
      }
      if (keyword(words[index], "rotate")) {
        rotationDegrees = validRotation(
          numberFromToken(words[index + 1], "Rotation")
        );
        index += 2;
      }
      if (index !== words.length) {
        throw new RangeError("Unexpected add command tokens");
      }

      return {
        type: "add",
        shape,
        position,
        ...(scale === undefined ? {} : { scale }),
        ...(rotationDegrees === undefined ? {} : { rotationDegrees }),
      };
    }

    case "move":
      if (words.length !== 5 || !keyword(words[2], "to")) {
        throw new RangeError("Expected: move <object-id> to <x> <y>");
      }
      return {
        type: "move",
        objectId: objectIdFromValue(words[1]),
        position: positionFromValues(
          numberFromToken(words[3], "X"),
          numberFromToken(words[4], "Y")
        ),
      };

    case "scale":
      if (words.length !== 4 || !keyword(words[2], "to")) {
        throw new RangeError("Expected: scale <object-id> to <n>");
      }
      return {
        type: "scale",
        objectId: objectIdFromValue(words[1]),
        scale: positiveScale(numberFromToken(words[3], "Scale")),
      };

    case "rotate":
      if (words.length !== 4 || !keyword(words[2], "to")) {
        throw new RangeError("Expected: rotate <object-id> to <degrees>");
      }
      return {
        type: "rotate",
        objectId: objectIdFromValue(words[1]),
        rotationDegrees: validRotation(numberFromToken(words[3], "Rotation")),
      };

    case "delete":
      if (words.length !== 2) {
        throw new RangeError("Expected: delete <object-id>");
      }
      return { type: "delete", objectId: objectIdFromValue(words[1]) };

    default:
      throw new RangeError("Unrecognized DOT command");
  }
}

/** Parse a bounded, explicit grammar, reporting the failing source line. */
export function parseDotCommandScript(
  script: string
): readonly DotTextCommand[] {
  if (typeof script !== "string" || script.length > MAX_SCRIPT_LENGTH) {
    throw new RangeError("DOT script must be a string of at most 8192 characters");
  }
  const commands: DotTextCommand[] = [];
  const lines = script.split(/\r?\n/);

  lines.forEach((line, lineIndex) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;

    if (commands.length >= MAX_COMMANDS) {
      throw new RangeError("Line " + (lineIndex + 1) + ": too many DOT commands (max 32)");
    }

    try {
      commands.push(parseLine(trimmed));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid command";
      throw new RangeError("Line " + (lineIndex + 1) + ": " + message);
    }
  });

  return commands;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertExactKeys(
  record: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = []
): void {
  const allowed = new Set([...required, ...optional]);
  if (
    required.some((key) => !Object.prototype.hasOwnProperty.call(record, key)) ||
    Object.keys(record).some((key) => !allowed.has(key))
  ) {
    throw new RangeError("Invalid DOT command fields");
  }
}

/**
 * External callers (including a future AI adapter) can pass structured
 * command objects directly. Validate them again at the trust boundary rather
 * than relying solely on TypeScript or on the parser.
 */
function validateCommand(raw: unknown): DotTextCommand {
  if (!isRecord(raw)) {
    throw new RangeError("DOT command must be an object");
  }

  switch (raw.type) {
    case "add": {
      assertExactKeys(raw, ["type", "shape", "position"], [
        "scale", "rotationDegrees",
      ]);
      if (!isRecord(raw.position)) {
        throw new RangeError("Add requires a position");
      }
      assertExactKeys(raw.position, ["x", "y"]);
      return {
        type: "add",
        shape: shapeFromValue(raw.shape),
        position: positionFromValues(raw.position.x, raw.position.y),
        ...(raw.scale === undefined ? {} : { scale: positiveScale(raw.scale) }),
        ...(raw.rotationDegrees === undefined
          ? {} : { rotationDegrees: validRotation(raw.rotationDegrees) }),
      };
    }
    case "move": {
      assertExactKeys(raw, ["type", "objectId", "position"]);
      if (!isRecord(raw.position)) {
        throw new RangeError("Move requires a position");
      }
      assertExactKeys(raw.position, ["x", "y"]);
      return {
        type: "move",
        objectId: objectIdFromValue(raw.objectId),
        position: positionFromValues(raw.position.x, raw.position.y),
      };
    }
    case "scale":
      assertExactKeys(raw, ["type", "objectId", "scale"]);
      return {
        type: "scale",
        objectId: objectIdFromValue(raw.objectId),
        scale: positiveScale(raw.scale),
      };
    case "rotate":
      assertExactKeys(raw, ["type", "objectId", "rotationDegrees"]);
      return {
        type: "rotate",
        objectId: objectIdFromValue(raw.objectId),
        rotationDegrees: validRotation(raw.rotationDegrees),
      };
    case "delete":
      assertExactKeys(raw, ["type", "objectId"]);
      return { type: "delete", objectId: objectIdFromValue(raw.objectId) };
    default:
      throw new RangeError("Unsupported DOT command type");
  }
}

/**
 * Execute a script transactionally on an independent copy of every particle.
 * Existing scene object IDs and dot IDs remain stable; edits only change
 * particle targets, leaving live x/y positions untouched for animation.
 * Errors never change the caller's editor, including in the middle of a script.
 */
export function applyDotTextCommands(
  editor: EditableScene,
  commands: readonly DotTextCommand[],
  width: number,
  height: number
): EditableScene {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Viewport dimensions must be positive and finite");
  }
  if (!Array.isArray(commands) || commands.length > MAX_COMMANDS) {
    throw new RangeError("Expected at most 32 DOT commands");
  }
  const validated = commands.map(validateCommand);
  if (validated.length === 0) return editor;

  // Scene editing helpers may retarget dots in place. Copy the dot groups
  // before invoking them so even a late exception cannot mutate the input.
  let staged: EditableScene = {
    scene: editor.scene,
    groups: editor.groups.map((group) => ({
      objectId: group.objectId,
      dots: group.dots.map((dot) => ({ ...dot })),
    })),
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
  };

  for (const command of validated) {
    switch (command.type) {
      case "add":
        staged = addEditableObject(staged, {
          shape: command.shape,
          position: command.position,
          ...(command.scale === undefined ? {} : { scale: command.scale }),
          ...(command.rotationDegrees === undefined
            ? {} : { rotation: command.rotationDegrees * (Math.PI / 180) }),
        }, width, height);
        break;
      case "move": {
        const changed = setPreviewObjectProperties(
          staged, command.objectId,
          { x: command.position.x, y: command.position.y },
          width, height
        );
        staged = { ...staged, scene: changed.scene, groups: changed.groups };
        break;
      }
      case "scale": {
        const changed = setPreviewObjectProperties(
          staged, command.objectId, { scale: command.scale }, width, height
        );
        staged = { ...staged, scene: changed.scene, groups: changed.groups };
        break;
      }
      case "rotate": {
        const changed = setPreviewObjectProperties(
          staged, command.objectId,
          { rotationDegrees: command.rotationDegrees }, width, height
        );
        staged = { ...staged, scene: changed.scene, groups: changed.groups };
        break;
      }
      case "delete":
        staged = removeEditableObject(staged, command.objectId);
        break;
    }
  }

  return staged;
}
