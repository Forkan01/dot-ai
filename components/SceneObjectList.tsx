"use client";

import type { VisualObject } from "@/lib/visualObjects";

export interface SceneObjectListProps {
  /** Objects in scene draw order: the final object is visually on top. */
  readonly objects: readonly VisualObject[];
  readonly selectedObjectId: string | null;
  readonly onSelect: (objectId: string) => void;
  readonly onDelete: (objectId: string) => void;
  /** Move object to the requested zero-based index in scene draw order. */
  readonly onMove: (objectId: string, index: number) => void;
}

/** A clickable, ordered layer inspector backed by the real DOT scene. */
export default function SceneObjectList({
  objects,
  selectedObjectId,
  onSelect,
  onDelete,
  onMove,
}: SceneObjectListProps) {
  return (
    <section aria-label="Scene objects" className="rounded-xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white/90">Layers</h2>
        <span className="text-xs tabular-nums text-white/45">
          {objects.length} objects
        </span>
      </div>
      {objects.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/20 px-3 py-4 text-sm text-white/50">
          No objects yet. Use Add objects to create a shape.
        </p>
      ) : (
        <ol className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {[...objects].reverse().map((object, displayIndex) => {
            const index = objects.length - displayIndex - 1;
            const label = object.label ?? object.id;
            return (
              <li
                key={object.id}
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-1"
              >
                <button
                  type="button"
                  aria-label={`Select ${label}`}
                  aria-pressed={selectedObjectId === object.id}
                  onClick={() => onSelect(object.id)}
                  className="min-w-0 flex-1 truncate rounded-md px-2 py-2 text-left text-sm text-white/85 hover:bg-white/10 aria-pressed:bg-blue-600/35 aria-pressed:text-white"
                >
                  <span className="mr-1 text-white/45">{object.shape}</span>
                  {label}
                </button>
                <button
                  type="button"
                  aria-label={`Move ${label} forward`}
                  title="Move layer forward"
                  disabled={index === objects.length - 1}
                  onClick={() => onMove(object.id, index + 1)}
                  className="rounded-md px-1.5 py-2 text-xs hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${label} backward`}
                  title="Move layer backward"
                  disabled={index === 0}
                  onClick={() => onMove(object.id, index - 1)}
                  className="rounded-md px-1.5 py-2 text-xs hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${label}`}
                  title="Delete object"
                  onClick={() => onDelete(object.id)}
                  className="rounded-md px-1.5 py-2 text-xs text-red-300 hover:bg-red-500/15"
                >
                  ×
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
