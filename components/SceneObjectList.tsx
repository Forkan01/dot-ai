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
  void objects;
  void selectedObjectId;
  void onSelect;
  void onDelete;
  void onMove;
  return (
    <section aria-label="Scene objects" className="rounded-xl">
      <h2>Layers</h2>
      <p>Scene object list implementation pending</p>
    </section>
  );
}
