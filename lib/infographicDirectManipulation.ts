import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1, InfographicBoxV1 } from "@/lib/infographicScene";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";

/**
 * T24-H RED — direct canvas-space semantic node manipulation, independent of
 * particle objects and existing DOT T13 pointer interaction.
 *
 * Coordinates are normalized by viewport dimensions, not stored as pixels.
 * The existing T24-E "set-box" mutation is the only committed write.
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

/** RED: convert CSS-scaled browser coordinates into DOT overlay pixels. */
export function clientPointToInfographic(
  _clientX: number,
  _clientY: number,
  _bounds: InfographicPointerBounds,
  _width: number,
  _height: number
): InfographicPointer {
  throw new Error("T24-H RED: map infographic pointer");
}

/** RED: accept only selectable text/panels; primitive references are anchored. */
export function beginInfographicPointerGesture(
  _layer: DotInfographicLayerV1,
  _nodeId: string,
  _mode: InfographicPointerMode,
  _start: InfographicPointer,
  _width: number,
  _height: number
): InfographicPointerGesture {
  throw new Error("T24-H RED: begin infographic pointer gesture");
}

/** RED: clamp movement and resizing; never mutate layer or DOT particles. */
export function previewInfographicPointerGesture(
  _gesture: InfographicPointerGesture,
  _pointer: InfographicPointer
): InfographicBoxV1 {
  throw new Error("T24-H RED: preview infographic pointer gesture");
}

/** RED: one release -> at most one undoable T24-E set-box action. */
export function commitInfographicPointerGesture(
  _history: InfographicEditorHistory,
  _gesture: InfographicPointerGesture,
  _pointer: InfographicPointer,
  _scene: MultiObjectScene
): InfographicEditorHistory {
  throw new Error("T24-H RED: commit infographic pointer gesture");
}
