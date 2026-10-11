"use client";

import type { ShapeType } from "@/lib/dotEngine";

export interface ObjectCreationToolbarProps {
  readonly onAdd: (shape: ShapeType) => void;
}

const SHAPES: readonly { readonly shape: ShapeType; readonly label: string; readonly glyph: string }[] = [
  { shape: "dot", label: "Dot", glyph: "●" },
  { shape: "circle", label: "Circle", glyph: "◯" },
  { shape: "square", label: "Square", glyph: "□" },
  { shape: "line", label: "Line", glyph: "╱" },
  { shape: "triangle", label: "Triangle", glyph: "△" },
];

/** Add an independent geometric object to the live DOT scene. */
export default function ObjectCreationToolbar({
  onAdd,
}: ObjectCreationToolbarProps) {
  return (
    <section aria-label="Object creation" className="rounded-xl">
      <h2 className="mb-3 text-sm font-semibold text-white/90">Add objects</h2>
      <div className="grid grid-cols-2 gap-2">
        {SHAPES.map(({ shape, label, glyph }) => (
          <button
            key={shape}
            type="button"
            aria-label={`Add ${label}`}
            onClick={() => onAdd(shape)}
            className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/80 transition-colors hover:border-blue-400/50 hover:bg-blue-500/15 focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <span aria-hidden="true" className="w-5 text-center text-lg">{glyph}</span>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-white/45">
        Each shape receives an independent particle group.
      </p>
    </section>
  );
}
