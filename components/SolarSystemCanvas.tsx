"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

import { createAnimationLoop } from "@/lib/animationLoop";
import {
  beginDotTransition,
  updateDotTransition,
  type DotTransition,
} from "@/lib/dotTransition";
import type { ObjectDragSession } from "@/lib/objectInteraction";
import { renderMultiObjectScene } from "@/lib/multiObjectRenderer";
import {
  getPreviewObjectProperties,
  setPreviewObjectProperties,
  type PreviewObjectProperties,
  type PreviewObjectPropertyChanges,
} from "@/lib/objectProperties";
import {
  beginPreviewDrag,
  clientPointToCanvas,
  updatePreviewDrag,
} from "@/lib/previewPointerInteraction";
import { renderSelectionOutline } from "@/lib/selectionOutline";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
  type SolarSystemPreview,
} from "@/lib/solarSystemPreview";
import type { ObjectPosition } from "@/lib/visualObjects";

export interface ObjectPropertyEditCommand {
  readonly revision: number;
  readonly objectId: string;
  readonly changes: PreviewObjectPropertyChanges;
}

interface SolarSystemCanvasProps {
  /** Preserve the T12 Move/Return Earth button behavior. */
  readonly earthPosition: ObjectPosition;
  /** Selection status is optional so existing T12 usages keep working. */
  readonly onSelectionChange?: (objectId: string | null) => void;
  /** Notify the parent when dragging, selecting or scripted movement changes. */
  readonly onPropertiesChange?: (properties: PreviewObjectProperties | null) => void;
  /** A revision-numbered edit avoids losing consecutive changes to one field. */
  readonly propertyEdit?: ObjectPropertyEditCommand | null;
}

interface ActiveDrag {
  readonly pointerId: number;
  readonly session: ObjectDragSession;
}

/**
 * A separate interactive preview canvas. The legacy Shape Morph Demo's
 * DotCanvas and its keyboard/playback behavior remain unchanged.
 */
export default function SolarSystemCanvas({
  earthPosition,
  onSelectionChange,
  onPropertiesChange,
  propertyEdit = null,
}: SolarSystemCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<SolarSystemPreview | null>(null);
  const transitionRef = useRef<DotTransition | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const resizedDuringDragRef = useRef(false);
  const selectedObjectRef = useRef<string | null>(null);
  const earthX = earthPosition.x;
  const earthY = earthPosition.y;

  const pointerPosition = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    return clientPointToCanvas(
      event.clientX,
      event.clientY,
      bounds,
      canvas.width,
      canvas.height
    );
  };

  const endDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;

    dragRef.current = null;
    const canvas = event.currentTarget;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    // Resize may retarget groups while a pointer is held; animate their
    // remaining responsive geometry only after direct manipulation ends.
    if (resizedDuringDragRef.current) {
      resizedDuringDragRef.current = false;
      const preview = previewRef.current;
      if (preview) {
        transitionRef.current = beginDotTransition(
          preview.groups.flatMap((group) => group.dots),
          900,
          performance.now(),
          "ease-in-out"
        );
      }
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    // Ignore secondary contacts and non-primary mouse buttons.
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    if (dragRef.current !== null) return;

    const preview = previewRef.current;
    if (!preview) return;

    const point = pointerPosition(event);
    const session = beginPreviewDrag(
      preview,
      point,
      event.currentTarget.width,
      event.currentTarget.height
    );

    selectedObjectRef.current = session?.objectId ?? null;
    onSelectionChange?.(selectedObjectRef.current);
    onPropertiesChange?.(
      session ? getPreviewObjectProperties(preview, session.objectId) : null
    );
    if (!session) return;

    // Stop a scripted movement at its current interpolated position.
    // Continuing the old transition would overwrite live dragged dots.
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, performance.now());
      transitionRef.current = null;
    }

    resizedDuringDragRef.current = false;
    dragRef.current = { pointerId: event.pointerId, session };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const active = dragRef.current;
    const preview = previewRef.current;
    if (!active || !preview || event.pointerId !== active.pointerId) return;

    // Never allow an in-flight transition to overwrite a manual drag.
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, performance.now());
      transitionRef.current = null;
    }

    const updated = updatePreviewDrag(
      preview,
      active.session,
      pointerPosition(event),
      event.currentTarget.width,
      event.currentTarget.height
    );
    previewRef.current = updated;
    onPropertiesChange?.(
      getPreviewObjectProperties(updated, active.session.objectId)
    );
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    // Include the final pointer coordinates before ending the drag.
    if (dragRef.current?.pointerId === event.pointerId) {
      handlePointerMove(event);
    }
    endDrag(event);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const resize = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const now = performance.now();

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
      if (dragRef.current !== null) {
        transitionRef.current = null;
        resizedDuringDragRef.current = true;
        return;
      }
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
        renderSelectionOutline(
          context,
          preview.scene,
          selectedObjectRef.current,
          canvas.width,
          canvas.height
        );
      }
    );

    loop.start();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      loop.stop();
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
      previewRef.current = null;
      selectedObjectRef.current = null;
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

    // A scripted Earth move supersedes any active pointer drag.
    const active = dragRef.current;
    if (active !== null) {
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
    }

    const now = performance.now();
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
    }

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
    if (selectedObjectRef.current === "earth") {
      onPropertiesChange?.(getPreviewObjectProperties(updated, "earth"));
    }
  }, [earthX, earthY, onPropertiesChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const preview = previewRef.current;
    if (
      propertyEdit === null || !canvas || !preview ||
      selectedObjectRef.current !== propertyEdit.objectId
    ) {
      return;
    }

    // Property editing takes precedence over a pointer drag.
    // Otherwise the next move would overwrite X/Y from the original drag anchor.
    const active = dragRef.current;
    if (active !== null) {
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
    }

    const now = performance.now();
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
      transitionRef.current = null;
    }

    const updated = setPreviewObjectProperties(
      preview,
      propertyEdit.objectId,
      propertyEdit.changes,
      canvas.width,
      canvas.height
    );
    if (updated === preview) return;

    previewRef.current = updated;
    transitionRef.current = beginDotTransition(
      updated.groups.flatMap((group) => group.dots),
      650,
      now,
      "ease-in-out"
    );
    onPropertiesChange?.(
      getPreviewObjectProperties(updated, propertyEdit.objectId)
    );
  }, [propertyEdit, onPropertiesChange]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive Sun and Earth canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      className="absolute inset-0 z-0 block h-full w-full touch-none"
    />
  );
}
