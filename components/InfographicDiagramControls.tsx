"use client";

import type { JSX } from "react";
import type { InfographicDiagramSpec } from "@/lib/infographicDiagramRecipes";

/**
 * T24-J RED — opt-in accessible authoring controls for diagram recipes.
 * Only the explicit Insert action may modify the infographic layer.
 */
export interface InfographicDiagramControlsProps {
  readonly onInsert: (spec: InfographicDiagramSpec) => void;
}

export default function InfographicDiagramControls(
  _props: InfographicDiagramControlsProps
): JSX.Element | null {
  return null;
}
