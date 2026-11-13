"use client";

import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import { createDots, setTargets, type Dot } from "@/lib/dotEngine";
import {
  beginDotTransition, updateDotTransition, type DotTransition,
} from "@/lib/dotTransition";
import {
  compileDotAnimatedAnswer,
  sampleDotAnimatedAnswerFrame, dotAnswerObjectOpacity,
  type DotAnswerCompiledScene, type DotAnswerFrame,
} from "@/lib/dotAnimatedAnswerCompiler";
import type { DotAnimatedAnswerPlanV1 } from "@/lib/dotAnimatedAnswerTypes";

export interface DotAnimatedAnswerSessionProps {
  readonly plan: DotAnimatedAnswerPlanV1;
  readonly onClose: () => void;
}

const W = 480, H = 360;

function paint(
  ctx: CanvasRenderingContext2D,
  scene: DotAnswerCompiledScene,
  dots: readonly Dot[],
  frame: DotAnswerFrame,
  width: number, height: number,
  reduced: boolean,
): void {
  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#031021");
  bg.addColorStop(.55, "#08263a");
  bg.addColorStop(1, "#041a24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / W, height / H);
  ctx.save();
  ctx.translate((width - W * scale) / 2, (height - H * scale) / 2);
  ctx.scale(scale, scale);

  // Atmospheric lighting stays entirely behind semantic DOT objects.
  const solarGlow = ctx.createRadialGradient(89, 77, 8, 89, 77, 132);
  solarGlow.addColorStop(0, "rgba(255,196,96,.15)");
  solarGlow.addColorStop(.32, "rgba(255,196,96,.055)");
  solarGlow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = solarGlow;
  ctx.fillRect(0, 0, W, H);
  const ground = ctx.createLinearGradient(0, 288, 0, H);
  ground.addColorStop(0, "rgba(56,74,57,0)");
  ground.addColorStop(.24, "rgba(60,78,62,.24)");
  ground.addColorStop(1, "rgba(67,57,51,.38)");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 288, W, H - 288);

  const clock = reduced ? 0 : frame.elapsedMs;
  for (let i = 0; i < scene.points.length; i++) {
    const point = scene.points[i];
    const dot = dots[i];
    const visibility = dotAnswerObjectOpacity(
      scene.plan, point.objectId, frame.elapsedMs,
    );
    if (visibility < .001) continue;
    const growth = point.motion === "sway"
      ? Math.max(0, (299 - point.y) / 180)
      : 0;
    const sway = reduced ? 0 :
      point.motion === "sway"
        ? Math.sin(clock / 1150 + point.y / 72) * growth * 3.1
        : point.motion === "glow"
          ? Math.sin(clock / 900 + point.x / 50) * .55
          : 0;
    const ySway = !reduced && point.motion === "sway"
      ? Math.sin(clock / 1580 + point.x / 44) * growth * .9 : 0;
    const alpha = visibility * (point.role === "fill" ? .44 :
      point.role === "detail" ? .65 : .95);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = point.color;
    ctx.beginPath();
    ctx.arc(dot.x + sway, dot.y + ySway, point.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // All moving particles are sampled from named, validated causal actions:
  // light -> leaves, water -> leaf, CO2 -> leaf, synthesis, oxygen release.
  for (const q of frame.particles) {
    ctx.globalAlpha = q.opacity * .18;
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.radius * 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = q.opacity;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * Real DOT-native, single-canvas animated answer.
 * Curated offline plan only in C8B; not a Gemini generation or SVG slideshow.
 * Reuses actual DOT particle targets and the DOT transition clock.
 */
export default function DotAnimatedAnswerSession({
  plan, onClose,
}: DotAnimatedAnswerSessionProps): JSX.Element {
  const scene = useMemo(() => compileDotAnimatedAnswer(plan), [plan]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stillStep, setStillStep] = useState(0);
  const [caption, setCaption] = useState(plan.answer);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReducedMotion(mq.matches);
    change();
    mq.addEventListener?.("change", change);
    return () => mq.removeEventListener?.("change", change);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // The aquarium uses the same createDots/setTargets/transition primitives.
    // Fix initial positions deterministically so replays are reproducible.
    const dots = createDots(scene.points.length, W, H);
    dots.forEach((dot, i) => {
      const q = scene.points[i];
      const a = i * 2.3999632297;
      const r = 20 + (i % 45) * 1.12;
      dot.x = 244 + Math.cos(a) * r;
      dot.y = 178 + Math.sin(a) * r * .62;
      dot.targetX = q.x;
      dot.targetY = q.y;
    });
    // DOT compiler deliberately returns immutable semantic targets. The
    // existing DOT engine accepts a mutable array type, so pass a detached
    // plain-coordinate array without weakening the compiler's read-only API.
    setTargets(dots, scene.points.map(({ x, y }) => ({ x, y })));
    const transition: DotTransition = beginDotTransition(
      dots, 1400, 0, "ease-in-out",
    );
    let width = 1, height = 1;
    let raf = 0;
    let lastTime = 0;
    let elapsed = 0;
    let lastCaption = "";
    let lastAction: string | null = null;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width < 1 || bounds.height < 1) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (ms: number, reduced: boolean) => {
      if (reduced) {
        // A still frame shows the actual finished objects, never a morph.
        updateDotTransition(transition, 1400);
      } else {
        updateDotTransition(transition, Math.min(ms, 1400));
      }
      const frame = sampleDotAnimatedAnswerFrame(scene, ms);
      paint(ctx, scene, dots, frame, width, height, reduced);
      if (frame.caption !== lastCaption) {
        lastCaption = frame.caption;
        setCaption(frame.caption);
      }
      if (frame.actionId !== lastAction) {
        lastAction = frame.actionId;
        setActive(frame.actionId);
      }
    };
    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      const stage = reducedMotion
        ? scene.plan.actions[stillStep].startMs +
          scene.plan.actions[stillStep].durationMs * .52
        : elapsed;
      draw(stage, reducedMotion);
    });
    resizeObserver.observe(canvas);

    if (reducedMotion) {
      const stage = scene.plan.actions[stillStep].startMs +
        scene.plan.actions[stillStep].durationMs * .52;
      draw(stage, true);
    } else {
      const frame = (now: number) => {
        if (!lastTime) lastTime = now;
        const dt = Math.max(0, Math.min(50, now - lastTime));
        lastTime = now;
        if (!document.hidden && !pausedRef.current) {
          elapsed = (elapsed + dt) % scene.plan.durationMs;
          draw(elapsed, false);
        }
        raf = window.requestAnimationFrame(frame);
      };
      raf = window.requestAnimationFrame(frame);
    }
    const visibility = () => { lastTime = 0; };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [scene, replayKey, reducedMotion, stillStep]);

  return (
    <main aria-label="DOT animated answer"
      data-dot-animated-answer={plan.id}
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#031021] text-white">
      <canvas ref={canvasRef}
        aria-label={"DOT particle animation of " + plan.question}
        role="img"
        className="absolute inset-x-0 top-[76px] block h-[calc(100%_-_252px)] w-full sm:top-[84px] sm:h-[calc(100%_-_276px)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#031021]/85 to-transparent"/>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#031021]/85 to-transparent"/>

      <header className="pointer-events-none absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          aria-label="Return to DOT Alive aquarium"
          className="pointer-events-auto rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold backdrop-blur-md transition hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-300">
          ← Aquarium
        </button>
        <p className="max-w-[55vw] pt-2 text-right text-[10px] font-semibold uppercase tracking-[.15em] text-cyan-100/75 sm:text-xs">
          DOT · Animated Answer <span className="hidden sm:inline">· Offline Preview</span>
        </p>
      </header>

      <section aria-label="Animated answer narration"
        className="pointer-events-none absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-[760px] sm:bottom-[4%]">
        <h1 className="mb-3 text-center text-lg font-bold leading-snug drop-shadow-lg sm:text-2xl">
          {plan.question}
        </h1>
        <div className="pointer-events-auto rounded-2xl border border-cyan-200/20 bg-[#092438]/80 p-3 text-center shadow-xl backdrop-blur-md sm:p-4">
          <p aria-live="polite" role="status" className="min-h-10 text-sm leading-5 text-slate-100 sm:min-h-6 sm:text-base">
            {caption}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {reducedMotion ? (
              <>
                <button type="button" onClick={() => setStillStep(q => Math.max(0, q - 1))}
                  disabled={stillStep === 0}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold disabled:opacity-35">
                  Previous
                </button>
                <span className="px-2 text-xs text-cyan-200">
                  Still {stillStep + 1} / {scene.plan.actions.length}
                </span>
                <button type="button" onClick={() => setStillStep(q => Math.min(scene.plan.actions.length - 1, q + 1))}
                  disabled={stillStep === scene.plan.actions.length - 1}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold disabled:opacity-35">
                  Next
                </button>
              </>
            ) : (
              <>
                <button type="button"
                  onClick={() => {
                    const next = !pausedRef.current;
                    pausedRef.current = next;
                    setPaused(next);
                  }}
                  aria-label={paused ? "Play DOT animation" : "Pause DOT animation"}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/10">
                  {paused ? "▶ Play" : "Ⅱ Pause"}
                </button>
                <button type="button" onClick={() => {
                  pausedRef.current = false;
                  setPaused(false);
                  setReplayKey(v => v + 1);
                }}
                  aria-label="Replay DOT animation"
                  className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/10">
                  ↻ Replay
                </button>
                <span aria-hidden="true" className="ml-1 flex gap-1.5">
                  {scene.plan.actions.map(action =>
                    <i key={action.id} className={"h-1.5 w-1.5 rounded-full " +
                      (active === action.id ? "bg-cyan-300" : "bg-cyan-200/25")} />)}
                </span>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
