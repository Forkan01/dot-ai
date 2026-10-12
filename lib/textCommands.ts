import type { ShapeType } from "@/lib/dotEngine";
import type { EditableScene } from "@/lib/sceneEditor";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * T19 — Deterministic Text-to-DOT command contract.
 *
 * Version 1 uses a deliberately small, explicit grammar instead of AI:
 *
 *   add <dot|circle|square|line|triangle> at <x> <y> [scale <n>] [rotate <degrees>]
 *   move <object-id> to <x> <y>
 *   scale <object-id> to <n>
 *   rotate <object-id> to <degrees>
 *   delete <object-id>
 *
 * Coordinates are normalized to [0,1]. Script commands are separated by
 * newlines. Empty lines and full-line # comments are ignored. A script is
 * bounded to 8192 characters and 32 commands.
 *
 * The executor must validate and apply all commands transactionally:
 * errors leave the input editor, scene and particle targets untouched.
 * No API key, LLM or network request is involved.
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

/** Parse a bounded script into immutable, validated scene commands. */
export function parseDotCommandScript(
  _script: string
): readonly DotTextCommand[] {
  throw new Error("T19 RED: implement text command parser");
}

/**
 * Execute commands against an editable scene, preserving object and particle
 * identities. The caller's editor must remain unchanged even if execution
 * fails halfway through.
 */
export function applyDotTextCommands(
  _editor: EditableScene,
  _commands: readonly DotTextCommand[],
  _width: number,
  _height: number
): EditableScene {
  throw new Error("T19 RED: implement transactional text command executor");
}
