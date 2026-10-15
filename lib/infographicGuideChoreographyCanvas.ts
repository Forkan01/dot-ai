import type { InfographicGuideChoreographyFrame } from "@/lib/infographicGuideChoreography";
import type {
  InfographicDrawContext,
  InfographicRenderStyle,
} from "@/lib/infographicPresentation";

/**
 * T24-R3-B1 RED placeholder. Painting per-element guide opacities is
 * intentionally unimplemented until the focused RED tests are observed.
 * No existing DOT drawing, browser loop or persisted scene is altered.
 */
export function renderInfographicGuideChoreography(
  context: InfographicDrawContext,
  frame: InfographicGuideChoreographyFrame,
  style: InfographicRenderStyle = {}
): void {
  void context;
  void frame;
  void style;
  throw new Error("T24-R3-B1 RED: per-object canvas choreography not implemented");
}
