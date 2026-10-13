"use client";

import type { JSX } from "react";
import type { InfographicLayoutPreset } from "@/lib/infographicLayout";

/**
 * T24-I — explicit, undoable and non-automatic composition presets.
 * Existing manually dragged boxes remain authoritative until clicked.
 */
export interface InfographicLayoutControlsProps {
  readonly onApply: (preset: InfographicLayoutPreset) => void;
}

export default function InfographicLayoutControls({
  onApply,
}: InfographicLayoutControlsProps): JSX.Element {
  return (
    <section aria-label="Infographic layout presets"
      className="space-y-2 border-t border-white/15 pt-3">
      <h3 className="text-sm font-semibold text-white">Layout presets</h3>
      <p className="text-xs text-white/65">
        Apply a layout to organize explanations. Undo restores your previous positions.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-label="Apply explainer layout"
          onClick={() => onApply("explainer")}
          className="rounded border border-blue-400/60 px-3 py-2 text-xs text-blue-100 hover:bg-blue-600/20">
          Apply Explainer
        </button>
        <button type="button" aria-label="Apply vertical steps layout"
          onClick={() => onApply("vertical-steps")}
          className="rounded border border-blue-400/60 px-3 py-2 text-xs text-blue-100 hover:bg-blue-600/20">
          Apply Vertical steps
        </button>
      </div>
    </section>
  );
}
