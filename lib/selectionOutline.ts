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
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }

  if (selectedObjectId === null) return;

  const object = scene.objects.find((entry) => entry.id === selectedObjectId);
  if (!object) return;

  // Match the circle geometry currently used by the Sun/Earth preview.
  // Other T13 primitives use a simple encompassing ring for selection.
  const scale = Math.min(width / 800, height / 600);
  const radius = 150 * object.scale * scale + 12;

  context.save();
  try {
    context.beginPath();
    context.arc(
      object.position.x * width,
      object.position.y * height,
      radius,
      0,
      Math.PI * 2
    );
    context.setLineDash([6, 5]);
    context.strokeStyle = "#F8FAFC";
    context.lineWidth = 2;
    context.stroke();
  } finally {
    context.restore();
  }
}
