import type { PreviewObjectProperties } from "@/lib/objectProperties";
import {
  answerStudentSceneFollowUp,
  createStudentSceneFollowUpContext,
  type StudentSceneFollowUpContext,
} from "@/lib/studentSceneFollowUp";
import {
  validateStudentApprovedVisualMove,
  type StudentApprovedVisualMove,
} from "@/lib/studentVisualMoveApproval";
import type { VisualObject } from "@/lib/visualObjects";

export interface StudentApprovedMoveUndoReceipt {
  readonly objectId: string;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly beforeContextKey: string;
  readonly afterContextKey: string;
  readonly instruction: string;
}

export interface StudentApprovedMoveUndoPlan {
  readonly objectId: string;
  readonly to: { readonly x: number; readonly y: number };
}

interface SceneSnapshot {
  readonly objects: readonly VisualObject[];
  readonly selectedId: string | null;
  readonly properties: PreviewObjectProperties | null;
}

const EXPECTED_KEYS = [
  "objectId", "from", "to", "beforeContextKey",
  "afterContextKey", "instruction",
] as const;

function validCoordinate(n: number): boolean {
  return typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;
}

function reconstruct(key: string): {
  readonly context: StudentSceneFollowUpContext;
  readonly snapshot: SceneSnapshot;
} {
  if (typeof key !== "string" || !key || key.length > 100_000) {
    throw new RangeError("Invalid undo scene fingerprint");
  }
  try {
    const raw = JSON.parse(key) as SceneSnapshot;
    const context = createStudentSceneFollowUpContext(
      raw.objects, raw.selectedId, raw.properties
    );
    if (context.contextKey !== key) {
      throw new RangeError("Noncanonical scene fingerprint");
    }
    // B1 checks authenticity of the detached selected object and property
    // snapshot as well as the IDs listed in this context.
    answerStudentSceneFollowUp(context, "What is this object?");
    return { context, snapshot: raw };
  } catch {
    throw new RangeError("Invalid undo scene fingerprint");
  }
}

function checkSelected(
  context: StudentSceneFollowUpContext,
  snapshot: SceneSnapshot,
  objectId: string
): void {
  const selected = snapshot.objects.find((object) => object.id === objectId);
  const live = context.properties;
  if (!selected || context.selected?.id !== objectId ||
      snapshot.selectedId !== objectId ||
      !live || live.id !== objectId ||
      live.label !== (selected.label ?? selected.id) ||
      live.x !== selected.position.x || live.y !== selected.position.y ||
      live.scale !== selected.scale ||
      Math.abs(live.rotationDegrees -
        selected.rotation * (180 / Math.PI)) > 1e-10) {
    throw new RangeError("Undo requires exact real selected-object properties");
  }
}

/**
 * Build a one-step receipt only after the existing B3 canvas successfully
 * changed precisely the approved object's X/Y and nothing else.
 */
export function createStudentApprovedMoveUndoReceipt(
  approvedMove: StudentApprovedVisualMove,
  beforeContext: StudentSceneFollowUpContext,
  afterContext: StudentSceneFollowUpContext
): StudentApprovedMoveUndoReceipt {
  const approved = validateStudentApprovedVisualMove(approvedMove, beforeContext);
  const before = reconstruct(beforeContext.contextKey);
  const after = reconstruct(afterContext.contextKey);

  if (before.context.contextKey !== beforeContext.contextKey ||
      after.context.contextKey !== afterContext.contextKey ||
      JSON.stringify(before.context) !== JSON.stringify(beforeContext) ||
      JSON.stringify(after.context) !== JSON.stringify(afterContext)) {
    throw new RangeError("Undo scene context has been altered");
  }
  checkSelected(before.context, before.snapshot, approved.objectId);
  checkSelected(after.context, after.snapshot, approved.objectId);

  if (after.snapshot.objects.length !== before.snapshot.objects.length ||
      approved.from.x === approved.to.x && approved.from.y === approved.to.y ||
      !validCoordinate(approved.from.x) || !validCoordinate(approved.from.y) ||
      !validCoordinate(approved.to.x) || !validCoordinate(approved.to.y) ||
      after.context.properties?.x !== approved.to.x ||
      after.context.properties?.y !== approved.to.y) {
    throw new RangeError("Undo requires one real applied object move");
  }

  const expectedObjects = before.snapshot.objects.map((object) =>
    object.id === approved.objectId
      ? { ...object, position: { x: approved.to.x, y: approved.to.y } }
      : object
  );
  if (JSON.stringify(expectedObjects) !==
      JSON.stringify(after.snapshot.objects)) {
    throw new RangeError("An unrelated scene property changed during approval");
  }

  return {
    objectId: approved.objectId,
    from: { ...approved.from },
    to: { ...approved.to },
    beforeContextKey: before.context.contextKey,
    afterContextKey: after.context.contextKey,
    instruction: approved.instruction,
  };
}

/** Validate a receipt's full before/after provenance against actual live scene. */
export function validateStudentApprovedMoveUndoReceipt(
  receipt: StudentApprovedMoveUndoReceipt,
  currentContext: StudentSceneFollowUpContext
): StudentApprovedMoveUndoPlan {
  if (!receipt || typeof receipt !== "object" || Array.isArray(receipt) ||
      typeof receipt.objectId !== "string" ||
      typeof receipt.instruction !== "string" ||
      typeof receipt.beforeContextKey !== "string" ||
      typeof receipt.afterContextKey !== "string" ||
      !receipt.from || typeof receipt.from !== "object" ||
      !receipt.to || typeof receipt.to !== "object" ||
      !validCoordinate(receipt.from.x) || !validCoordinate(receipt.from.y) ||
      !validCoordinate(receipt.to.x) || !validCoordinate(receipt.to.y) ||
      Object.keys(receipt).length !== EXPECTED_KEYS.length ||
      Object.keys(receipt).some((key) => !EXPECTED_KEYS.includes(
        key as (typeof EXPECTED_KEYS)[number]
      )) ||
      Object.keys(receipt.from).length !== 2 ||
      Object.keys(receipt.to).length !== 2 ||
      Object.keys(receipt.from).some((key) => key !== "x" && key !== "y") ||
      Object.keys(receipt.to).some((key) => key !== "x" && key !== "y")) {
    throw new RangeError("Invalid or tampered undo receipt");
  }

  const after = reconstruct(receipt.afterContextKey);
  if (after.context.contextKey !== currentContext.contextKey ||
      JSON.stringify(after.context) !== JSON.stringify(currentContext)) {
    throw new RangeError("Scene changed — undo unavailable");
  }
  const before = reconstruct(receipt.beforeContextKey);
  const approved: StudentApprovedVisualMove = {
    objectId: receipt.objectId,
    from: { ...receipt.from },
    to: { ...receipt.to },
    sourceContextKey: before.context.contextKey,
    instruction: receipt.instruction,
  };
  const expected = createStudentApprovedMoveUndoReceipt(
    approved, before.context, after.context
  );
  if (JSON.stringify(expected) !== JSON.stringify(receipt)) {
    throw new RangeError("Undo receipt no longer matches an approved change");
  }
  return { objectId: expected.objectId, to: { ...expected.from } };
}

/** A pure safe UI check; replay protection lives in the canvas command guard. */
export function isStudentApprovedMoveUndoAvailable(
  receipt: StudentApprovedMoveUndoReceipt | null,
  currentContext: StudentSceneFollowUpContext
): boolean {
  if (!receipt) return false;
  try {
    validateStudentApprovedMoveUndoReceipt(receipt, currentContext);
    return true;
  } catch {
    return false;
  }
}
