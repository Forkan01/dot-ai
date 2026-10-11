"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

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
  hasLocalScene,
  loadSceneFromLocalStorage,
  saveSceneToLocalStorage,
} from "@/lib/sceneLocalStorage";
import {
  deserializeEditableScene,
  serializeEditableScene,
} from "@/lib/sceneSerialization";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  moveEditableObjectToIndex,
  removeEditableObject,
  type EditableScene,
} from "@/lib/sceneEditor";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
  type SolarSystemPreview,
} from "@/lib/solarSystemPreview";
import type { ObjectPosition, VisualObject } from "@/lib/visualObjects";
import type { ShapeType } from "@/lib/dotEngine";

export interface ObjectPropertyEditCommand {
  readonly revision: number;
  readonly objectId: string;
  readonly changes: PreviewObjectPropertyChanges;
}

/** All T15 scene editing actions are serialized by a revision number. */
export type SceneEditorAction =
  | { readonly type: "add"; readonly shape: ShapeType }
  | { readonly type: "delete"; readonly objectId: string }
  | { readonly type: "move"; readonly objectId: string; readonly index: number }
  | { readonly type: "select"; readonly objectId: string };

export type SceneEditorCommand = SceneEditorAction & {
  readonly revision: number;
};

/** Explicit T16 scene persistence actions; never persist automatically. */
export type ScenePersistenceAction =
  | { readonly type: "save" }
  | { readonly type: "open" }
  | { readonly type: "export" }
  | { readonly type: "import"; readonly json: string };

export type ScenePersistenceCommand = ScenePersistenceAction & {
  readonly revision: number;
};

interface SolarSystemCanvasProps {
  /** Preserve the T12 Move/Return Earth button behavior. */
  readonly earthPosition: ObjectPosition;
  /** Selection status is optional so existing T12 usages keep working. */
  readonly onSelectionChange?: (objectId: string | null) => void;
  /** Notify the parent when dragging, selecting or scripted movement changes. */
  readonly onPropertiesChange?: (properties: PreviewObjectProperties | null) => void;
  /** A revision-numbered edit avoids losing consecutive changes to one field. */
  readonly propertyEdit?: ObjectPropertyEditCommand | null;
  /** Scene objects in their current draw order, for the parent layer inspector. */
  readonly onSceneChange?: (objects: readonly VisualObject[]) => void;
  /** Layer and toolbar actions from the workspace, or null before any edit. */
  readonly sceneCommand?: SceneEditorCommand | null;
  /** Separate revision-numbered commands from T15's editing actions. */
  readonly persistenceCommand?: ScenePersistenceCommand | null;
  readonly onPersistenceStatus?: (message: string) => void;
  readonly onSavedSceneChange?: (saved: boolean) => void;
}

interface ActiveDrag {
  readonly pointerId: number;
  readonly session: ObjectDragSession;
}

/** Preserve T15's counters when T12–T14 produce an updated scene. */
function retainEditorCounters(
  current: EditableScene,
  updated: SolarSystemPreview
): EditableScene {
  return {
    ...current,
    scene: updated.scene,
    groups: updated.groups,
  };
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
  onSceneChange,
  sceneCommand = null,
  persistenceCommand = null,
  onPersistenceStatus,
  onSavedSceneChange,
}: SolarSystemCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<EditableScene | null>(null);
  const transitionRef = useRef<DotTransition | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const resizedDuringDragRef = useRef(false);
  const selectedObjectRef = useRef<string | null>(null);
  const earthX = earthPosition.x;
  const earthY = earthPosition.y;

  const publishSelection = useCallback((
    objectId: string | null,
    scene: EditableScene
  ) => {
    selectedObjectRef.current = objectId;
    onSelectionChange?.(objectId);
    onPropertiesChange?.(
      objectId === null ? null : getPreviewObjectProperties(scene, objectId)
    );
  }, [onSelectionChange, onPropertiesChange]);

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

    publishSelection(session?.objectId ?? null, preview);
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
    previewRef.current = retainEditorCounters(preview, updated);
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
        previewRef.current = createEditableSceneFromPreview(
          createSolarSystemPreview(width, height)
        );
        onSceneChange?.(previewRef.current.scene.objects);
        try {
          onSavedSceneChange?.(hasLocalScene(window.localStorage));
        } catch {
          onSavedSceneChange?.(false);
          onPersistenceStatus?.("Browser storage is unavailable. JSON files still work.");
        }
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
  }, [onSceneChange, onSavedSceneChange, onPersistenceStatus]);

  useEffect(() => {
    const preview = previewRef.current;
    const canvas = canvasRef.current;
    if (!preview || !canvas) return;

    const earth = preview.scene.objects.find((object) => object.id === "earth");
    if (!earth || (
      earth.position.x === earthX &&
      earth.position.y === earthY
    )) {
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
    previewRef.current = retainEditorCounters(preview, updated);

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

    previewRef.current = retainEditorCounters(preview, updated);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (sceneCommand === null || !canvas || !editor) return;

    const now = performance.now();
    // A deletion must stop animating the removed object's orphaned dots.
    // Addition, reordering, and list selection must not interrupt any
    // existing property or scripted movement of the remaining objects.
    if (sceneCommand.type === "delete" && transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
      transitionRef.current = null;
    }

    // A toolbar action should never allow a captured drag to continue moving
    // an object using a now-stale scene or layer position.
    if (dragRef.current !== null) {
      const { pointerId } = dragRef.current;
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    }

    let updated = editor;
    let nextSelection = selectedObjectRef.current;

    switch (sceneCommand.type) {
      case "add": {
        updated = addEditableObject(
          editor,
          { shape: sceneCommand.shape },
          canvas.width,
          canvas.height
        );
        nextSelection = updated.scene.objects[updated.scene.objects.length - 1].id;
        break;
      }
      case "delete": {
        updated = removeEditableObject(editor, sceneCommand.objectId);
        if (nextSelection === sceneCommand.objectId) nextSelection = null;
        break;
      }
      case "move": {
        updated = moveEditableObjectToIndex(
          editor,
          sceneCommand.objectId,
          sceneCommand.index
        );
        break;
      }
      case "select": {
        if (!editor.scene.objects.some(
          (object) => object.id === sceneCommand.objectId
        )) {
          return;
        }
        nextSelection = sceneCommand.objectId;
        break;
      }
    }

    previewRef.current = updated;
    if (updated !== editor) {
      onSceneChange?.(updated.scene.objects);
    }

    if (nextSelection !== selectedObjectRef.current) {
      publishSelection(nextSelection, updated);
    } else if (nextSelection !== null) {
      onPropertiesChange?.(
        getPreviewObjectProperties(updated, nextSelection)
      );
    }

    if (sceneCommand.type === "delete") {
      // Resume any remaining in-flight target positions after deletion,
      // preserving the surviving dots' live positions and IDs.
      transitionRef.current = beginDotTransition(
        updated.groups.flatMap((group) => group.dots),
        650,
        now,
        "ease-in-out"
      );
    }
  }, [sceneCommand, onSceneChange, onPropertiesChange, publishSelection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const current = previewRef.current;
    if (persistenceCommand === null || !canvas || !current) return;

    const width = canvas.width;
    const height = canvas.height;

    /** Replace the full canvas scene only after successful validation. */
    const replaceScene = (next: EditableScene) => {
      const active = dragRef.current;
      if (active !== null && canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
      previewRef.current = next;
      onSceneChange?.(next.scene.objects);
      publishSelection(null, next);
    };

    try {
      switch (persistenceCommand.type) {
        case "save": {
          const json = serializeEditableScene(current, width, height);
          saveSceneToLocalStorage(window.localStorage, json, width, height);
          onSavedSceneChange?.(true);
          onPersistenceStatus?.("Scene saved in this browser.");
          break;
        }
        case "open": {
          const restored = loadSceneFromLocalStorage(
            window.localStorage, width, height
          );
          if (restored === null) {
            onSavedSceneChange?.(false);
            onPersistenceStatus?.("No saved scene found in this browser.");
            return;
          }
          replaceScene(restored);
          onSavedSceneChange?.(true);
          onPersistenceStatus?.("Saved scene opened.");
          break;
        }
        case "export": {
          const json = serializeEditableScene(current, width, height);
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          try {
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = "dot-scene.json";
            anchor.click();
          } finally {
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
          onPersistenceStatus?.("JSON export requested.");
          break;
        }
        case "import": {
          // Parse and validate before touching live dots, animation or selection.
          const restored = deserializeEditableScene(
            persistenceCommand.json, width, height
          );
          replaceScene(restored);
          onPersistenceStatus?.("JSON scene imported. Save Scene to keep it in this browser.");
          break;
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      onPersistenceStatus?.(`Scene action failed: ${message}`);
    }
  }, [
    persistenceCommand,
    onSceneChange,
    onPersistenceStatus,
    onSavedSceneChange,
    publishSelection,
  ]);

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
