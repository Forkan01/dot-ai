"use client";

import type { ShapeType } from "@/lib/dotEngine";

export interface ObjectCreationToolbarProps {
  readonly onAdd: (shape: ShapeType) => void;
}

/** T15: add a primitive to the live object scene. */
export default function ObjectCreationToolbar({
  onAdd,
}: ObjectCreationToolbarProps) {
  void onAdd;
  return (
    <section aria-label="Object creation" className="rounded-xl">
      <h2>Add objects</h2>
      <p>Object creation toolbar pending</p>
    </section>
  );
}
