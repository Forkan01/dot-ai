"use client";

import { useEffect, useRef } from "react";
import { createDots, setTargets, type Dot } from "@/lib/dotEngine";
import { beginDotTransition, updateDotTransition, type DotTransition } from "@/lib/dotTransition";
import {
  createDotAliveSchoolTargets, dotAliveFishLayout, dotAliveParticleBudget,
  DOT_ALIVE_TIMELINE, type AlivePoint, type AliveFish,
} from "@/lib/dotAliveScene";
import { dotAliveSwimOffset, dotAliveSwimEnvelope } from "@/lib/dotAliveFishMotion";
import { dotAliveFishLightStyle, dotAliveFishAura, type DotAliveFishLightStyle } from "@/lib/dotAliveFishLighting";
import { dotAliveCruiseOffset } from "@/lib/dotAliveCruisePaths";
import { createDotAliveWakePoints } from "@/lib/dotAliveFishWakes";
import {
  createDotAliveAmbientSchool, dotAliveAmbientMotion,
  type DotAliveAmbientPoint,
} from "@/lib/dotAliveAmbientSchool";
import {
  makeDotAliveOceanBackdrop, renderDotAliveOcean,
} from "@/lib/dotAliveOceanArt";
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
import {
  dotAliveMorphAppearance, blendDotAliveHex, applyDotAliveVisibleHandoff,
} from "@/lib/dotAliveMorphContinuity";
import {
  createDotAliveSignatureWhale, type DotAliveWhalePlan,
} from "@/lib/dotAliveSignatureWhale";
import { renderDotAliveSignatureWhale } from "@/lib/dotAliveSignatureWhaleCanvas";
import {
  createDotAliveJellyfish, type DotAliveJellyPlan,
} from "@/lib/dotAliveJellyfish";
import { renderDotAliveJellyfish } from "@/lib/dotAliveJellyfishCanvas";
import {
  createDotAliveLivingWater, renderDotAliveLivingWater,
  type DotAliveWaterField,
} from "@/lib/dotAliveLivingWater";

interface DotAliveCanvasProps {
  readonly quiet?: boolean;
  /** True only after both DOT title and tagline targets are paintable. */
  readonly onReady?: (ready: boolean) => void;
}

const TITLE_DOT_COLORS = ["#66e9ff", "#9cbcff", "#d98dff", "#ffbf86"] as const;
const TAGLINE_DOT_COLORS = ["#ecfcff", "#e4f7ff", "#c9e9ff", "#f1deff"] as const;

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

/**
 * Distant fish are also native DOT points, rendered behind the four
 * foreground morphing creatures. No GIF, texture, external image or video.
 */
function drawDotAliveAmbientSchool(
  ctx: CanvasRenderingContext2D,
  dots: readonly Dot[],
  targets: readonly DotAliveAmbientPoint[],
  elapsed: number,
  phase: DotAlivePhase,
  reduced: boolean,
): void {
  if (reduced) return;
  const baseAlpha = phase === "school" ? 0.48 :
    phase === "brand" ? 0.085 : 0.17;
  let currentGroup = -1;
  let currentFish = -1;
  let shift = { x: 0, y: 0 };
  for (let i = 0; i < dots.length; i++) {
    const point = targets[i];
    if (point.group !== currentGroup || point.fish !== currentFish) {
      currentGroup = point.group;
      currentFish = point.fish;
      shift = dotAliveAmbientMotion(point, elapsed);
    }
    ctx.globalAlpha = baseAlpha * point.depth;
    ctx.fillStyle = point.part === "eye" ? "#ebfbff" :
      point.group === 0 ? "#70dafa" : "#aaa5fa";
    ctx.beginPath();
    ctx.arc(dots[i].x + shift.x, dots[i].y + shift.y,
      point.part === "eye" ? 1.26 : 0.94, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawParticleSchool(
  ctx: CanvasRenderingContext2D,
  dots: readonly Dot[], school: readonly AlivePoint[],
  fishes: readonly AliveFish[],
  fishLighting: readonly DotAliveFishLightStyle[],
  width: number, height: number,
  brandTargets: readonly BrandPoint[] | null,
  elapsed: number, phase: DotAlivePhase, swimEnergy: number,
  lastPaintedSchoolPose: Float64Array,
): void {
  const brand = phase === "brand";
  const isSchool = phase === "school";
  const appearance = dotAliveMorphAppearance(
    phase, dotAliveFrameAt(elapsed).progress,
  );
  const schoolProgress = elapsed % DOT_ALIVE_TIMELINE.totalMs;
  const motionStrength = isSchool
    ? dotAliveSwimEnvelope(schoolProgress, DOT_ALIVE_TIMELINE.schoolMs) * swimEnergy
    : 0;
  const cruise = isSchool && motionStrength > 0
    ? fishes.map((fish, index) =>
      dotAliveCruiseOffset(
        fish, index, schoolProgress, DOT_ALIVE_TIMELINE.schoolMs,
        width, height, swimEnergy,
      ),
    )
    : [];

  // A barely visible translucent light volume unifies body silhouette.
  // It follows the same cruise + shoulder motion as the actual DOT anatomy;
  // the luminous body itself is still made from individual semantic particles.
  if (appearance.auraWeight > 0) {
    for (let i = 0; i < fishes.length; i++) {
      const fish = fishes[i];
      const center: AlivePoint = {
        x: fish.x, y: fish.y, fish: i, part: "body",
      };
      const offset = motionStrength > 0
        ? dotAliveSwimOffset(center, fish, elapsed, motionStrength)
        : { x: 0, y: 0 };
      const drift = cruise[i];
      const aura = dotAliveFishAura(
        fish, i, offset.x + (drift?.x ?? 0),
        offset.y + (drift?.y ?? 0),
      );
      ctx.save();
      const light = ctx.createRadialGradient(
        aura.x, aura.y - aura.radiusY * 0.22, 0,
        aura.x, aura.y, aura.radiusX,
      );
      light.addColorStop(0, aura.color);
      light.addColorStop(0.54, aura.color);
      light.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = aura.alpha * appearance.auraWeight;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(
        aura.x, aura.y, aura.radiusX, aura.radiusY, 0,
        0, Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }
  }

  // Short, low-opacity wake dots render behind the semantic fish body.
  // They are absent during branding and dissolve before gather begins.
  if (isSchool && motionStrength > 0) {
    const wakes = createDotAliveWakePoints(
      fishes, schoolProgress, DOT_ALIVE_TIMELINE.schoolMs,
      width, height, swimEnergy,
    );
    for (const wake of wakes) {
      ctx.globalAlpha = wake.alpha;
      ctx.fillStyle = PALETTES[wake.fish % PALETTES.length][0];
      ctx.beginPath();
      ctx.arc(wake.x, wake.y, wake.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < dots.length; i++) {
    const dot = dots[i];
    const fish = school[i];
    // Only the rendering pose wiggles; underlying DOT targets remain stable
    // and can be morphed without a discontinuity when the school phase ends.
    const offset = isSchool && motionStrength > 0
      ? dotAliveSwimOffset(fish, fishes[fish.fish], elapsed, motionStrength)
      : { x: 0, y: 0 };
    const drift = cruise[fish.fish];
    const x = dot.x + offset.x + (drift?.x ?? 0);
    const y = dot.y + offset.y + (drift?.y ?? 0);
    if (isSchool) {
      lastPaintedSchoolPose[i * 2] = x;
      lastPaintedSchoolPose[i * 2 + 1] = y;
    }

    const tagline = brandTargets?.[i]?.role === "tagline";
    const style = fishLighting[i];
    const brandRadius = tagline ? (width < 640 ? 1.14 : 1.42)
      : (width < 640 ? 1.56 : 1.73);
    const fishRadius = dot.radius * style.radiusScale;
    const fishWeight = appearance.fishWeight;
    const brandWeight = 1 - fishWeight;
    const radius = fishRadius * fishWeight + brandRadius * brandWeight;
    const brandColor = tagline
      ? TAGLINE_DOT_COLORS[i % 4]
      : TITLE_DOT_COLORS[i % 4];
    // Do not drop back to pre-C4 particle styling before the morph. At the
    // first gather frame these are still the exact cinematic fish dots.
    const color = blendDotAliveHex(style.fill, brandColor, brandWeight);
    const brandHalo = tagline && i % 5 === 0 ? 0.15 : 0;
    const fishHalo = style.haloAlpha;
    const halo = fishHalo * fishWeight + brandHalo * brandWeight;
    if (halo > 0) {
      ctx.globalAlpha = halo;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius * (2.6 * fishWeight + 2.2 * brandWeight),
        0, Math.PI * 2);
      ctx.fill();
    }

    const fishAlpha = style.alpha * (0.93 + 0.07 * swimEnergy);
    const brandAlpha = brand ? 0.99 : 0.93;
    ctx.globalAlpha = fishAlpha * fishWeight + brandAlpha * brandWeight;
    ctx.fillStyle = color;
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
    let fishes: readonly AliveFish[] = [];
    let fishLighting: readonly DotAliveFishLightStyle[] = [];
    let ambientDots: Dot[] = [];
    let ambientTargets: DotAliveAmbientPoint[] = [];
    let signatureWhale: DotAliveWhalePlan | null = null;
    let jellyfish: readonly DotAliveJellyPlan[] = [];
    let livingWater: DotAliveWaterField | null = null;
    let backdrop: HTMLCanvasElement | null = null;
    let swimEnergy = 1;
    let lastPaintedSchoolPose = new Float64Array(0);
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
      renderDotAliveOcean(ctx, width, height, elapsed, reduced, backdrop);
      renderDotAliveLivingWater(ctx, livingWater, elapsed, phase, reduced);
      const schoolTime = elapsed % DOT_ALIVE_TIMELINE.totalMs;
      renderDotAliveJellyfish(
        ctx, jellyfish, width, schoolTime, DOT_ALIVE_TIMELINE.schoolMs,
        phase, reduced, swimEnergy,
      );
      renderDotAliveSignatureWhale(
        ctx, signatureWhale, width, schoolTime, DOT_ALIVE_TIMELINE.schoolMs,
        phase, reduced, swimEnergy,
      );
      drawDotAliveAmbientSchool(
        ctx, ambientDots, ambientTargets, elapsed, phase, reduced,
      );
      drawParticleSchool(
        ctx, dots, school, fishes, fishLighting, width, height, logo, elapsed, phase,
        swimEnergy, lastPaintedSchoolPose,
      );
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
      // Static scenery is rasterized once per resize, not every frame.
      backdrop = makeDotAliveOceanBackdrop(width, height);
      livingWater = createDotAliveLivingWater(width, height);
      fishes = dotAliveFishLayout(width, height);
      signatureWhale = width >= 240 && height >= 360
        ? createDotAliveSignatureWhale(width, height)
        : null;
      jellyfish = width >= 240 && height >= 360
        ? createDotAliveJellyfish(width, height)
        : [];
      ambientTargets = createDotAliveAmbientSchool(width, height);
      ambientDots = createDots(ambientTargets.length, width, height);
      setTargets(ambientDots, ambientTargets);
      for (let i = 0; i < ambientDots.length; i++) {
        ambientDots[i].x = ambientTargets[i].x;
        ambientDots[i].y = ambientTargets[i].y;
      }

      school = createDotAliveSchoolTargets(
        dotAliveParticleBudget(width, height), width, height,
      );
      // Fish position and anatomy lighting are immutable until reflow.
      // Cache them once rather than recomputing for every DOT, every frame.
      fishLighting = school.map((fish, i) =>
        dotAliveFishLightStyle(fish, fishes[fish.fish], i),
      );
      lastPaintedSchoolPose = new Float64Array(school.length * 2);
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
      // Quiet typing/menu mode fades motion, rather than instantly snapping
      // fins or tails from one rendered position to another.
      const desired = quietRef.current ? 0 : 1;
      const blend = Math.min(1, dt / (quietRef.current ? 360 : 540));
      swimEnergy += (desired - swimEnergy) * blend;
      elapsed += dt * (quietRef.current ? 0.25 : 1);
      if (logo !== null) {
        const state = dotAliveFrameAt(elapsed);
        if (state.phase !== phase) {
          phase = state.phase;
          if (phase === "gather") {
            // Snapshot already contains the EXACT last painted fish pose,
            // including tail/fin bend, cruise and in-progress resize reflow.
            // Do not insert a canonical/legacy fish frame before morphing.
            applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose);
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
