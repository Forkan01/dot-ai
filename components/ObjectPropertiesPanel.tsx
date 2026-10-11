"use client";

import type {
  PreviewObjectProperties,
  PreviewObjectPropertyChanges,
} from "@/lib/objectProperties";

export interface ObjectPropertiesPanelProps {
  readonly properties: PreviewObjectProperties | null;
  readonly onChange: (changes: PreviewObjectPropertyChanges) => void;
}

/** T14's accessible editor panel, populated from live scene data. */
export default function ObjectPropertiesPanel({
  properties,
  onChange,
}: ObjectPropertiesPanelProps) {
  void properties;
  void onChange;
  return (
    <aside aria-label="Object properties">
      <h2>Properties</h2>
      <p>Properties panel implementation pending</p>
    </aside>
  );
}
