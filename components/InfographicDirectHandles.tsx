"use client";

import type { JSX } from "react";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import type { InfographicBoxV1 } from "@/lib/infographicScene";
import type { InfographicPresentation } from "@/lib/infographicPresentation";
import type {
  InfographicPointer,
  InfographicPointerGesture,
} from "@/lib/infographicDirectManipulation";

/**
 * T24-H RED — opt-in accessible overlay for dragging and resizing semantic
 * text/panels. No DOT primitive dragging or particle pointer capture.
 * While dragging, the parent projects ephemeral box coordinates but only
 * commits a validated T24-E set-box action upon pointer release.
 */
export interface InfographicDirectHandlesProps {
  readonly history: InfographicEditorHistory;
  readonly presentation: InfographicPresentation;
  readonly onSelect: (nodeId: string) => void;
  readonly onPreview: (draft: {
    readonly nodeId: string;
    readonly box: InfographicBoxV1;
  } | null) => void;
  readonly onCommit: (
    gesture: InfographicPointerGesture,
    point: InfographicPointer
  ) => void;
}

export default function InfographicDirectHandles(
  _props: InfographicDirectHandlesProps
): JSX.Element | null {
  return null;
}
