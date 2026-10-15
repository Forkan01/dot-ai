import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicLinkV1,
  type InfographicPanelNodeV1,
  type InfographicTextNodeV1,
} from "@/lib/infographicScene";

/**
 * T24-C — pure semantic-to-pixel projection.
 * The source scene may be a T17/T18 animation sample. A primitive reference
 * follows its CURRENT transform, not a cached saved position.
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

function positiveViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic viewport must be positive and finite");
  }
}

function toPixelBox(
  box: { readonly x: number; readonly y: number;
         readonly width: number; readonly height: number },
  width: number,
  height: number
): InfographicPixelBox {
  return {
    x: box.x * width,
    y: box.y * height,
    width: box.width * width,
    height: box.height * height,
  };
}

function nodeAnchor(node: InfographicPresentationNode): InfographicPixelPoint {
  if (node.kind === "primitive-ref") {
    return { x: node.point.x, y: node.point.y };
  }
  return {
    x: node.box.x + node.box.width / 2,
    y: node.box.y + node.box.height / 2,
  };
}

/**
 * Convert a strictly validated semantic overlay to pixel geometry. Primitive
 * anchor positions follow the current DOT scene transform. This function
 * copies input structures and never reads or changes live particle groups.
 */
export function buildInfographicPresentation(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicPresentation {
  positiveViewport(width, height);
  const current = createMultiObjectScene(scene);
  const byObjectId = new Map(
    current.objects.map((object) => [object.id, object] as const)
  );
  const validated = validateDotInfographicLayerV1(
    layer, new Set(byObjectId.keys())
  );

  const nodes: InfographicPresentationNode[] = validated.nodes.map((node) => {
    if (node.kind === "primitive-ref") {
      const object = byObjectId.get(node.objectId);
      if (!object) {
        throw new RangeError("Unknown infographic visual object reference");
      }
      return {
        id: node.id,
        kind: "primitive-ref",
        role: node.role,
        objectId: node.objectId,
        label: object.label ?? object.id,
        point: {
          x: object.position.x * width,
          y: object.position.y * height,
        },
      };
    }
    if (node.kind === "text") {
      return {
        id: node.id,
        kind: "text",
        text: node.text,
        role: node.role,
        box: toPixelBox(node.box, width, height),
      };
    }
    return {
      id: node.id,
      kind: "panel",
      role: node.role,
      box: toPixelBox(node.box, width, height),
    };
  });
  const byNodeId = new Map(nodes.map((node) => [node.id, node] as const));
  const links: InfographicPresentationLink[] = validated.links.map((link) => {
    const from = byNodeId.get(link.from);
    const to = byNodeId.get(link.to);
    if (!from || !to) {
      throw new RangeError("Unknown infographic link endpoint reference");
    }
    return {
      id: link.id,
      from: link.from,
      to: link.to,
      relation: link.relation,
      start: nodeAnchor(from),
      end: nodeAnchor(to),
    };
  });

  return { width, height, nodes, links };
}

// Boolean validator, not a narrowing predicate: pixel boxes also retain width/height.
function presentationPoint(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const point = value as InfographicPixelPoint;
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

/** Check all rendering data before painting any pixels. */
export function validateInfographicPresentation(presentation: InfographicPresentation): void {
  if (!presentation || typeof presentation !== "object" ||
      Array.isArray(presentation)) {
    throw new RangeError("Invalid infographic presentation");
  }
  positiveViewport(presentation.width, presentation.height);
  if (!Array.isArray(presentation.nodes) ||
      !Array.isArray(presentation.links) ||
      presentation.nodes.length > 128 || presentation.links.length > 256) {
    throw new RangeError("Invalid infographic presentation collection limits");
  }

  const nodeIds = new Set<string>();
  for (const node of presentation.nodes) {
    if (!node || typeof node !== "object" ||
        typeof node.id !== "string" || node.id.length === 0 ||
        nodeIds.has(node.id)) {
      throw new RangeError("Invalid or duplicate infographic presentation node");
    }
    nodeIds.add(node.id);
    if (node.kind === "primitive-ref") {
      if (!presentationPoint(node.point) ||
          typeof node.label !== "string" ||
          node.label.trim().length === 0 ||
          typeof node.objectId !== "string" || !node.objectId.trim()) {
        throw new RangeError("Invalid infographic primitive reference");
      }
    } else if (node.kind === "panel" || node.kind === "text") {
      const b = node.box;
      if (!b || !presentationPoint(b) ||
          !Number.isFinite(b.width) || b.width <= 0 ||
          !Number.isFinite(b.height) || b.height <= 0 ||
          b.x < 0 || b.y < 0 ||
          b.x + b.width > presentation.width + 1e-7 ||
          b.y + b.height > presentation.height + 1e-7) {
        throw new RangeError("Invalid infographic presentation box");
      }
      if (node.kind === "text" &&
          (typeof node.text !== "string" || !node.text.trim())) {
        throw new RangeError("Invalid infographic presentation text");
      }
    } else {
      throw new RangeError("Unsupported infographic presentation node kind");
    }
  }
  const linkIds = new Set<string>();
  for (const link of presentation.links) {
    if (!link || typeof link.id !== "string" || !link.id ||
        linkIds.has(link.id) || link.from === link.to ||
        !nodeIds.has(link.from) || !nodeIds.has(link.to) ||
        !presentationPoint(link.start) || !presentationPoint(link.end)) {
      throw new RangeError("Invalid infographic presentation link");
    }
    linkIds.add(link.id);
  }
}

export function validateInfographicRenderStyle(style: InfographicRenderStyle): void {
  if (!style || typeof style !== "object" || Array.isArray(style)) {
    throw new RangeError("Invalid infographic render style");
  }
  if ((style.panelFill !== undefined &&
       (typeof style.panelFill !== "string" || !style.panelFill.trim())) ||
      (style.linkStroke !== undefined &&
       (typeof style.linkStroke !== "string" || !style.linkStroke.trim())) ||
      (style.opacity !== undefined &&
       (!Number.isFinite(style.opacity) || style.opacity < 0 ||
        style.opacity > 1))) {
    throw new RangeError("Invalid infographic render style");
  }
}

/**
 * Paint only connectors and panel backgrounds. Caller provides a dedicated
 * transparent Canvas2D overlay. Never clear another canvas, draw particles,
 * or mutate the original DOT scene. Text is HTML in InfographicOverlay.
 */
export function renderInfographicPresentation(
  context: InfographicDrawContext,
  presentation: InfographicPresentation,
  style: InfographicRenderStyle = {}
): void {
  validateInfographicPresentation(presentation);
  validateInfographicRenderStyle(style);

  const oldFill = context.fillStyle;
  const oldStroke = context.strokeStyle;
  const oldAlpha = context.globalAlpha;
  try {
    if (presentation.links.length > 0) {
      context.strokeStyle = style.linkStroke ?? "#92A4BB";
      context.globalAlpha = style.opacity ?? 1;
      for (const link of presentation.links) {
        context.beginPath();
        context.moveTo(link.start.x, link.start.y);
        context.lineTo(link.end.x, link.end.y);
        context.stroke();
      }
    }

    if (presentation.nodes.some((node) => node.kind === "panel")) {
      context.fillStyle = style.panelFill ?? "#26344A";
      context.globalAlpha = style.opacity ?? 1;
      for (const node of presentation.nodes) {
        if (node.kind === "panel") {
          context.fillRect(
            node.box.x, node.box.y, node.box.width, node.box.height
          );
        }
      }
    }
  } finally {
    context.fillStyle = oldFill;
    context.strokeStyle = oldStroke;
    context.globalAlpha = oldAlpha;
  }
}
