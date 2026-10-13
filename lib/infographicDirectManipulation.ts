import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1, InfographicBoxV1 } from "@/lib/infographicScene";
import {
  applyInfographicEdit,
  type InfographicEditorHistory,
} from "@/lib/infographicEditor";

/**
 * T24-H — pure, normalized direct manipulation of semantic geometry.
 * DOT objects, particle ownership and T17 keyframes never change.
 */
export interface InfographicPointer {
  readonly x: number;
  readonly y: number;
}

export interface InfographicPointerBounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export type InfographicPointerMode = "move" | "resize-se";

export interface InfographicPointerGesture {
  readonly nodeId: string;
  readonly mode: InfographicPointerMode;
  readonly start: InfographicPointer;
  readonly originalBox: InfographicBoxV1;
  readonly width: number;
  readonly height: number;
}

/** Minimum normalized width and height to avoid unselectable zero-size nodes. */
const MIN_BOX_SIZE = 0.005;

function assertViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic viewport must be finite and positive");
  }
}

function assertPointer(pointer: InfographicPointer): void {
  if (!pointer || !Number.isFinite(pointer.x) ||
      !Number.isFinite(pointer.y)) {
    throw new RangeError("Invalid or non-finite infographic pointer");
  }
}

function assertBox(box: InfographicBoxV1): void {
  if (!box || !Number.isFinite(box.x) || !Number.isFinite(box.y) ||
      !Number.isFinite(box.width) || !Number.isFinite(box.height) ||
      box.x < 0 || box.y < 0 || box.width <= 0 || box.height <= 0 ||
      box.x + box.width > 1 || box.y + box.height > 1) {
    throw new RangeError("Invalid infographic semantic box");
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sameBox(a: InfographicBoxV1, b: InfographicBoxV1): boolean {
  return a.x === b.x && a.y === b.y &&
    a.width === b.width && a.height === b.height;
}

/** Map CSS-scaled browser positions to the overlay's own pixel viewport. */
export function clientPointToInfographic(
  clientX: number,
  clientY: number,
  bounds: InfographicPointerBounds,
  width: number,
  height: number
): InfographicPointer {
  assertViewport(width, height);
  assertPointer({ x: clientX, y: clientY });
  if (!bounds || !Number.isFinite(bounds.left) ||
      !Number.isFinite(bounds.top) ||
      !Number.isFinite(bounds.width) || bounds.width <= 0 ||
      !Number.isFinite(bounds.height) || bounds.height <= 0) {
    throw new RangeError("Invalid infographic pointer bounds");
  }
  // Do not clamp here: captured pointer movement outside the surface is
  // valid, with safety clamping performed only for final box geometry.
  return {
    x: (clientX - bounds.left) * width / bounds.width,
    y: (clientY - bounds.top) * height / bounds.height,
  };
}

/** Snapshot one editable text/panel node; object references aren't draggable. */
export function beginInfographicPointerGesture(
  layer: DotInfographicLayerV1,
  nodeId: string,
  mode: InfographicPointerMode,
  start: InfographicPointer,
  width: number,
  height: number
): InfographicPointerGesture {
  assertViewport(width, height);
  assertPointer(start);
  if (mode !== "move" && mode !== "resize-se") {
    throw new RangeError("Invalid infographic gesture mode");
  }
  const node = layer?.nodes?.find((candidate) => candidate.id === nodeId);
  if (!node) throw new RangeError("Unknown infographic node");
  if (node.kind === "primitive-ref") {
    throw new RangeError("Primitive-reference nodes have no editable box");
  }
  assertBox(node.box);
  return {
    nodeId,
    mode,
    start: { x: start.x, y: start.y },
    originalBox: { ...node.box },
    width,
    height,
  };
}

/** Compute temporary geometry without changing history or particle data. */
export function previewInfographicPointerGesture(
  gesture: InfographicPointerGesture,
  pointer: InfographicPointer
): InfographicBoxV1 {
  if (!gesture || (gesture.mode !== "move" &&
      gesture.mode !== "resize-se")) {
    throw new RangeError("Invalid infographic pointer gesture");
  }
  assertViewport(gesture.width, gesture.height);
  assertPointer(gesture.start);
  assertPointer(pointer);
  assertBox(gesture.originalBox);

  const old = gesture.originalBox;
  const dx = (pointer.x - gesture.start.x) / gesture.width;
  const dy = (pointer.y - gesture.start.y) / gesture.height;

  if (gesture.mode === "move") {
    return {
      x: clamp(old.x + dx, 0, 1 - old.width),
      y: clamp(old.y + dy, 0, 1 - old.height),
      width: old.width,
      height: old.height,
    };
  }
  return {
    x: old.x,
    y: old.y,
    width: clamp(old.width + dx, Math.min(MIN_BOX_SIZE, 1 - old.x), 1 - old.x),
    height: clamp(old.height + dy, Math.min(MIN_BOX_SIZE, 1 - old.y), 1 - old.y),
  };
}

/**
 * Commit exactly one T24-E set-box action at pointer release. Reject stale
 * gestures atomically so a drag cannot overwrite a newer edited geometry.
 */
export function commitInfographicPointerGesture(
  history: InfographicEditorHistory,
  gesture: InfographicPointerGesture,
  pointer: InfographicPointer,
  scene: MultiObjectScene
): InfographicEditorHistory {
  const node = history?.layer?.nodes?.find((candidate) =>
    candidate.id === gesture?.nodeId
  );
  if (!node || node.kind === "primitive-ref" ||
      !sameBox(node.box, gesture.originalBox)) {
    throw new RangeError("Stale infographic pointer gesture: node box changed");
  }
  const box = previewInfographicPointerGesture(gesture, pointer);
  if (sameBox(node.box, box)) return history;
  return applyInfographicEdit(
    history, { type: "set-box", nodeId: gesture.nodeId, box }, scene
  );
}
