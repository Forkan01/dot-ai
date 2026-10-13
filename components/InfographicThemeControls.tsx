"use client";

import type { JSX } from "react";
import { resolveInfographicTheme, type InfographicThemeId } from "@/lib/infographicThemes";

/**
 * T24-K — explicit presentation theme selection; not a semantic edit.
 * Theme changes remain session-only and are intentionally absent from the
 * strict v1 portable infographic JSON document.
 */
export interface InfographicThemeControlsProps {
  readonly activeTheme: InfographicThemeId;
  readonly onChange: (theme: InfographicThemeId) => void;
}

const OPTIONS: readonly InfographicThemeId[] = [
  "midnight", "paper", "high-contrast",
];

export default function InfographicThemeControls({
  activeTheme, onChange,
}: InfographicThemeControlsProps): JSX.Element {
  return (
    <section aria-label="Infographic appearance themes"
      className="space-y-2 border-t border-white/15 pt-3">
      <h3 className="text-sm font-semibold text-white">Appearance themes</h3>
      <p className="text-xs text-white/70">
        Choose a visual theme for this session. JSON saves semantic content,
        but does not save the theme selection.
      </p>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((id) => {
          const theme = resolveInfographicTheme(id);
          return (
            <button key={id}
              type="button"
              data-theme-id={id}
              aria-pressed={activeTheme === id}
              aria-label={"Choose " + theme.label + " infographic theme"}
              onClick={() => onChange(id)}
              className={
                "inline-flex items-center gap-2 rounded border px-2.5 py-2 text-xs " +
                (activeTheme === id
                  ? "border-cyan-300 bg-cyan-900/45 text-white"
                  : "border-white/25 text-white/80 hover:bg-white/10")
              }>
              <span aria-hidden="true" className="h-3 w-3 rounded-sm border border-white/30"
                style={{ backgroundColor: theme.surface }} />
              Choose {theme.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
