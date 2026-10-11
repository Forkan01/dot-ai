"use client";

import { useEffect, useRef } from "react";
import { createDots, type Dot } from "@/lib/dotEngine";
import {
  applySceneShape,
  ScenePlayer,
} from "@/lib/scenePlayer";
import {
  beginDotTransition,
  updateDotTransition,
  type DotTransition,
} from "@/lib/dotTransition";
import { shapeMorphScene } from "@/data/demos";
import { DOT_COUNT } from "@/config/dot";
import { createAnimationLoop } from "@/lib/animationLoop";
import type { PlayerCommand } from "@/components/DotWorkspace";

interface DotCanvasProps {
  onPlaybackChange: (playing: boolean) => void;
  onShapeChange: (index: number) => void;
  onTotalShapesChange: (total: number) => void;
  onRegisterCommand: (
    handler: (command: PlayerCommand) => void
  ) => void;
}

export default function DotCanvas({
  onPlaybackChange,
  onShapeChange,
  onTotalShapesChange,
  onRegisterCommand,
}: DotCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const callbacksRef = useRef({
    onPlaybackChange,
    onShapeChange,
    onTotalShapesChange,
    onRegisterCommand,
  });

  useEffect(() => {
    callbacksRef.current = {
      onPlaybackChange,
      onShapeChange,
      onTotalShapesChange,
      onRegisterCommand,
    };
  }, [onPlaybackChange, onShapeChange, onTotalShapesChange, onRegisterCommand]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const player = new ScenePlayer(shapeMorphScene);
    callbacksRef.current.onTotalShapesChange(player.total());
    let dots: Dot[] = [];
    let activeTransition: DotTransition | null = null;

    // Capture the current position before changing targets, so manual
    // navigation and resizing can smoothly interrupt an ongoing morph.
    const transitionToShape = (index: number) => {
      const now = performance.now();

      if (activeTransition !== null) {
        updateDotTransition(activeTransition, now);
      }

      applySceneShape(
        dots,
        shapeMorphScene,
        index,
        canvas.width,
        canvas.height
      );

      activeTransition = beginDotTransition(
        dots,
        shapeMorphScene.duration,
        now,
        "ease-in-out"
      );
    };

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      if (dots.length === 0) {
        dots = createDots(
          DOT_COUNT,
          canvas.width,
          canvas.height
        );
      }

      transitionToShape(player.getCurrentShapeIndex());
    };

    const drawDots = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const dot of dots) {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.globalAlpha = dot.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    const animationLoop = createAnimationLoop(
      () => {
        if (
          activeTransition !== null &&
          updateDotTransition(activeTransition, performance.now())
        ) {
          activeTransition = null;
        }
      },
      drawDots
    );

    const showShape = (index: number) => {
      transitionToShape(index);
      callbacksRef.current.onShapeChange(index);
    };

    const handleCommand = (command: PlayerCommand) => {
      switch (command.type) {
        case "play":
          player.play(showShape);
          callbacksRef.current.onPlaybackChange(true);
          break;

        case "pause":
          player.pause();
          callbacksRef.current.onPlaybackChange(false);
          break;

        case "first":
          player.goToFirst();
          showShape(player.getCurrentShapeIndex());

          if (player.isPlaying()) {
            player.pause();
            player.play(showShape);
          }
          callbacksRef.current.onPlaybackChange(player.isPlaying());
          break;

        case "previous":
          player.previous();
          showShape(player.getCurrentShapeIndex());

          if (player.isPlaying()) {
            player.pause();
            player.play(showShape);
          }
          callbacksRef.current.onPlaybackChange(player.isPlaying());
          break;

        case "next":
          player.next();
          showShape(player.getCurrentShapeIndex());

          if (player.isPlaying()) {
            player.pause();
            player.play(showShape);
          }
          callbacksRef.current.onPlaybackChange(player.isPlaying());
          break;

        case "last":
          player.goToLast();
          showShape(player.getCurrentShapeIndex());

          if (player.isPlaying()) {
            player.pause();
            player.play(showShape);
          }
          callbacksRef.current.onPlaybackChange(player.isPlaying());
          break;
      }
    };

    resizeCanvas();
    animationLoop.start();

    player.start(showShape);
    callbacksRef.current.onPlaybackChange(true);
    callbacksRef.current.onRegisterCommand(handleCommand);

    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      animationLoop.stop();
      player.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 block h-full w-full"
    />
  );
}