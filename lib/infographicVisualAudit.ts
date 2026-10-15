import {
  buildInfographicPresentation,
  type InfographicPixelBox,
  type InfographicPixelPoint,
  type InfographicPresentation,
  type InfographicPresentationNode,
} from "@/lib/infographicPresentation";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import { resolveInfographicTypography } from "@/lib/infographicTypography";

/**
 * T24-N — deterministic, non-mutating visual-quality diagnostics. The audit
 * consumes the same sampled presentation used by the actual DOT renderer.
 * It does not paint, reflow, modify a scene, or claim to measure real fonts.
 */
export type InfographicVisualIssueCode =
  | "box-outside-viewport"
  | "primitive-outside-viewport"
  | "text-overlap"
  | "text-overflow-risk"
  | "link-outside-viewport"
  | "link-degenerate";

export interface InfographicVisualIssue {
  readonly code: InfographicVisualIssueCode;
  readonly severity: "error" | "warning";
  /** Existing semantic node IDs in deterministic source order. */
  readonly nodeIds: readonly string[];
  readonly linkId?: string;
  readonly message: string;
}

export interface InfographicVisualAuditReport {
  readonly width: number;
  readonly height: number;
  readonly ok: boolean;
  readonly issues: readonly InfographicVisualIssue[];
}

export interface InfographicVisualViewport {
  readonly width: number;
  readonly height: number;
}

export interface InfographicVisualMultiViewportReport {
  readonly results: readonly InfographicVisualAuditReport[];
  readonly ok: boolean;
}

const EPS = 1e-7;
const MAX_NODES = 128;
const MAX_LINKS = 256;
const MAX_VIEWPORTS = 16;

function checkViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic visual audit viewport must be positive and finite");
  }
}

function checkPoint(point: InfographicPixelPoint, name: string): void {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Invalid infographic " + name + " geometry");
  }
}

function checkBox(box: InfographicPixelBox): void {
  checkPoint(box, "box");
  if (!Number.isFinite(box.width) || box.width <= 0 ||
      !Number.isFinite(box.height) || box.height <= 0) {
    throw new RangeError("Invalid infographic box geometry");
  }
}

function outside(point: InfographicPixelPoint, width: number, height: number): boolean {
  return point.x < -EPS || point.x > width + EPS ||
    point.y < -EPS || point.y > height + EPS;
}

function boxOutside(box: InfographicPixelBox, width: number, height: number): boolean {
  return outside(box, width, height) ||
    box.x + box.width > width + EPS ||
    box.y + box.height > height + EPS;
}

function overlapping(a: InfographicPixelBox, b: InfographicPixelBox): boolean {
  // Positive-area intersection only. Shared borders are not collisions.
  return Math.min(a.x + a.width, b.x + b.width) -
      Math.max(a.x, b.x) > EPS &&
    Math.min(a.y + a.height, b.y + b.height) -
      Math.max(a.y, b.y) > EPS;
}

/**
 * Approximate text wraps using the application's role-based font size/line
 * height and a conservative average glyph advance. Explicit line breaks and
 * long unbreakable words count as multiple lines. No browser font measurement.
 */
function estimatedLineCount(value: string, width: number, size: number): number {
  const charsPerLine = Math.max(1, Math.floor(width / (size * 0.53)));
  let total = 0;
  for (const paragraph of value.split(/\r\n|\r|\n/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      total += 1;
      continue;
    }
    let used = 0;
    for (const word of words) {
      // CSS anywhere wrapping may break a word longer than the line.
      let remaining = word.length;
      while (remaining > 0) {
        const space = used > 0 ? 1 : 0;
        const available = charsPerLine - used - space;
        if (available <= 0) {
          total += 1;
          used = 0;
          continue;
        }
        const count = Math.min(available, remaining);
        used += space + count;
        remaining -= count;
        if (remaining > 0) {
          total += 1;
          used = 0;
        }
      }
    }
    total += 1;
  }
  return total;
}

function isText(node: InfographicPresentationNode):
  node is Extract<InfographicPresentationNode, { kind: "text" }> {
  return node.kind === "text";
}

/**
 * Inspect projected positions and visual text fit. Intentional grouping
 * panels and links passing over those panels are excluded from collision
 * findings; only two independently rendered text rectangles can collide.
 */
export function auditInfographicVisualQuality(
  presentation: InfographicPresentation
): InfographicVisualAuditReport {
  if (!presentation || typeof presentation !== "object") {
    throw new RangeError("Invalid infographic visual presentation");
  }
  const { width, height } = presentation;
  checkViewport(width, height);
  if (!Array.isArray(presentation.nodes) ||
      !Array.isArray(presentation.links) ||
      presentation.nodes.length > MAX_NODES ||
      presentation.links.length > MAX_LINKS) {
    throw new RangeError("Invalid infographic visual collections");
  }

  const issues: InfographicVisualIssue[] = [];
  const ids = new Set<string>();
  const textNodes: Extract<InfographicPresentationNode, { kind: "text" }>[] = [];

  for (const node of presentation.nodes) {
    if (!node || typeof node !== "object" ||
        typeof node.id !== "string" || !node.id || ids.has(node.id)) {
      throw new RangeError("Invalid or duplicate infographic visual node");
    }
    ids.add(node.id);

    if (node.kind === "primitive-ref") {
      checkPoint(node.point, "primitive");
      if (outside(node.point, width, height)) {
        issues.push({
          code: "primitive-outside-viewport",
          severity: "warning",
          nodeIds: [node.id],
          message: "DOT object reference lies outside the projected viewport.",
        });
      }
      continue;
    }
    if (node.kind !== "text" && node.kind !== "panel") {
      throw new RangeError("Invalid infographic visual node kind");
    }
    checkBox(node.box);
    if (boxOutside(node.box, width, height)) {
      issues.push({
        code: "box-outside-viewport",
        severity: "error",
        nodeIds: [node.id],
        message: "Semantic " + node.kind + " box extends outside the viewport.",
      });
    }
    if (!isText(node)) continue;
    if (typeof node.text !== "string" || !node.text.trim()) {
      throw new RangeError("Invalid infographic visual text node");
    }

    textNodes.push(node);
    const font = resolveInfographicTypography(node.role, width, height);
    const estimatedLines = estimatedLineCount(
      node.text, node.box.width, font.fontSizePx
    );
    // Leave a 1px numerical tolerance for fractional CSS line heights.
    if (estimatedLines * font.lineHeightPx > node.box.height + 1) {
      issues.push({
        code: "text-overflow-risk",
        severity: "warning",
        nodeIds: [node.id],
        message: "Estimated text height may exceed the available box; verify in browser.",
      });
    }
  }

  for (let i = 0; i < textNodes.length; i += 1) {
    for (let j = i + 1; j < textNodes.length; j += 1) {
      if (overlapping(textNodes[i].box, textNodes[j].box)) {
        issues.push({
          code: "text-overlap",
          severity: "error",
          nodeIds: [textNodes[i].id, textNodes[j].id],
          message: "Two text boxes overlap in the projected infographic.",
        });
      }
    }
  }

  const linkIds = new Set<string>();
  for (const link of presentation.links) {
    if (!link || typeof link.id !== "string" || !link.id ||
        linkIds.has(link.id) || !ids.has(link.from) || !ids.has(link.to) ||
        link.from === link.to) {
      throw new RangeError("Invalid infographic visual relationship");
    }
    linkIds.add(link.id);
    checkPoint(link.start, "link");
    checkPoint(link.end, "link");

    if (outside(link.start, width, height) || outside(link.end, width, height)) {
      issues.push({
        code: "link-outside-viewport",
        severity: "error",
        nodeIds: [link.from, link.to],
        linkId: link.id,
        message: "Semantic relationship has an endpoint outside the viewport.",
      });
    }
    if (Math.hypot(link.start.x - link.end.x, link.start.y - link.end.y) <= EPS) {
      issues.push({
        code: "link-degenerate",
        severity: "warning",
        nodeIds: [link.from, link.to],
        linkId: link.id,
        message: "Semantic relationship has coincident projected endpoints.",
      });
    }
  }

  return { width, height, ok: issues.length === 0, issues };
}

/**
 * Reproject precisely the same validated semantic scene at each requested
 * viewport. No layout reflow is performed and no particle buffer is accessed.
 */
export function auditInfographicVisualsAcrossViewports(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  viewports: readonly InfographicVisualViewport[]
): InfographicVisualMultiViewportReport {
  if (!Array.isArray(viewports) || viewports.length === 0 ||
      viewports.length > MAX_VIEWPORTS) {
    throw new RangeError("Invalid infographic audit viewport list size");
  }
  const results: InfographicVisualAuditReport[] = [];
  for (const viewport of viewports) {
    if (!viewport || typeof viewport !== "object") {
      throw new RangeError("Invalid infographic audit viewport");
    }
    checkViewport(viewport.width, viewport.height);
    const presentation = buildInfographicPresentation(
      layer, scene, viewport.width, viewport.height
    );
    results.push(auditInfographicVisualQuality(presentation));
  }
  return { results, ok: results.every((result) => result.ok) };
}
