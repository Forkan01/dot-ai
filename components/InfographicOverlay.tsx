import type { InfographicPresentation } from "@/lib/infographicPresentation";

/**
 * T24-C RED — read-only, accessible HTML presentation for infographic text.
 * The DOT particle canvas remains independent and is never cleared here.
 * Editing, timeline controls and AI approval are future incremental steps.
 */
export interface InfographicOverlayProps {
  readonly presentation: InfographicPresentation;
}

/** RED: expose visual text in semantic HTML and relationships in reading order. */
export default function InfographicOverlay(
  _props: InfographicOverlayProps
) {
  return null;
}
