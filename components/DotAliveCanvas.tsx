"use client";

import { useEffect, useRef } from "react";
import { createDots, setTargets, type Dot } from "@/lib/dotEngine";
import { beginDotTransition, updateDotTransition, type DotTransition } from "@/lib/dotTransition";
import {
  createDotAliveSchoolTargets, dotAliveParticleBudget,
  DOT_ALIVE_TIMELINE, type AlivePoint,
} from "@/lib/dotAliveScene";
import {
  DOT_ALIVE_BRAND_TAGLINE, DOT_ALIVE_BRAND_TITLE,
  dotAliveBrandLayout, dotAliveFrameAt, type DotAlivePhase,
} from "@/lib/dotAliveBranding";
import {
  sampleDotAliveGlyphInk, allocateDotAliveGlyphCounts,
  matchDotAliveTargets,
} from "@/lib/dotAliveGlyphGeometry";
import { applyDotAliveArcMotion } from "@/lib/dotAliveArcMotion";
import { rebaseDotAliveDots, dotAliveResizeEaseMs } from "@/lib/dotAliveResponsiveReflow";

interface DotAliveCanvasProps {
  readonly quiet?: boolean;
  /** True only after both DOT title and tagline targets are paintable. */
  readonly onReady?: (ready: boolean) => void;
}

const PALETTES = [
  ["#62eaff", "#539aff", "#bc86ff", "#fff7d9"],
  ["#ffba72", "#ff755f", "#be77ff", "#fff2cc"],
  ["#70d9ff", "#458fff", "#f2aaff", "#ffffff"],
  ["#96f4ec", "#53b5f9", "#9b8aff", "#ffffff"],
] as const;

type Point = { readonly x: number; readonly y: number };
type BrandPoint = Point & { readonly role: "title" | "tagline" };

/**
 * Build clean, individual uppercase glyph masks. Each visible character gets
 * its own particle budget: thin I/L and the small tagline remain legible.
 * Letter spacing is explicit, never the fake "L E A R N" space trick.
 *
 * Targets are ordinary DOT points, not DOM/SVG/raster assets in the scene.
 * Mask allocation happens only on resize, never in the animation loop.
 */
function rasterLine(
  width: number, centerY: number, fontPx: number, maxWidth: number,
  text: string, count: number, role: BrandPoint["role"],
): BrandPoint[] {
  const measureCanvas = document.createElement("canvas");
  const measure = measureCanvas.getContext("2d");
  if (!measure) return [];
  measure.font = "900 " + fontPx + "px Arial, sans-serif";
  const chars = Array.from(text);
  const advances = chars.map(char => measure.measureText(char).width);
  const spacing = role === "tagline" ? fontPx * 0.16 : fontPx * 0.035;
  const naturalWidth = advances.reduce((sum, value) => sum + value, 0) +
    (chars.length - 1) * spacing;
  if (!Number.isFinite(naturalWidth) || naturalWidth <= 0) return [];
  const horizontalScale = Math.min(1, maxWidth / naturalWidth);
  const lineLeft = (width - naturalWidth * horizontalScale) / 2;
  const padding = Math.ceil(fontPx * 0.18) + 4;

  type Glyph = {
    readonly mask: Uint8ClampedArray;
    readonly width: number;
    readonly height: number;
    readonly offsetX: number;
    readonly offsetY: number;
    readonly area: number;
  };
  const glyphs: Glyph[] = [];
  let cursor = lineLeft;
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    const glyphWidth = Math.ceil(advances[i] * horizontalScale + padding * 2);
    const glyphHeight = Math.ceil(fontPx * 1.7 + padding * 2);
    const mask = document.createElement("canvas");
    mask.width = Math.max(1, glyphWidth);
    mask.height = Math.max(1, glyphHeight);
    const ctx = mask.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    ctx.font = "900 " + fontPx + "px Arial, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.setTransform(horizontalScale, 0, 0, 1, padding, 0);
    ctx.fillText(char, 0, glyphHeight / 2);
    const ink = ctx.getImageData(0, 0, mask.width, mask.height);
    let area = 0;
    for (let n = 3; n < ink.data.length; n += 4) {
      if (ink.data[n] >= 120) area++;
    }
    glyphs.push({
      mask: ink.data,
      width: mask.width,
      height: mask.height,
      offsetX: cursor - padding,
      offsetY: centerY - glyphHeight / 2,
      area,
    });
    cursor += (advances[i] + spacing) * horizontalScale;
  }

  const counts = allocateDotAliveGlyphCounts(
    glyphs.map(item => item.area), count,
  );
  const points: BrandPoint[] = [];
  for (let i = 0; i < glyphs.length; i++) {
    const glyph = glyphs[i];
    if (counts[i] === 0) continue;
    const selected = sampleDotAliveGlyphInk(
      glyph.mask, glyph.width, glyph.height, counts[i],
    );
    if (selected.length !== counts[i]) return [];
    for (const point of selected) {
      points.push({
        x: glyph.offsetX + point.x,
        y: glyph.offsetY + point.y,
        role,
      });
    }
  }
  return points;
}

function createBrandTargets(
  width: number, height: number, school: readonly AlivePoint[],
): BrandPoint[] | null {
  try {
    const plan = dotAliveBrandLayout(width, height, school.length);
    const title = rasterLine(
      width, plan.titleCenterY, plan.titleFontPx, plan.titleMaxWidth,
      DOT_ALIVE_BRAND_TITLE, plan.titleParticles, "title",
    );
    const tagline = rasterLine(
      width, plan.taglineCenterY, plan.taglineFontPx, plan.taglineMaxWidth,
      DOT_ALIVE_BRAND_TAGLINE, plan.taglineParticles, "tagline",
    );
    if (title.length !== plan.titleParticles ||
        tagline.length !== plan.taglineParticles) return null;
    const targets = [...title, ...tagline];
    // Stable spatial matching keeps the swarms from crossing the whole scene.
    return matchDotAliveTargets(school, targets);
  } catch {
    // Canvas allocation, getImageData and font rendering can fail; the
    // plain, accessible HTML fallback stays visible in that case.
    return null;
  }
}

function renderOcean(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  elapsed: number, reduceMotion: boolean,
): void {
  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#054468");
  ocean.addColorStop(0.32, "#05314e");
  ocean.addColorStop(0.75, "#031d34");
  ocean.addColorStop(1, "#020b19");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  // Shallow surface and diffused shafts of sunlight.
  const glow = ctx.createRadialGradient(
    width * 0.55, -height * 0.1, 0,
    width * 0.55, 0, Math.max(width * 0.72, height * 0.7),
  );
  glow.addColorStop(0, "rgba(76,225,255,0.38)");
  glow.addColorStop(0.35, "rgba(41,161,227,0.10)");
  glow.addColorStop(1, "rgba(2,13,30,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const rays = width < 640 ? 4 : 7;
  for (let i = 0; i < rays; i++) {
    const x = width * (0.25 + i * 0.095);
    ctx.fillStyle = "rgba(111,220,255," + (0.018 + (i % 3) * 0.008) + ")";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + width * 0.023, 0);
    ctx.lineTo(x + width * 0.16, height * 0.73);
    ctx.lineTo(x - width * 0.12, height * 0.73);
    ctx.fill();
  }

  // Soft scenic rock silhouettes at the edges, keeping the middle readable.
  ctx.fillStyle = "#02111f";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.64);
  ctx.lineTo(width * 0.035, height * 0.62);
  ctx.lineTo(width * 0.07, height * 0.70);
  ctx.lineTo(width * 0.11, height * 0.66);
  ctx.lineTo(width * 0.17, height * 0.82);
  ctx.lineTo(width * 0.31, height);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, height);
  ctx.lineTo(width, height * 0.58);
  ctx.lineTo(width * 0.96, height * 0.65);
  ctx.lineTo(width * 0.91, height * 0.64);
  ctx.lineTo(width * 0.86, height * 0.78);
  ctx.lineTo(width * 0.71, height);
  ctx.closePath();
  ctx.fill();

  // Ocean-floor glow and deterministic, gently rising bubbles.
  const floor = ctx.createLinearGradient(0, height * 0.86, 0, height);
  floor.addColorStop(0, "rgba(22,135,155,0)");
  floor.addColorStop(1, "rgba(16,96,145,0.20)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, height * 0.82, width, height * 0.18);

  for (let i = 0; i < (width < 640 ? 28 : 50); i++) {
    const baseX = ((i * 127.7) % width);
    const baseY = ((i * 243.7) % height);
    const drift = reduceMotion ? 0 : elapsed * (0.006 + (i % 4) * 0.003);
    const y = (baseY - drift % height + height) % height;
    const r = 1.0 + (i % 5) * 0.65;
    ctx.beginPath();
    ctx.arc(baseX + Math.sin(i * 3.17 + elapsed / 3000) * (reduceMotion ? 0 : 4),
      y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(113,220,255," + (0.15 + (i % 4) * 0.055) + ")";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

function drawParticleSchool(
  ctx: CanvasRenderingContext2D,
  dots: readonly Dot[], school: readonly AlivePoint[],
  brandTargets: readonly BrandPoint[] | null,
  elapsed: number, phase: DotAlivePhase, quiet: boolean,
): void {
  const brand = phase === "brand";
  for (let i = 0; i < dots.length; i++) {
    const dot = dots[i];
    const fish = school[i];
    const palette = PALETTES[fish.fish % PALETTES.length];
    const index = fish.part === "body" ? i % 3 :
      fish.part === "tail" ? 1 : fish.part === "fin" ? 2 : 3;
    const isSchool = phase === "school";
    const motion = quiet ? 0 : elapsed;
    const fishWave = Math.sin(motion / 1650 + fish.fish * 1.9);
    // Gentle body swim; slightly stronger fin/tail motion than body motion.
    const x = dot.x + (isSchool && !quiet
      ? fishWave * (fish.part === "tail" ? 6 : 2.4) : 0);
    const y = dot.y + (isSchool && !quiet
      ? Math.sin(motion / 2100 + fish.fish * 2.6) *
        (fish.part === "fin" ? 3.5 : 1.6) : 0);

    const tagline = brandTargets?.[i]?.role === "tagline";
    const radius = isSchool ? dot.radius :
      tagline ? (ctx.canvas.width < 900 ? 1.03 : 1.19) :
      (ctx.canvas.width < 900 ? 1.52 : 1.70);
    ctx.globalAlpha = brand ? 0.98 : quiet ? 0.78 : 0.91;
    ctx.fillStyle = brand || phase === "gather" || phase === "reform"
      ? tagline
        ? ["#b8f5ff", "#f3f8ff", "#a9dcff", "#e7bfff"][i % 4]
        : ["#66e9ff", "#9cbcff", "#d98dff", "#ffbf86"][i % 4]
      : palette[index];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Isolated V1 preview canvas. DOM query/menu always remain accessible if
 * Canvas 2D is unavailable. No network, media assets, or provider calls.
 */
export default function DotAliveCanvas({
  quiet = false, onReady,
}: DotAliveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const quietRef = useRef(quiet);
  useEffect(() => { quietRef.current = quiet; }, [quiet]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      onReady?.(false);
      return;
    }

    let width = 1;
    let height = 1;
    let dots: Dot[] = [];
    let school: AlivePoint[] = [];
    let logo: BrandPoint[] | null = null;
    let phase: DotAlivePhase = "school";
    let transition: DotTransition | null = null;
    let elapsed = 0;
    let lastFrame = 0;
    let frameId = 0;
    let disposed = false;

    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = motion?.matches ?? false;

    const paint = () => {
      renderOcean(ctx, width, height, elapsed, reduced);
      drawParticleSchool(ctx, dots, school, logo, elapsed, phase, quietRef.current);
    };

    const place = (targets: Point[]) => {
      setTargets(dots, targets);
      for (let i = 0; i < dots.length; i++) {
        dots[i].x = targets[i].x;
        dots[i].y = targets[i].y;
      }
      transition = null;
    };

    let pixelRatio = 0;
    /**
     * Resizing is a scene reflow, NOT an animation restart. Keep the current
     * DOT clock, current phase, and scaled on-screen particle positions.
     * A short eased transition settles into the new responsive targets.
     */
    const rebuild = (force = false): boolean => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, bounds.width);
      const nextHeight = Math.max(1, bounds.height);
      const nextDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      if (!force && dots.length > 0 &&
          Math.abs(nextWidth - width) < 0.5 &&
          Math.abs(nextHeight - height) < 0.5 &&
          nextDpr === pixelRatio) {
        return false;
      }

      const previousWidth = width;
      const previousHeight = height;
      const previousDots = dots;
      const initialized = previousDots.length > 0;
      width = nextWidth;
      height = nextHeight;
      pixelRatio = nextDpr;
      canvas.width = Math.round(width * nextDpr);
      canvas.height = Math.round(height * nextDpr);
      ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);

      school = createDotAliveSchoolTargets(
        dotAliveParticleBudget(width, height), width, height,
      );
      logo = createBrandTargets(width, height, school);
      dots = initialized
        ? rebaseDotAliveDots(
          previousDots, school.length,
          previousWidth, previousHeight, width, height,
        )
        : createDots(school.length, width, height);
      for (let i = 0; i < dots.length; i++) {
        dots[i].radius = width < 640
          ? 1.20 + (i % 3) * 0.35 : 1.30 + (i % 4) * 0.38;
        dots[i].opacity = 0.9;
      }

      phase = reduced && logo ? "brand" : dotAliveFrameAt(elapsed).phase;
      const targets = phase === "brand" || phase === "gather"
        ? logo ?? school : school;
      if (!initialized || reduced || logo === null) {
        // First paint and reduced motion are static; no running timeline
        // needs to be replaced. A missing text mask keeps the DOM fallback.
        place(targets);
      } else {
        setTargets(dots, targets);
        transition = beginDotTransition(
          dots, dotAliveResizeEaseMs(elapsed, phase), elapsed, "ease-in-out",
        );
      }
      paint();
      if (!disposed) onReady?.(logo !== null);
      return true;
    };

    const frame = (timestamp: number) => {
      const dt = lastFrame === 0 ? 16.67 : Math.max(0, Math.min(40, timestamp - lastFrame));
      lastFrame = timestamp;
      elapsed += dt * (quietRef.current ? 0.25 : 1);
      if (logo !== null) {
        const state = dotAliveFrameAt(elapsed);
        if (state.phase !== phase) {
          phase = state.phase;
          if (phase === "gather") {
            setTargets(dots, logo);
            transition = beginDotTransition(
              dots, DOT_ALIVE_TIMELINE.morphMs,
              elapsed - state.progress * DOT_ALIVE_TIMELINE.morphMs,
              "ease-in-out",
            );
          } else if (phase === "reform") {
            setTargets(dots, school);
            transition = beginDotTransition(
              dots, DOT_ALIVE_TIMELINE.reformMs,
              elapsed - state.progress * DOT_ALIVE_TIMELINE.reformMs,
              "ease-in-out",
            );
          } else {
            place(phase === "brand" ? logo : school);
          }
        }
        if (transition) {
          const finished = updateDotTransition(transition, elapsed);
          if (finished) transition = null;
          else applyDotAliveArcMotion(
            transition, elapsed, width < 640 ? 8 : 14,
          );
        }
      }
      paint();
      if (!reduced && !document.hidden) frameId = requestAnimationFrame(frame);
    };

    const pause = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
    };
    const start = () => {
      pause();
      if (!document.hidden && !reduced && logo !== null) {
        frameId = requestAnimationFrame(frame);
      } else paint();
    };
    const onVisibility = () => {
      if (document.hidden) pause();
      else start();
    };
    const onMotion = () => {
      reduced = motion?.matches ?? false;
      rebuild(true);
      start();
    };

    rebuild();
    start();
    // Group multiple ResizeObserver/window resize events into one layout
    // computation per frame. The animation RAF/clock is never restarted.
    let resizeFrameId = 0;
    const scheduleResize = () => {
      if (resizeFrameId !== 0) return;
      resizeFrameId = requestAnimationFrame(() => {
        resizeFrameId = 0;
        if (disposed) return;
        const changed = rebuild();
        // Recover from an earlier temporary mask/context failure: there was
        // no active animation RAF to preserve in that case.
        if (changed && frameId === 0 && logo !== null &&
            !reduced && !document.hidden) start();
      });
    };
    const resize = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(scheduleResize) : null;
    resize?.observe(canvas);
    // Also handle devicePixelRatio changes and no-ResizeObserver browsers.
    const onResize = scheduleResize;
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    motion?.addEventListener?.("change", onMotion);

    return () => {
      disposed = true;
      pause();
      cancelAnimationFrame(resizeFrameId);
      resize?.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      motion?.removeEventListener?.("change", onMotion);
    };
  }, [onReady]);

  return (
    <canvas ref={canvasRef} aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 block h-full w-full" />
  );
}
