import {
  validatedChoreographyFocusStrength,
  validatedChoreographyOpacityMap,
} from "@/lib/infographicChoreographyOpacity";
import type {
  InfographicGuideChoreographyFrame,
} from "@/lib/infographicGuideChoreography";
import {
  validateInfographicPresentation,
  validateInfographicRenderStyle,
  type InfographicDrawContext,
  type InfographicRenderStyle,
} from "@/lib/infographicPresentation";

/**
 * T24-R3-B1 — Canvas2D choreography over the existing relationship canvas.
 * Only semantic links and panel backgrounds are painted. Particles and
 * accessible HTML labels are not drawn here. Everything is validated BEFORE
 * touching the rendering context, and styles are restored on any draw error.
 */
export function renderInfographicGuideChoreography(
  context: InfographicDrawContext,
  frame: InfographicGuideChoreographyFrame,
  style: InfographicRenderStyle = {}
): void {
  if (!frame || typeof frame !== "object" ||
      !frame.guideFrame || typeof frame.guideFrame !== "object" ||
      !Number.isInteger(frame.guideTimeMs) || frame.guideTimeMs < 0 ||
      !Number.isInteger(frame.stepElapsedMs) || frame.stepElapsedMs < 0 ||
      !Number.isInteger(frame.revealDurationMs) || frame.revealDurationMs <= 0) {
    throw new RangeError("Invalid infographic choreography frame");
  }

  const presentation = frame.guideFrame.presentation;
  validateInfographicPresentation(presentation);
  validateInfographicRenderStyle(style);
  validatedChoreographyFocusStrength(frame.focusStrength);

  const nodeAlphas = validatedChoreographyOpacityMap(
    frame.nodeOpacities,
    presentation.nodes.map((node) => node.id),
    "node"
  );
  const linkAlphas = validatedChoreographyOpacityMap(
    frame.linkOpacities,
    presentation.links.map((link) => link.id),
    "link"
  );

  const styleAlpha = style.opacity ?? 1;
  const oldAlpha = context.globalAlpha;
  const oldStroke = context.strokeStyle;
  const oldFill = context.fillStyle;
  try {
    if (presentation.links.length > 0) {
      context.strokeStyle = style.linkStroke ?? "#92A4BB";
      for (const link of presentation.links) {
        context.globalAlpha = styleAlpha * linkAlphas.get(link.id)!;
        context.beginPath();
        context.moveTo(link.start.x, link.start.y);
        context.lineTo(link.end.x, link.end.y);
        context.stroke();
      }
    }
    if (presentation.nodes.some((node) => node.kind === "panel")) {
      context.fillStyle = style.panelFill ?? "#26344A";
      for (const node of presentation.nodes) {
        if (node.kind === "panel") {
          context.globalAlpha = styleAlpha * nodeAlphas.get(node.id)!;
          context.fillRect(
            node.box.x, node.box.y, node.box.width, node.box.height
          );
        }
      }
    }
  } finally {
    context.globalAlpha = oldAlpha;
    context.strokeStyle = oldStroke;
    context.fillStyle = oldFill;
  }
}
