import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicBoxV1,
  type InfographicTextNodeV1,
} from "@/lib/infographicScene";
import {
  applyInfographicEdit,
  type InfographicEditorHistory,
} from "@/lib/infographicEditor";

/**
 * T24-I — deterministic, user-triggered semantic layout of an existing lesson.
 * Layout changes the normalized geometry of explanation boxes only.
 * DOT primitive references, their animation and the JSON format are unchanged.
 */
export type InfographicLayoutPreset = "explainer" | "vertical-steps";

function validViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic layout viewport must be finite and positive");
  }
}

function weight(role: InfographicTextNodeV1["role"]): number {
  return role === "heading" ? 1.15 : role === "body" ? 1.55 : 0.9;
}

/**
 * Return an independent strict layer. The reading column deliberately
 * excludes the right visual area in "explainer"; the "vertical-steps" layout
 * provides a wider text column on mobile. Original source order is retained.
 */
export function layoutInfographicLayer(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  preset: InfographicLayoutPreset,
  width: number,
  height: number
): DotInfographicLayerV1 {
  validViewport(width, height);
  if (preset !== "explainer" && preset !== "vertical-steps") {
    throw new RangeError("Unsupported infographic layout preset");
  }

  const currentScene = createMultiObjectScene(scene);
  const valid = validateDotInfographicLayerV1(
    layer, new Set(currentScene.objects.map((object) => object.id))
  );
  const stacked = preset === "vertical-steps";
  const isPortrait = width < height;
  const textX = stacked ? 0.08 : 0.07;
  const textWidth = stacked ? 0.84 : (isPortrait ? 0.58 : 0.52);
  const text = valid.nodes.filter(
    (node): node is InfographicTextNodeV1 => node.kind === "text"
  );
  const panels = valid.nodes.filter((node) => node.kind === "panel");
  const placements = new Map<string, InfographicBoxV1>();

  if (text.length > 0) {
    const top = stacked ? 0.10 : 0.11;
    const contentHeight = Math.min(0.66, text.length * 0.15 + 0.20);
    const gap = Math.min(0.025, 0.10 / Math.max(1, text.length - 1));
    const weightSum = text.reduce((sum, node) => sum + weight(node.role), 0);
    const available = contentHeight - Math.max(0, text.length - 1) * gap;
    let y = top;
    text.forEach((node, index) => {
      const remainingHeight = Math.max(0, 0.94 - y);
      const computedHeight = available * weight(node.role) / weightSum;
      const nodeHeight = Math.max(
        Math.min(0.001, remainingHeight),
        Math.min(computedHeight, remainingHeight)
      );
      placements.set(node.id, {
        x: textX, y, width: textWidth, height: nodeHeight,
      });
      y += nodeHeight + (index < text.length - 1 ? gap : 0);
    });
  }

  panels.forEach((panel, index) => {
    // A semantic panel is a visual background for its accompanying
    // explanatory step; overlay is intentional and never covers another
    // text box's reading bounds. Existing DOM accessibility is unchanged.
    const body = text.find((node) => node.role === "body");
    const anchor = body
      ? placements.get(body.id)!
      : text.length > 0
        ? placements.get(text[Math.min(index, text.length - 1)].id)!
        : null;
    const margin = 0.012;
    const box = anchor
      ? {
        x: Math.max(0, anchor.x - margin),
        y: Math.max(0, anchor.y - margin),
        width: Math.min(1 - Math.max(0, anchor.x - margin), anchor.width + 2 * margin),
        height: Math.min(1 - Math.max(0, anchor.y - margin), anchor.height + 2 * margin),
      }
      : {
        x: textX,
        y: Math.min(0.85, 0.12 + index * 0.12),
        width: textWidth,
        height: 0.1,
      };
    placements.set(panel.id, box);
  });

  const arranged: DotInfographicLayerV1 = {
    nodes: valid.nodes.map((node) =>
      node.kind === "primitive-ref"
        ? node
        : { ...node, box: placements.get(node.id)! }
    ),
    links: valid.links,
  };
  // Validate the entire output; never leak invalid coordinates or references.
  return validateDotInfographicLayerV1(
    arranged, new Set(currentScene.objects.map((object) => object.id))
  );
}

/** Exactly one T24-E undo entry for a complete user-requested reflow. */
export function applyInfographicLayout(
  history: InfographicEditorHistory,
  preset: InfographicLayoutPreset,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicEditorHistory {
  const arranged = layoutInfographicLayer(
    history.layer, scene, preset, width, height
  );
  return applyInfographicEdit(history, {
    type: "apply-layout",
    boxes: arranged.nodes
      .filter((node) => node.kind !== "primitive-ref")
      .map((node) => {
        if (node.kind === "primitive-ref") {
          throw new RangeError("Primitive reference has no layout box");
        }
        return { nodeId: node.id, box: node.box };
      }),
  }, scene);
}
