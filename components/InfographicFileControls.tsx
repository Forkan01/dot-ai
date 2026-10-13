"use client";

import type { JSX } from "react";

/**
 * T24-G RED — explicit browser file import/export affordances.
 * The host provides validated JSON bytes and accepts the read text.
 * Browser-only file APIs must only be accessed inside click/change handlers.
 */
export interface InfographicFileControlsProps {
  readonly exportJson: () => string;
  readonly importJson: (json: string) => void;
  readonly status: string;
}

export default function InfographicFileControls(
  _props: InfographicFileControlsProps
): JSX.Element | null {
  return null;
}
