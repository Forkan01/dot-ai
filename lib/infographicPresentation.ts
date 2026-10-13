import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  DotInfographicLayerV1,
  InfographicLinkV1,
  InfographicPanelNodeV1,
  InfographicTextNodeV1,
} from "@/lib/infographicScene";

/**
 * T24-C RED — pure semantic-to-pixel projection.
 * The source scene may be a T17/T18 animation sample. A primitive reference
 * therefore follows its CURRENT transform, not a cached saved position.
 * No particles are created, moved or reassigned by this module.
 */
export interface InfographicPixelPoint {
  readonly x: number;
  readonly y: number;
}

export interface InfographicPixelBox extends InfographicPixelPoint {
  readonly width: number;
  readonly height: number;
}

export type InfographicPresentationNode =
  | (Omit<InfographicTextNodeV1, "box"> & {
      readonly box: InfographicPixelBox;
    })
  | (Omit<InfographicPanelNodeV1, "box"> & {
      readonly box: InfographicPixelBox;
    })
  | {
      readonly id: string;
      readonly kind: "primitive-ref";
      readonly role: "illustration" | "example";
      readonly objectId: string;
      readonly label: string;
      readonly point: InfographicPixelPoint;
    };

export interface InfographicPresentationLink extends InfographicLinkV1 {
  readonly start: InfographicPixelPoint;
  readonly end: InfographicPixelPoint;
}

export interface InfographicPresentation {
  readonly width: number;
  readonly height: number;
  /** Source order is authoritative for visual layering and reading order. */
  readonly nodes: readonly InfographicPresentationNode[];
  readonly links: readonly InfographicPresentationLink[];
}

/** Minimal Canvas2D drawing surface, mockable without browser globals. */
export type InfographicDrawContext = Pick<
  CanvasRenderingContext2D,
  "beginPath" | "moveTo" | "lineTo" | "stroke" | "fillRect" |
  "fillStyle" | "strokeStyle" | "globalAlpha"
>;

export interface InfographicRenderStyle {
  readonly panelFill?: string;
  readonly linkStroke?: string;
  readonly opacity?: number;
}

/** RED: project validated semantic data into live scene/viewport coordinates. */
export function buildInfographicPresentation(
  _layer: DotInfographicLayerV1,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicPresentation {
  throw new Error("T24-C RED: build infographic presentation");
}

/**
 * RED: draw visual panels and connectors as a separate transparent overlay.
 * It must NEVER clear or redraw the existing DOT particle canvas.
 * Explanatory text belongs in accessible HTML (InfographicOverlay).
 */
export function renderInfographicPresentation(
  _context: InfographicDrawContext,
  _presentation: InfographicPresentation,
  _style: InfographicRenderStyle = {}
): void {
  throw new Error("T24-C RED: render infographic presentation");
}
