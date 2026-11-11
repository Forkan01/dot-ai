"use client";

import { useEffect, useRef } from "react";
import { createDots, setTargets, updateDots, type Dot } from "@/lib/dotEngine";
import {
  createDotAliveSchoolTargets,
  dotAliveParticleBudget,
  dotAliveFishLayout,
  DOT_ALIVE_TIMELINE,
  type AlivePoint,
} from "@/lib/dotAliveScene";

interface DotAliveCanvasProps {
  readonly quiet?: boolean;
}

const PALETTES = [
  ["#62eaff", "#539aff", "#bc86ff", "#fff7d9"],
  ["#ffba72", "#ff755f", "#be77ff", "#fff2cc"],
  ["#70d9ff", "#458fff", "#f2aaff", "#ffffff"],
  ["#96f4ec", "#53b5f9", "#9b8aff", "#ffffff"],
] as const;

type Stage = "school" | "wordmark";

function stageAt(elapsed: number): Stage {
  const loop = elapsed % DOT_ALIVE_TIMELINE.totalMs;
  return loop < DOT_ALIVE_TIMELINE.schoolMs + DOT_ALIVE_TIMELINE.morphMs +
    DOT_ALIVE_TIMELINE.wordmarkMs ? (
    loop < DOT_ALIVE_TIMELINE.schoolMs ? "school" : "wordmark"
  ) : "school";
}

/** Deterministic DOT positions sampled from a browser-local text mask. */
function wordmarkTargets(
  width: number, height: number, count: number,
): Array<{ x: number; y: number }> {
  const mask = document.createElement("canvas");
  mask.width = Math.max(1, Math.ceil(width));
  mask.height = Math.max(1, Math.ceil(height));
  const ctx = mask.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return Array.from({ length: count }, (_, i) => ({
      x: width * (0.27 + (i % 35) / 70),
      y: height * (0.38 + Math.floor(i / 35) / 160),
    }));
  }
  const size = Math.min(
    width < 640 ? width * 0.18 : width * 0.13,
    height * 0.17, 174,
  );
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 " + Math.max(24, Math.floor(size)) + "px Arial, sans-serif";
  // Constrain title to the usable canvas on narrow phones.
  ctx.fillStyle = "#fff";
  ctx.fillText("DOT AI", width / 2, height * 0.455, width * 0.85);
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height);
  const candidates: Array<{ x: number; y: number }> = [];
  const stride = width < 640 ? 3 : 4;
  for (let y = 0; y < mask.height; y += stride) {
    for (let x = 0; x < mask.width; x += stride) {
      if (pixels.data[(y * mask.width + x) * 4 + 3] > 160) {
        candidates.push({ x, y });
      }
    }
  }
  if (candidates.length === 0) return [];
  return Array.from({ length: count }, (_, i) =>
    candidates[Math.floor(((i + 1) * 0.6180339887498949 % 1) * candidates.length)]
  );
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
  elapsed: number, wordmark: boolean, quiet: boolean,
): void {
  for (let i = 0; i < dots.length; i++) {
    const p = dots[i];
    const fish = school[i];
    const palette = PALETTES[fish.fish % PALETTES.length];
    const paletteIndex = fish.part === "body" ? i % 3 :
      fish.part === "tail" ? 1 : fish.part === "fin" ? 2 : 3;
    const x = p.x + (wordmark ? 0 :
      Math.sin(elapsed / (quiet ? 2800 : 1450) + fish.fish * 1.9) * 5);
    const y = p.y + (wordmark ? 0 :
      Math.sin(elapsed / (quiet ? 3400 : 2200) + fish.fish * 2.6) * 3);
    ctx.globalAlpha = quiet ? 0.68 : (fish.part === "eye" ? 1 : 0.86);
    ctx.fillStyle = wordmark
      ? ["#66dfff", "#9eabff", "#ca83ff", "#ffad79"][i % 4]
      : palette[paletteIndex];
    ctx.beginPath();
    ctx.arc(x, y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Isolated V1 preview canvas. DOM query/menu always remain accessible if
 * Canvas 2D is unavailable. No network, media assets, or provider calls.
 */
export default function DotAliveCanvas({ quiet = false }: DotAliveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const quietRef = useRef(quiet);
  useEffect(() => { quietRef.current = quiet; }, [quiet]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let dots: Dot[] = [];
    let school: AlivePoint[] = [];
    let logo: Array<{ x: number; y: number }> = [];
    let stage: Stage = "school";
    let elapsed = 0;
    let lastFrame = 0;
    let frameId = 0;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = motion?.matches ?? false;

    const paint = () => {
      renderOcean(ctx, width, height, elapsed, reduced);
      drawParticleSchool(ctx, dots, school, elapsed,
        stage === "wordmark" && !reduced, quietRef.current);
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
      logo = wordmarkTargets(width, height, school.length);
      dots = createDots(school.length, width, height);
      // First paint is a fully formed static fish, not scattered loading noise.
      for (let i = 0; i < dots.length; i++) {
        dots[i].x = school[i].x;
        dots[i].y = school[i].y;
        dots[i].radius = width < 640 ? 1.15 + (i % 3) * 0.35 :
          1.25 + (i % 4) * 0.35;
        dots[i].opacity = 0.9;
      }
      setTargets(dots, school);
      stage = "school";
      elapsed = 0;
      lastFrame = 0;
      paint();
    };

    const frame = (timestamp: number) => {
      const dt = lastFrame === 0 ? 16.67 : Math.min(40, timestamp - lastFrame);
      lastFrame = timestamp;
      elapsed += dt * (quietRef.current ? 0.34 : 1);
      const next = stageAt(elapsed);
      if (next !== stage) {
        stage = next;
        setTargets(dots, stage === "wordmark" && logo.length === dots.length
          ? logo : school);
      }
      updateDots(dots, dt);
      paint();
      if (!reduced && !document.hidden)frameId = requestAnimationFrame(frame);
    };

    const pause = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
    };
    const start = () => {
      pause();
      if (!document.hidden && !reduced)frameId = requestAnimationFrame(frame);
      else paint();
    };
    const onVisibility = () => {
      if (document.hidden)pause();
      else start();
    };
    const onMotion = () => {
      reduced = motion?.matches ?? false;
      rebuild();
      start();
    };

    rebuild();
    start();
    const resize = new ResizeObserver(() => {
      rebuild();
      start();
    });
    resize.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    motion?.addEventListener?.("change", onMotion);
    return () => {
      pause();
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion?.removeEventListener?.("change", onMotion);
    };
  }, []);

  return (
    <canvas ref={canvasRef} aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 block h-full w-full" />
  );
}
