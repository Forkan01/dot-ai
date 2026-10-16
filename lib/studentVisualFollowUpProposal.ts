import {
  answerStudentSceneFollowUp,
  type StudentSceneFollowUpContext,
} from "@/lib/studentSceneFollowUp";

export type StudentVisualProposalStatus =
  | "proposed" | "unsupported" | "selection-required"
  | "properties-unavailable" | "out-of-bounds" | "unchanged";

export interface StudentVisualMovePlan {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly sourceContextKey: string;
  readonly instruction: string;
}

export interface StudentVisualFollowUpProposal {
  readonly status: StudentVisualProposalStatus;
  readonly instruction: string;
  readonly message: string;
  readonly selectedObjectId: string | null;
  readonly sourceContextKey: string;
  readonly plan: StudentVisualMovePlan | null;
}

const MAX_INSTRUCTION_LENGTH = 200;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const DECIMAL = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)";
const MOVE_TO_PATTERN = new RegExp(
  "^move selected to (" + DECIMAL + ") (" + DECIMAL + ")$", "i"
);

type MoveInstruction =
  | "center" | "right" | "left" | "up" | "down"
  | { readonly x: number; readonly y: number }
  | null;

function parseInstruction(raw: string): {
  readonly instruction: string;
  readonly move: MoveInstruction;
} {
  if (typeof raw !== "string" ||
      raw.length > MAX_INSTRUCTION_LENGTH ||
      CONTROL_CHARS.test(raw)) {
    throw new RangeError("Visual change instruction must be plain text of at most 200 characters");
  }
  const instruction = raw.trim();
  if (!instruction) {
    throw new RangeError("Visual change instruction cannot be blank");
  }

  const normalized = instruction.toLowerCase();
  const motions: Readonly<Record<string, "center" | "right" | "left" | "up" | "down">> = {
    "center selected": "center",
    "move selected right": "right",
    "move selected left": "left",
    "move selected up": "up",
    "move selected down": "down",
  };
  const direction = motions[normalized];
  if (direction) return { instruction, move: direction };

  const match = MOVE_TO_PATTERN.exec(normalized);
  if (match) return {
    instruction,
    move: { x: Number(match[1]), y: Number(match[2]) },
  };
  return { instruction, move: null };
}

function validCoordinate(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

function shifted(value: number, delta: number): number {
  // Avoid floating-point artifacts such as 0.56 - 0.1 = 0.4600000000000001.
  return Number((value + delta).toFixed(12));
}

/**
 * Construct a detached, preview-only plan. The B1 answer validator checks the
 * original scene fingerprint, selected ID and real published properties.
 * This function never creates targets, moves particles or invokes an API.
 */
export function createStudentVisualFollowUpProposal(
  context: StudentSceneFollowUpContext,
  rawInstruction: string
): StudentVisualFollowUpProposal {
  const { instruction, move } = parseInstruction(rawInstruction);
  // Reuse the existing strict B1 trust boundary without introducing an
  // additional public validator or mutating the original context.
  answerStudentSceneFollowUp(context, "What is this object?");

  const selected = context.selected;
  const base = {
    instruction,
    selectedObjectId: selected?.id ?? null,
    sourceContextKey: context.contextKey,
  };
  const fail = (status: Exclude<StudentVisualProposalStatus, "proposed">,
                message: string): StudentVisualFollowUpProposal => ({
    ...base, status, message, plan: null,
  });

  if (move === null) {
    return fail("unsupported",
      "Unsupported offline instruction. Try Center selected, Move selected right/left/up/down, or Move selected to X Y.");
  }
  if (!selected) {
    return fail("selection-required", "Select a real DOT object before previewing a change.");
  }
  if (!context.properties) {
    return fail("properties-unavailable",
      "Waiting for this object's current live DOT canvas coordinates before previewing a change.");
  }

  const from = {
    x: context.properties.x, y: context.properties.y,
  };
  let to: { x: number; y: number };

  if (typeof move === "object") {
    to = { x: move.x, y: move.y };
  } else {
    switch (move) {
      case "center": to = { x: 0.5, y: 0.5 }; break;
      case "right": to = { x: shifted(from.x, 0.1), y: from.y }; break;
      case "left": to = { x: shifted(from.x, -0.1), y: from.y }; break;
      case "up": to = { x: from.x, y: shifted(from.y, -0.1) }; break;
      case "down": to = { x: from.x, y: shifted(from.y, 0.1) }; break;
      default:
        // Defensive exhaustive fall-through, without an uninitialized plan.
        return fail("unsupported", "Unsupported move direction.");
    }
  }

  if (!validCoordinate(to.x) || !validCoordinate(to.y)) {
    return fail("out-of-bounds",
      "The proposed X and Y must stay between 0 and 1 in the normalized DOT canvas. No position was changed.");
  }
  if (to.x === from.x && to.y === from.y) {
    return fail("unchanged",
      "The proposed position already matches the selected object. No change is needed.");
  }

  return {
    ...base,
    status: "proposed",
    message: "Preview: " + selected.label + " would move from (" +
      from.x.toFixed(3) + ", " + from.y.toFixed(3) + ") to (" +
      to.x.toFixed(3) + ", " + to.y.toFixed(3) + ") in normalized DOT canvas coordinates.",
    plan: {
      objectId: selected.id,
      from: { ...from },
      to: { ...to },
      sourceContextKey: context.contextKey,
      instruction,
    },
  };
}

/**
 * Reject stale or tampered plans, including an unrelated object's movement.
 * This recomputes the expected output from the current canonical snapshot.
 * It never applies a proposal to any DOT scene.
 */
export function isStudentVisualFollowUpProposalCurrent(
  result: StudentVisualFollowUpProposal,
  context: StudentSceneFollowUpContext
): boolean {
  if (!result || typeof result !== "object" || Array.isArray(result) ||
      result.status !== "proposed" ||
      typeof result.instruction !== "string" ||
      typeof result.sourceContextKey !== "string" ||
      !result.plan || typeof result.plan !== "object") {
    return false;
  }
  try {
    if (result.sourceContextKey !== context.contextKey ||
        result.selectedObjectId !== (context.selected?.id ?? null)) {
      return false;
    }
    const expected = createStudentVisualFollowUpProposal(context, result.instruction);
    return expected.status === "proposed" &&
      JSON.stringify(result) === JSON.stringify(expected);
  } catch {
    return false;
  }
}
