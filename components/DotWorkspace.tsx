"use client";

import { useCallback, useEffect, useState } from "react";
import DotCanvas from "@/components/DotCanvas";

export type PlayerCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "first" }
  | { type: "previous" }
  | { type: "next" }
  | { type: "last" };

export default function DotWorkspace() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalShapes, setTotalShapes] = useState(0);

  const [sendCommand, setSendCommand] =
    useState<((command: PlayerCommand) => void) | null>(null);

  const handlePlaybackChange = useCallback((playing: boolean) => {
    setIsPlaying(playing);
  }, []);

  const handleShapeChange = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const handleTotalShapesChange = useCallback((total: number) => {
    setTotalShapes(total);
  }, []);

  const handleRegisterCommand = useCallback(
    (handler: (command: PlayerCommand) => void) => {
      setSendCommand(() => handler);
    },
    []
  );

  const progress =
    totalShapes > 0
      ? ((currentIndex + 1) / totalShapes) * 100
      : 0;

  const command = useCallback(
    (type: PlayerCommand["type"]) => {
      sendCommand?.({ type });
    },
    [sendCommand]
  );
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Avoid triggering shortcuts while typing in an input.
      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      switch (event.code) {
        case "Space":
          event.preventDefault();
          command(isPlaying ? "pause" : "play");
          break;

        case "ArrowLeft":
          event.preventDefault();

          if (currentIndex > 0) {
            command("previous");
          }
          break;

        case "ArrowRight":
          event.preventDefault();

          if (currentIndex < totalShapes - 1) {
            command("next");
          }
          break;

        case "Home":
          event.preventDefault();
          command("first");
          break;

        case "End":
          event.preventDefault();
          command("last");
          break;

        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [command, currentIndex, isPlaying, totalShapes]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <DotCanvas
        onPlaybackChange={handlePlaybackChange}
        onShapeChange={handleShapeChange}
        onTotalShapesChange={handleTotalShapesChange}
        onRegisterCommand={handleRegisterCommand}
      />

      <section className="absolute bottom-6 left-1/2 z-10 w-[min(92%,560px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-black/75 p-4 shadow-xl backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">DOT AI</h1>
            <p className="text-sm text-white/60">
              Shape Morph Demo
            </p>
          </div>

          <div className="text-right">
            <p className="text-sm font-medium text-white">
              {["Circle", "Square", "Line", "Triangle"][currentIndex] ??
                "Unknown shape"}
            </p>
            <p className="text-xs text-white/50">
              {totalShapes > 0 ? currentIndex + 1 : 0} / {totalShapes}
            </p>
          </div>
        </div>

        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-blue-500 transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="First shape"
            disabled={currentIndex === 0}
            onClick={() => command("first")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            |&lt;
          </button>

          <button
            type="button"
            aria-label="Previous shape"
            disabled={currentIndex === 0}
            onClick={() => command("previous")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &lt;
          </button>

          <button
            type="button"
            aria-label={isPlaying ? "Pause playback" : "Start playback"}
            onClick={() => command(isPlaying ? "pause" : "play")}
            className="min-w-24 rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500"
          >
            {isPlaying ? "Pause" : "Play"}
          </button>

          <button
            type="button"
            aria-label="Next shape"
            disabled={currentIndex >= totalShapes - 1}
            onClick={() => command("next")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &gt;
          </button>

          <button
            type="button"
            aria-label="Last shape"
            disabled={currentIndex >= totalShapes - 1}
            onClick={() => command("last")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &gt;|
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-white/40">
          Space: Play/Pause · ← →: Navigate · Home/End: First/Last
        </p>
      </section>
    </main>
  );
}