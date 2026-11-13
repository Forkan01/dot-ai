import { blendDotAliveHex } from "@/lib/dotAliveMorphContinuity";
import type { DotAnswerCompiledPoint, DotAnswerSceneBounds } from "@/lib/dotAnimatedAnswerCompiler";

/**
 * C8C: DOT-native art direction shared by the canvas and deterministic tests.
 * This is presentation only: every coordinate still belongs to a validated
 * semantic DOT object. No random frame jitter, images, SVG or provider calls.
 */
export interface DotAnswerStageLayout {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
  readonly topClearance: number;
  readonly bottomClearance: number;
}
export interface DotAnswerParticleStyle {
  readonly fill: string;
  readonly alpha: number;
  readonly radiusScale: number;
  readonly haloAlpha: number;
}
const clamp = (value: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, value));

/** A full-bleed canvas with an accessible top header and bottom narration. */
export function layoutDotAnimatedStage(
  width: number, height: number,
  focus?: DotAnswerSceneBounds,
): DotAnswerStageLayout {
  if (![width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new RangeError("DOT animated stage requires finite positive size");
  }
  const mobile = width < 640;
  // The top Aquarium header and bottom explanation are DOM controls, not
  // space occupied by DOT geometry. Leave room for both at every viewport.
  const topClearance = mobile ? 78 : focus ? 72 : 90;
  const bottomClearance = mobile ? 192 : focus ? 190 : 210;
  const availableHeight = Math.max(130, height - topClearance - bottomClearance);
  const sideMargin = mobile ? 12 : Math.max(24, Math.min(58, width * .045));
  if (focus) {
    const { minX, maxX, minY, maxY } = focus;
    if (![minX, maxX, minY, maxY].every(Number.isFinite) ||
        minX < 0 || minY < 0 || maxX > 480 || maxY > 360 ||
        minX >= maxX || minY >= maxY) {
      throw new RangeError("DOT focused composition requires bounded scene geometry");
    }
    const subjectWidth = maxX - minX;
    const subjectHeight = maxY - minY;
    const scale = Math.min(
      (width - 2 * sideMargin) / subjectWidth,
      availableHeight / subjectHeight,
    );
    // Intentionally allow the *unused* outside edges of the 480x360
    // design space beyond the safe region. The entire validated semantic
    // subject and motion curves remain visible and centered.
    const x = (width - subjectWidth * scale) / 2 - minX * scale;
    const y = topClearance +
      (availableHeight - subjectHeight * scale) / 2 - minY * scale;
    return { x, y, scale, topClearance, bottomClearance };
  }
  // Legacy no-focus behavior used by existing scene/layout utilities.
  const scale = Math.min(
    (width - Math.min(width * .08, sideMargin * 2)) / 480,
    availableHeight / 360,
  );
  return {
    x: (width - 480 * scale) / 2,
    y: topClearance + (availableHeight - 360 * scale) / 2,
    scale, topClearance, bottomClearance,
  };
}

/**
 * Plant motion uses the rooted-stem principle: root dots stay pinned while
 * the upper leaves flex in two slow, out-of-phase waves. The unbounded clock
 * guarantees smooth motion across narration-loop boundaries.
 */
export function dotAnswerOrganicOffset(
  point: DotAnswerCompiledPoint,
  clockMs: number,
  reducedMotion: boolean,
): { readonly x: number; readonly y: number } {
  if (!Number.isFinite(clockMs) || clockMs < 0) {
    throw new RangeError("DOT organic motion requires a finite clock");
  }
  if (reducedMotion || point.motion === "still") return { x: 0, y: 0 };
  const t = clockMs / 1000;
  if (point.motion === "glow") {
    return {
      x: .33 * Math.sin(t * .96 + point.x * .025),
      y: .28 * Math.cos(t * .84 + point.y * .02),
    };
  }
  // DOT shape coordinates in the 480x360 educational scene.
  // Anything at/below the soil surface is anchored to the ground.
  const height = clamp((300 - point.y) / 174, 0, 1);
  const bend = Math.pow(height, 1.55);
  const leafFlutter = point.role === "fill" || point.role === "contour"
    ? Math.pow(height, 2) * .78 * Math.sin(
      t * 1.27 - point.x * .032 + point.y * .012,
    ) : 0;
  const current = 2.7 * Math.sin(t * .76 + .35) +
    .9 * Math.sin(t * 1.32 - .4);
  return {
    x: bend * current + leafFlutter,
    y: bend * (.65 * Math.sin(t * .67 + point.x * .028)) +
      leafFlutter * .22,
  };
}

/**
 * Fish-style semantic lighting: volumetric interiors, darker leaf undersides,
 * crisp lit contour edges, sparse reflective glints and restrained halos.
 * Index is stable after DOT compilation, so style never flickers per frame.
 */
export function dotAnswerParticleStyle(
  dot: DotAnswerCompiledPoint,
  index: number,
): DotAnswerParticleStyle {
  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RangeError("DOT light index must be safe and nonnegative");
  }
  const glint = index % 19 === 0;
  if (dot.objectId === "plant") {
    const higher = clamp((269 - dot.y) / 166, 0, 1);
    const inner = dot.role === "fill";
    const lighting = inner
      ? blendDotAliveHex("#184d46", "#62e8a0", .33 + .46 * higher)
      : dot.role === "detail"
        ? "#a9ffd1"
        : dot.role === "structure"
          ? "#55cfa0"
          : blendDotAliveHex("#32c593", "#bcffb9", .2 + .52 * higher);
    const color = glint && higher > .35
      ? blendDotAliveHex(lighting, "#f4ffe1", .45) : lighting;
    return {
      fill: color,
      alpha: inner ? .67 + .11 * higher : dot.role === "detail" ? .76 : .94,
      radiusScale: inner ? .90 : dot.role === "contour" ? 1.06 : .96,
      haloAlpha: glint && higher > .4 ? .15 : inner ? .012 : .035,
    };
  }
  if (dot.objectId === "sun") {
    return {
      fill: glint ? "#fffbea" : dot.color,
      alpha: dot.role === "detail" ? .85 : .96,
      radiusScale: dot.role === "contour" ? 1.10 : .96,
      haloAlpha: glint ? .30 : dot.role === "fill" ? .025 : .06,
    };
  }
  if (dot.objectId === "soil") {
    return {
      fill: dot.color,
      alpha: dot.role === "detail" ? .25 : .56,
      radiusScale: .82,
      haloAlpha: 0,
    };
  }
  return {
    fill: glint ? blendDotAliveHex(dot.color, "#f6ffff", .42) : dot.color,
    alpha: dot.role === "fill" ? .58 : .91,
    radiusScale: dot.role === "fill" ? .90 : 1.02,
    haloAlpha: glint ? .14 : .035,
  };
}
