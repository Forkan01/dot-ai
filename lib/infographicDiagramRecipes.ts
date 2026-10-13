import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";

/**
 * T24-J RED — reusable semantic diagram recipes compiled into the existing
 * strictly versioned v1 infographic nodes and links. Recipe metadata is NOT
 * persisted: users can edit every generated text, panel and relationship
 * using the existing T24-E/H tools and save through T24-G unchanged.
 */
export type InfographicDiagramSpec =
  | {
      readonly kind: "process-flow";
      readonly title: string;
      readonly steps: readonly string[];
    }
  | {
      readonly kind: "comparison";
      readonly title: string;
      readonly left: string;
      readonly right: string;
    };

/** RED: append a complete diagram without touching the source layer. */
export function compileInfographicDiagram(
  _layer: DotInfographicLayerV1,
  _spec: InfographicDiagramSpec,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): DotInfographicLayerV1 {
  throw new Error("T24-J RED: compile semantic diagram recipe");
}

/**
 * RED: insert generated nodes and links atomically, as ONE undoable edit.
 * Existing nodes, DOT references and any T17 particles stay unchanged.
 */
export function insertInfographicDiagram(
  _history: InfographicEditorHistory,
  _spec: InfographicDiagramSpec,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicEditorHistory {
  throw new Error("T24-J RED: insert semantic diagram");
}
