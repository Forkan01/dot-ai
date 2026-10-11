import type { MultiObjectScene, SceneDotGroup } from "@/lib/multiObjectScenes";

/**
 * Minimal Canvas 2D surface required by DOT's multi-object renderer.
 * Compatible with CanvasRenderingContext2D and mockable without a browser.
 */
export type MultiObjectRenderContext = Pick<
  CanvasRenderingContext2D,
  "clearRect" | "beginPath" | "arc" | "fill" | "fillStyle" | "globalAlpha"
>;

export interface MultiObjectRenderStyle {
  readonly defaultColor?: string;
  readonly objectColors?: Readonly<Record<string, string>>;
}

/**
 * Paint the live dots of each scene object, in scene display order.
 *
 * Rendering must never change dot positions or targets, nor re-run the
 * particle matcher. The animation engine owns motion between frames.
 */
export function renderMultiObjectScene(
  context: MultiObjectRenderContext,
  scene: MultiObjectScene,
  groups: readonly SceneDotGroup[],
  width: number,
  height: number,
  style: MultiObjectRenderStyle = {}
): void {
  void context;
  void scene;
  void groups;
  void width;
  void height;
  void style;
  throw new Error("T12 multi-object rendering implementation pending");
}
