"use client";

import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import InfographicOverlay from "@/components/InfographicOverlay";
import {
  createInfographicLiveFrame,
  DOT_INFOGRAPHIC_DEMO_DURATION_MS,
} from "@/lib/infographicLiveDemo";
import { renderMultiObjectScene } from "@/lib/multiObjectRenderer";
import { renderInfographicPresentation } from "@/lib/infographicPresentation";

const INITIAL_VIEWPORT = { width: 800, height: 600 };

/**
 * T24-D — an opt-in explanation demonstrating a common source of truth for
 * animated DOT particles, relationship geometry and accessible semantic text.
 * It is intentionally read-only and never calls AI or accesses scene storage.
 */
export default function InfographicLivePreview(): JSX.Element {
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const relationshipCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const [timeMs, setTimeMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewport, setViewport] = useState(INITIAL_VIEWPORT);

  // Keep server markup and first client render identical for hydration.
  // Subsequent browser resizing updates BOTH rendering layers together.
  useEffect(() => {
    const resize = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      setViewport((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height }
      );
    };
    const firstFrame = requestAnimationFrame(resize);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(firstFrame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const frame = useMemo(
    () => createInfographicLiveFrame(timeMs, viewport.width, viewport.height),
    [timeMs, viewport]
  );

  // Frame presentation and particle geometry are derived from this SAME
  // sampled frame. Clear only the dedicated relationship canvas.
  useEffect(() => {
    const dots = particleCanvasRef.current;
    const relationships = relationshipCanvasRef.current;
    if (!dots || !relationships) return;
    dots.width = frame.presentation.width;
    dots.height = frame.presentation.height;
    relationships.width = frame.presentation.width;
    relationships.height = frame.presentation.height;
    const dotContext = dots.getContext("2d");
    const relationshipContext = relationships.getContext("2d");
    if (!dotContext || !relationshipContext) return;

    renderMultiObjectScene(
      dotContext, frame.scene, frame.groups,
      frame.presentation.width, frame.presentation.height,
      { objectColors: { sun: "#FBBF24", earth: "#60A5FA" } }
    );
    relationshipContext.clearRect(
      0, 0, frame.presentation.width, frame.presentation.height
    );
    renderInfographicPresentation(relationshipContext, frame.presentation, {
      linkStroke: "#9DB4D7", panelFill: "#26344A", opacity: 0.8,
    });
  }, [frame]);

  // A single requestAnimationFrame loop owns playback. Seeking, pausing,
  // switching preview modes or unmounting cancels it deterministically.
  useEffect(() => {
    if (!playing) return;
    let animationFrame = 0;
    let lastFrameTime: number | null = null;
    const advance = (now: number) => {
      if (lastFrameTime === null) lastFrameTime = now;
      const delta = Math.max(0, now - lastFrameTime);
      lastFrameTime = now;
      const next = Math.min(
        DOT_INFOGRAPHIC_DEMO_DURATION_MS, timeRef.current + delta
      );
      timeRef.current = next;
      setTimeMs(next);
      if (next >= DOT_INFOGRAPHIC_DEMO_DURATION_MS) {
        setPlaying(false);
        return;
      }
      animationFrame = requestAnimationFrame(advance);
    };
    animationFrame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(animationFrame);
  }, [playing]);

  const playOrPause = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (timeRef.current >= DOT_INFOGRAPHIC_DEMO_DURATION_MS) {
      timeRef.current = 0;
      setTimeMs(0);
    }
    setPlaying(true);
  };

  const reset = () => {
    setPlaying(false);
    timeRef.current = 0;
    setTimeMs(0);
  };

  const seek = (value: number) => {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(
      value, DOT_INFOGRAPHIC_DEMO_DURATION_MS
    ));
    setPlaying(false);
    timeRef.current = next;
    setTimeMs(next);
  };

  return (
    <section aria-label="Live DOT infographic demonstration"
      className="absolute inset-0 overflow-hidden bg-black text-white">
      <canvas ref={particleCanvasRef}
        aria-label="DOT infographic particle canvas"
        className="pointer-events-none absolute inset-0 z-0 block h-full w-full" />
      <canvas ref={relationshipCanvasRef}
        aria-label="DOT infographic relationship canvas"
        className="pointer-events-none absolute inset-0 z-[1] block h-full w-full" />
      <div className="pointer-events-none absolute inset-0 z-[2]">
        <InfographicOverlay presentation={frame.presentation} />
      </div>

      <div className="absolute bottom-6 left-1/2 z-10 w-[min(94vw,580px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-black/85 p-4 shadow-xl backdrop-blur-md">
        <h1 className="text-lg font-semibold">DOT AI — Infographic Demo</h1>
        <p className="mt-1 text-xs text-white/70">
          DOT particles and their explanations share one keyframe timeline.
          This is not an orbital physics simulation.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <button type="button"
            aria-label={playing
              ? "Pause infographic animation" : "Play infographic animation"}
            onClick={playOrPause}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500">
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" aria-label="Reset infographic animation"
            onClick={reset}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">
            Reset
          </button>
          <label className="min-w-0 flex flex-1 items-center gap-2 text-xs text-white/70">
            Timeline
            <input type="range" aria-label="Seek infographic timeline"
              min={0} max={DOT_INFOGRAPHIC_DEMO_DURATION_MS} step={50}
              value={Math.round(timeMs)}
              onChange={(event) => seek(Number(event.currentTarget.value))}
              className="min-w-0 flex-1 accent-blue-500" />
          </label>
          <output className="w-12 text-right text-xs tabular-nums text-white/70">
            {(timeMs / 1000).toFixed(1)}s
          </output>
        </div>
      </div>
    </section>
  );
}
