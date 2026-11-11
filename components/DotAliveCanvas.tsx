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
  dotAliveBrandLayout, dotAliveFrameAt, selectDotAliveMaskPoints,
  type DotAlivePhase,
} from "@/lib/dotAliveBranding";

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

/**
 * Rasterize glyphs once per resize to LOCAL mask pixels. Output is ordinary
 * DOT targets: no images, SVG sprites, fonts fetched, or provider requests.
 * The two lines are sampled independently so the small tagline cannot vanish.
 */
function rasterLine(
  width: number, centerY: number, fontPx: number, maxWidth: number,
  text: string, count: number, mobile: boolean,
): Point[] {
  const lineHeight = Math.ceil(Math.max(44, fontPx * 1.75));
  const mask = document.createElement("canvas");
  mask.width = Math.ceil(width);
  mask.height = lineHeight;
  const ctx = mask.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.font = "900 " + fontPx + "px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, mask.width / 2, lineHeight / 2, maxWidth);

  const pixels = ctx.getImageData(0, 0, mask.width, mask.height);
  const candidates: Point[] = [];
  const stride = mobile ? 2 : 3;
  for (let y = 0; y < mask.height; y += stride) {
    for (let x = 0; x < mask.width; x += stride) {
      if (pixels.data[(y * mask.width + x) * 4 + 3] > 125) {
        candidates.push({ x, y: centerY - lineHeight / 2 + y });
      }
    }
  }
  return selectDotAliveMaskPoints(candidates, count);
}

function createBrandTargets(
  width: number, height: number, count: number,
): Point[] | null {
  try {
    const plan = dotAliveBrandLayout(width, height, count);
    const mobile = width < 640;
    const title = rasterLine(
      width, plan.titleCenterY, plan.titleFontPx, plan.titleMaxWidth,
      DOT_ALIVE_BRAND_TITLE, plan.titleParticles, mobile,
    );
    // Spaced glyphs remain distinguishable in the finer subtitle dot mask.
    const tagline = rasterLine(
      width, plan.taglineCenterY, plan.taglineFontPx, plan.taglineMaxWidth,
      DOT_ALIVE_BRAND_TAGLINE.split("").join(" "),
      plan.taglineParticles, mobile,
    );
    if (title.length !== plan.titleParticles ||
        tagline.length !== plan.taglineParticles) return null;
    return [...title, ...tagline];
  } catch {
    // Canvas allocation, getImageData, and font rendering can fail.
    // Leave a plain DOM fallback visible instead of a half-formed brand.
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
    const x = dot.x + (isSchool && !quiet
      ? Math.sin(elapsed / 1450 + fish.fish * 1.9) * 5 : 0);
    const y = dot.y + (isSchool && !quiet
      ? Math.sin(elapsed / 2200 + fish.fish * 2.6) * 3 : 0);

    ctx.globalAlpha = quiet ? 0.72 : (fish.part === "eye" ? 1 : 0.91);
    ctx.fillStyle = brand || phase === "gather" || phase === "reform"
      ? ["#66dfff", "#a8acff", "#d087ff", "#ffbb78"][i % 4]
      : palette[index];
    ctx.beginPath();
    ctx.arc(x, y, dot.radius, 0, Math.PI * 2);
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
    let logo: Point[] | null = null;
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
      drawParticleSchool(ctx, dots, school, elapsed, phase, quietRef.current);
    };

    const place = (targets: readonly Point[]) => {
      setTargets(dots, targets);
      for (let i = 0; i < dots.length; i++) {
        dots[i].x = targets[i].x;
        dots[i].y = targets[i].y;
      }
      transition = null;
    };

    const rebuild = () => {
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      school = createDotAliveSchoolTargets(
        dotAliveParticleBudget(width, height), width, height,
      );
      logo = createBrandTargets(width, height, school.length);
      dots = createDots(school.length, width, height);
      for (let i = 0; i < dots.length; i++) {
        dots[i].radius = width < 640
          ? 1.20 + (i % 3) * 0.35 : 1.30 + (i % 4) * 0.38;
        dots[i].opacity = 0.9;
      }

      phase = reduced && logo ? "brand" : "school";
      place(phase === "brand" && logo ? logo : school);
      elapsed = 0;
      lastFrame = 0;
      paint();
      // If either text mask failed, the visual DOM fallback remains shown.
      if (!disposed) onReady?.(logo !== null);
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
        if (transition && updateDotTransition(transition, elapsed)) {
          transition = null;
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
      rebuild();
      start();
    };

    rebuild();
    start();
    const resize = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
        rebuild();
        start();
      }) : null;
    resize?.observe(canvas);
    const onResize = () => {
      if (!resize) {
        rebuild();
        start();
      }
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    motion?.addEventListener?.("change", onMotion);

    return () => {
      disposed = true;
      pause();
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
