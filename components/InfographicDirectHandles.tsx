"use client";

import {
  useEffect,
  useRef,
  type JSX,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import type { InfographicBoxV1 } from "@/lib/infographicScene";
import type { InfographicPresentation } from "@/lib/infographicPresentation";
import {
  beginInfographicPointerGesture,
  clientPointToInfographic,
  previewInfographicPointerGesture,
  type InfographicPointer,
  type InfographicPointerGesture,
  type InfographicPointerMode,
} from "@/lib/infographicDirectManipulation";

/**
 * T24-H — opt-in move/resize handles for semantic text boxes and panels.
 * The controls use pointer capture for mouse/touch/pen and emit ephemeral
 * drafts on move. Only release requests a single validated history commit.
 * Primitive references, particle canvases and playback never receive these
 * semantic pointer gestures.
 */
export interface InfographicDirectHandlesProps {
  readonly history: InfographicEditorHistory;
  readonly presentation: InfographicPresentation;
  readonly onSelect: (nodeId: string) => void;
  readonly onPreview: (draft: {
    readonly nodeId: string;
    readonly box: InfographicBoxV1;
  } | null) => void;
  readonly onCommit: (
    gesture: InfographicPointerGesture,
    point: InfographicPointer
  ) => void;
}

interface CapturedGesture {
  readonly pointerId: number;
  readonly gesture: InfographicPointerGesture;
}

export default function InfographicDirectHandles({
  history, presentation, onSelect, onPreview, onCommit,
}: InfographicDirectHandlesProps): JSX.Element {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<CapturedGesture | null>(null);

  // Geometry changed elsewhere (undo, delete, import, viewport resize):
  // invalidate any captured pointer instead of leaving a stale drag draft.
  useEffect(() => {
    const active = activeRef.current;
    if (!active) return;
    const node = history.layer.nodes.find((item) =>
      item.id === active.gesture.nodeId
    );
    const old = active.gesture.originalBox;
    if (!node || node.kind === "primitive-ref" ||
        node.box.x !== old.x || node.box.y !== old.y ||
        node.box.width !== old.width || node.box.height !== old.height ||
        active.gesture.width !== presentation.width ||
        active.gesture.height !== presentation.height) {
      activeRef.current = null;
      onPreview(null);
    }
  }, [history.layer, presentation.width, presentation.height, onPreview]);

  const eventPoint = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const surface = surfaceRef.current;
    if (!surface) throw new RangeError("Missing infographic pointer surface");
    const bounds = surface.getBoundingClientRect();
    return clientPointToInfographic(
      event.clientX, event.clientY,
      bounds, presentation.width, presentation.height
    );
  };

  const start = (
    event: ReactPointerEvent<HTMLButtonElement>,
    nodeId: string,
    mode: InfographicPointerMode
  ) => {
    if (event.button !== 0 || activeRef.current) return;
    const gesture = beginInfographicPointerGesture(
      history.layer, nodeId, mode, eventPoint(event),
      presentation.width, presentation.height
    );
    event.preventDefault();
    event.stopPropagation();
    activeRef.current = { pointerId: event.pointerId, gesture };
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(nodeId);
  };

  const update = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const active = activeRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    const box = previewInfographicPointerGesture(
      active.gesture, eventPoint(event)
    );
    onPreview({ nodeId: active.gesture.nodeId, box });
  };

  const finish = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const active = activeRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    const point = eventPoint(event);
    activeRef.current = null;
    try {
      onCommit(active.gesture, point);
    } finally {
      onPreview(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const cancel = (pointerId: number) => {
    if (activeRef.current?.pointerId !== pointerId) return;
    activeRef.current = null;
    onPreview(null);
  };

  return (
    <section aria-label="Infographic direct manipulation"
      className="pointer-events-none absolute inset-0 z-[3]">
      <div ref={surfaceRef} className="pointer-events-none relative"
        style={{
          width: presentation.width + "px",
          height: presentation.height + "px",
        }}>
        {presentation.nodes.map((node) => {
          if (node.kind === "primitive-ref") return null;
          const isSelected = history.selectedNodeId === node.id;
          return (
            <div key={node.id} data-node-id={node.id}
              className={"pointer-events-none absolute border " +
                (isSelected
                  ? "border-cyan-400/85"
                  : "border-blue-400/35")}
              style={{
                left: node.box.x,
                top: node.box.y,
                width: node.box.width,
                height: node.box.height,
                boxSizing: "border-box",
              }}>
              <button type="button"
                aria-label={"Move infographic node " + node.id}
                aria-pressed={isSelected}
                title={"Drag to move " + node.id}
                onPointerDown={(event) => start(event, node.id, "move")}
                onPointerMove={update}
                onPointerUp={finish}
                onPointerCancel={(event) => cancel(event.pointerId)}
                onLostPointerCapture={(event) => cancel(event.pointerId)}
                className="pointer-events-auto touch-none absolute -left-0.5 -top-0.5
                  cursor-grab rounded-br-md border border-blue-200/60
                  bg-blue-700/90 px-2 py-1 text-[10px] font-semibold
                  text-white shadow-md active:cursor-grabbing">
                Move
              </button>
              <button type="button"
                aria-label={"Resize infographic node " + node.id}
                aria-pressed={isSelected}
                title={"Drag to resize " + node.id}
                onPointerDown={(event) => start(event, node.id, "resize-se")}
                onPointerMove={update}
                onPointerUp={finish}
                onPointerCancel={(event) => cancel(event.pointerId)}
                onLostPointerCapture={(event) => cancel(event.pointerId)}
                className="pointer-events-auto touch-none absolute -bottom-1 -right-1
                  flex h-5 w-5 cursor-nwse-resize items-center justify-center
                  rounded-sm border border-cyan-200 bg-blue-700/90 text-white shadow-md">
                ↘
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
