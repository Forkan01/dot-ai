"use client";

import { useCallback, useState } from "react";
import DotCanvas from "@/components/DotCanvas";

export type PlayerCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "first" }
  | { type: "previous" }
  | { type: "next" }
  | { type: "last" };

export default function DotWorkspace() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const totalShapes = 4;

  const [sendCommand, setSendCommand] =
    useState<((command: PlayerCommand) => void) | null>(null);

  const handlePlaybackChange = useCallback((playing: boolean) => {
    setIsPlaying(playing);
  }, []);

  const handleShapeChange = useCallback((index: number) => {
    setCurrentIndex(index);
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

  const command = (type: PlayerCommand["type"]) => {
    sendCommand?.({ type });
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <DotCanvas
        onPlaybackChange={handlePlaybackChange}
        onShapeChange={handleShapeChange}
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

          <span className="text-sm text-white/70">
            {currentIndex + 1} / {totalShapes}
          </span>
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
            onClick={() => command("first")}
            className="rounded-lg px-3 py-2 hover:bg-white/10"
          >
            |&lt;
          </button>

          <button
            type="button"
            aria-label="Previous shape"
            onClick={() => command("previous")}
            className="rounded-lg px-3 py-2 hover:bg-white/10"
          >
            &lt;
          </button>

          <button
            type="button"
            onClick={() => command(isPlaying ? "pause" : "play")}
            className="min-w-24 rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500"
          >
            {isPlaying ? "Pause" : "Play"}
          </button>

          <button
            type="button"
            aria-label="Next shape"
            onClick={() => command("next")}
            className="rounded-lg px-3 py-2 hover:bg-white/10"
          >
            &gt;
          </button>

          <button
            type="button"
            aria-label="Last shape"
            onClick={() => command("last")}
            className="rounded-lg px-3 py-2 hover:bg-white/10"
          >
            &gt;|
          </button>
        </div>
      </section>
    </main>
  );
}