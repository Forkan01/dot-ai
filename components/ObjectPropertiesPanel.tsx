"use client";

import { useState, type ChangeEvent } from "react";

import type {
  PreviewObjectProperties,
  PreviewObjectPropertyChanges,
} from "@/lib/objectProperties";
import {
  parsePropertyInput,
  type EditablePropertyField,
} from "@/lib/propertyInput";

export interface ObjectPropertiesPanelProps {
  readonly properties: PreviewObjectProperties | null;
  readonly onChange: (changes: PreviewObjectPropertyChanges) => void;
}

const fields: readonly {
  readonly key: EditablePropertyField;
  readonly label: string;
  readonly step: string;
  readonly min?: number;
  readonly max?: number;
}[] = [
  { key: "x", label: "Position X", step: "0.01", min: 0, max: 1 },
  { key: "y", label: "Position Y", step: "0.01", min: 0, max: 1 },
  { key: "scale", label: "Scale", step: "0.01", min: 0.001 },
  { key: "rotationDegrees", label: "Rotation (degrees)", step: "1" },
];

interface FieldDraft {
  readonly objectId: string;
  readonly field: EditablePropertyField;
  readonly raw: string;
}

/**
 * Accessible properties editor using the actual selected scene object.
 * Temporary drafts allow "-" and other incomplete input while typing, but
 * only complete validated numbers are forwarded to the scene engine.
 * Dragging updates all non-edited fields immediately.
 */
export default function ObjectPropertiesPanel({
  properties,
  onChange,
}: ObjectPropertiesPanelProps) {
  const [draft, setDraft] = useState<FieldDraft | null>(null);

  const edit = (
    event: ChangeEvent<HTMLInputElement>,
    field: EditablePropertyField
  ) => {
    const objectId = properties?.id;
    if (!objectId) return;

    const raw = event.currentTarget.value;
    setDraft({ objectId, field, raw });

    const patch = parsePropertyInput(field, raw);
    if (patch !== null) {
      onChange(patch);
    }
  };

  return (
    <aside
      aria-label="Object properties"
      className="absolute right-4 top-24 z-10 w-[min(88vw,310px)] rounded-2xl border border-white/15 bg-black/85 p-4 text-white shadow-xl backdrop-blur-md sm:right-6"
    >
      <h2 className="text-base font-semibold">Properties</h2>
      {properties === null ? (
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Select an object on the canvas to inspect and edit its properties.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm font-medium text-blue-300">
            {properties.label}
          </p>
          <p className="mb-4 mt-1 text-xs text-white/50">
            Position X/Y uses normalized 0–1 coordinates.
            Rotation uses degrees.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {fields.map((field) => {
              const currentDraft =
                draft?.objectId === properties.id &&
                draft.field === field.key
                  ? draft.raw
                  : null;
              const raw = currentDraft ?? String(properties[field.key]);
              const invalid = currentDraft !== null &&
                parsePropertyInput(field.key, currentDraft) === null;

              return (
                <label
                  key={field.key}
                  className="block min-w-0 text-xs font-medium text-white/70"
                >
                  <span className="mb-1.5 block">{field.label}</span>
                  <input
                    aria-label={field.label}
                    aria-invalid={invalid || undefined}
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={raw}
                    onChange={(event) => edit(event, field.key)}
                    onBlur={() => setDraft(null)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === "Escape") {
                        event.currentTarget.blur();
                      }
                    }}
                    className="w-full min-w-0 rounded-lg border border-white/20 bg-white/10 px-2.5 py-2 text-sm font-medium text-white outline-none focus:border-blue-400 aria-[invalid=true]:border-red-400"
                  />
                </label>
              );
            })}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-white/50">
            Change values to animate the selected object.
            Drag on the canvas to update its position.
          </p>
        </>
      )}
    </aside>
  );
}
