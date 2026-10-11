import {
  createMultiObjectScene,
  type MultiObjectScene,
  type SceneDotGroup,
} from "@/lib/multiObjectScenes";
import { getDotPrimitiveRadius } from "@/lib/visualObjects";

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
  // Fail before drawing anything, including clearing, for invalid inputs.
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be finite and positive");
  }

  const validatedScene = createMultiObjectScene(scene);
  if (
    !Array.isArray(groups) ||
    groups.length !== validatedScene.objects.length
  ) {
    throw new RangeError("Exactly one dot group is required per scene object");
  }

  const objectIds = new Set(validatedScene.objects.map((object) => object.id));
  const groupById = new Map<string, SceneDotGroup>();
  const dotIds = new Set<number>();
  const dotReferences = new Set<object>();

  for (const group of groups) {
    if (
      group === null ||
      typeof group !== "object" ||
      !objectIds.has(group.objectId) ||
      groupById.has(group.objectId) ||
      !Array.isArray(group.dots)
    ) {
      throw new RangeError("Dot groups must uniquely match scene object IDs");
    }

    for (const dot of group.dots) {
      if (
        dot === null || typeof dot !== "object" ||
        !Number.isSafeInteger(dot.id) ||
        dotIds.has(dot.id) ||
        dotReferences.has(dot) ||
        !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
        !Number.isFinite(dot.radius) || dot.radius < 0 ||
        !Number.isFinite(dot.opacity) ||
        dot.opacity < 0 || dot.opacity > 1
      ) {
        throw new RangeError("Invalid, duplicate or shared scene dot");
      }

      dotIds.add(dot.id);
      dotReferences.add(dot);
    }

    groupById.set(group.objectId, group);
  }

  // Only the rendering context is changed. Restore style/alpha so drawing
  // outside DOT is unaffected, even if Canvas 2D itself throws.
  const previousFill = context.fillStyle;
  const previousAlpha = context.globalAlpha;

  try {
    context.clearRect(0, 0, width, height);

    for (const object of validatedScene.objects) {
      const group = groupById.get(object.id)!;
      const objectColor = style.objectColors &&
        Object.prototype.hasOwnProperty.call(style.objectColors, object.id)
        ? style.objectColors[object.id]
        : undefined;
      const color = objectColor ?? style.defaultColor ?? "#FFFFFF";

      // Only the one-particle Dot primitive scales its visible glyph.
      // Legacy dots in circle/square/line/triangle groups keep their
      // existing radius and rendering behavior.
      const dotRadius = object.shape === "dot"
        ? getDotPrimitiveRadius(object.scale, width, height)
        : null;
      for (const dot of group.dots) {
        context.beginPath();
        context.arc(
          dot.x,
          dot.y,
          dotRadius ?? dot.radius,
          0,
          Math.PI * 2
        );
        context.fillStyle = color;
        context.globalAlpha = dot.opacity;
        context.fill();
      }
    }
  } finally {
    context.fillStyle = previousFill;
    context.globalAlpha = previousAlpha;
  }
}
