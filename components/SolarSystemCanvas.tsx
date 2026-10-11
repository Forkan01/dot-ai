"use client";

import { useEffect, useRef } from "react";

import { createAnimationLoop } from "@/lib/animationLoop";
import {
  beginDotTransition,
  updateDotTransition,
  type DotTransition,
} from "@/lib/dotTransition";
import { renderMultiObjectScene } from "@/lib/multiObjectRenderer";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
  type SolarSystemPreview,
} from "@/lib/solarSystemPreview";
import type { ObjectPosition } from "@/lib/visualObjects";

interface SolarSystemCanvasProps {
  /** Earth follows normalized canvas coordinates; Sun stays independent. */
  readonly earthPosition: ObjectPosition;
}

/**
 * Dedicated multi-object preview canvas. The existing DotCanvas stays
 * unmodified and is mounted only for the legacy Shape Morph Demo.
 */
export default function SolarSystemCanvas({
  earthPosition,
}: SolarSystemCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<SolarSystemPreview | null>(null);
  const transitionRef = useRef<DotTransition | null>(null);
  const earthX = earthPosition.x;
  const earthY = earthPosition.y;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const resize = () => {
      // A canvas may never have zero-sized geometry.
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const now = performance.now();

      // Preserve the current animated state before retargeting for resize.
      if (transitionRef.current !== null) {
        updateDotTransition(transitionRef.current, now);
      }

      canvas.width = width;
      canvas.height = height;

      if (previewRef.current === null) {
        previewRef.current = createSolarSystemPreview(width, height);
        return;
      }

      resizeSolarSystemPreview(previewRef.current, width, height);
      transitionRef.current = beginDotTransition(
        previewRef.current.groups.flatMap((group) => group.dots),
        900,
        now,
        "ease-in-out"
      );
    };

    resize();

    const loop = createAnimationLoop(
      () => {
        if (
          transitionRef.current !== null &&
          updateDotTransition(transitionRef.current, performance.now())
        ) {
          transitionRef.current = null;
        }
      },
      () => {
        const preview = previewRef.current;
        if (!preview) return;

        renderMultiObjectScene(
          context,
          preview.scene,
          preview.groups,
          canvas.width,
          canvas.height,
          {
            objectColors: {
              sun: "#FBBF24",
              earth: "#60A5FA",
            },
          }
        );
      }
    );

    loop.start();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      loop.stop();
      transitionRef.current = null;
      previewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const preview = previewRef.current;
    const canvas = canvasRef.current;
    if (!preview || !canvas) return;

    const earth = preview.scene.objects.find((object) => object.id === "earth");
    if (
      earth &&
      earth.position.x === earthX &&
      earth.position.y === earthY
    ) {
      return;
    }

    const now = performance.now();

    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
    }

    // Retarget Earth only. Both dot groups preserve live positions and IDs.
    const updated = movePreviewEarth(
      preview,
      { x: earthX, y: earthY },
      canvas.width,
      canvas.height
    );
    previewRef.current = updated;

    transitionRef.current = beginDotTransition(
      updated.groups.flatMap((group) => group.dots),
      1200,
      now,
      "ease-in-out"
    );
  }, [earthX, earthY]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 block h-full w-full"
    />
  );
}
