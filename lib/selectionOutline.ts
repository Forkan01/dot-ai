import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/** Only the Canvas 2D operations needed for a non-destructive selection ring. */
export type SelectionOutlineContext = Pick<
  CanvasRenderingContext2D,
  | "save"
  | "restore"
  | "beginPath"
  | "arc"
  | "stroke"
  | "setLineDash"
  | "strokeStyle"
  | "lineWidth"
>;

/**
 * Draw a responsive selection indicator over the existing dot rendering.
 * The outline is decorative; it must never change scene data or dot motion.
 * Unknown/null selection must leave the context untouched.
 */
export function renderSelectionOutline(
  context: SelectionOutlineContext,
  scene: MultiObjectScene,
  selectedObjectId: string | null,
  width: number,
  height: number
): void {
  void context;
  void scene;
  void selectedObjectId;
  void width;
  void height;
  throw new Error("T13 selection outline implementation pending");
}
