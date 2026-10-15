import type { CSSProperties } from "react";
import type { InfographicChoreographyOpacity } from "@/lib/infographicGuideChoreography";
import {
  validatedChoreographyFocusStrength,
  validatedChoreographyOpacityMap,
} from "@/lib/infographicChoreographyOpacity";
import { resolveInfographicTypography } from "@/lib/infographicTypography";
import { resolveInfographicTheme, type InfographicThemeTokens } from "@/lib/infographicThemes";
import type {
  InfographicPixelBox,
  InfographicPresentation,
  InfographicPresentationNode,
} from "@/lib/infographicPresentation";

/**
 * T24-C — accessible, read-only HTML for a semantic infographic scene.
 * Draw panels and links on a separate transparent Canvas2D layer if desired;
 * this component renders text and object/relationship descriptions only.
 * No AI requests, execution, particle drawing or editor mutations.
 */
export interface InfographicOverlayProps {
  readonly presentation: InfographicPresentation;
  /** Optional presentation-only colors; the semantic scene stays unmodified. */
  readonly theme?: InfographicThemeTokens;
  /** T24-R2: presentation-only highlight of currently visible guide objects. */
  readonly focusNodeIds?: readonly string[];
  /** R3-B1: optional per-ID opacity; omission preserves the original R2 view. */
  readonly nodeOpacities?: readonly InfographicChoreographyOpacity[];
  readonly focusStrength?: number;
}

function pixelBox(box: InfographicPixelBox): CSSProperties {
  return {
    position: "absolute",
    left: box.x + "px",
    top: box.y + "px",
    width: box.width + "px",
    height: box.height + "px",
    boxSizing: "border-box",
    overflow: "hidden",
  };
}

function descriptiveName(node: InfographicPresentationNode): string {
  if (node.kind === "text") return node.text;
  if (node.kind === "primitive-ref") return node.label;
  return node.role + " panel";
}

function renderNode(
  node: InfographicPresentationNode,
  width: number,
  height: number,
  theme: InfographicThemeTokens,
  focusNodeIds: ReadonlySet<string>,
  opacity: number | undefined,
  focusStrength: number | undefined
) {
  const focused = focusNodeIds.has(node.id);
  const emphasis = focusStrength === undefined ? "2px solid #93C5FD"
    : (1 + focusStrength) + "px solid #93C5FD";
  const focusAttribute = focused ? focusStrength : undefined;
  if (node.kind === "text") {
    const typography = resolveInfographicTypography(node.role, width, height);
    const style: CSSProperties = {
      ...pixelBox(node.box),
      margin: 0,
      color: theme[node.role],
      whiteSpace: "pre-wrap",
      overflowWrap: "anywhere",
      fontFamily: "inherit",
      fontSize: typography.fontSizePx + "px",
      lineHeight: typography.lineHeightPx + "px",
      fontWeight: typography.fontWeight,
      opacity,
      outline: focused ? emphasis : undefined,
      outlineOffset: focused ? "2px" : undefined,
    };
    if (node.role === "heading") {
      return <h2 key={node.id} data-node-id={node.id} data-role={node.role}
        data-guide-focus={focused ? "true" : undefined}
        data-guide-focus-strength={focusAttribute}
        style={style}>
        {node.text}
      </h2>;
    }
    if (node.role === "body") {
      return <p key={node.id} data-node-id={node.id} data-role={node.role}
        data-guide-focus={focused ? "true" : undefined}
        data-guide-focus-strength={focusAttribute}
        style={style}>
        {node.text}
      </p>;
    }
    return <small key={node.id} data-node-id={node.id} data-role={node.role}
      data-guide-focus={focused ? "true" : undefined}
      data-guide-focus-strength={focusAttribute}
      style={style}>
      {node.text}
    </small>;
  }

  if (node.kind === "panel") {
    return <div key={node.id} data-node-id={node.id}
      data-guide-focus={focused ? "true" : undefined}
      data-guide-focus-strength={focusAttribute}
      data-role={node.role} role="group"
      aria-label={node.role.charAt(0).toUpperCase() + node.role.slice(1) + " panel"}
      style={{
        ...pixelBox(node.box),
        opacity,
        outline: focused ? emphasis : undefined,
        outlineOffset: focused ? "2px" : undefined,
      }} />;
  }

  return <span key={node.id} data-node-id={node.id} data-role={node.role}
    data-guide-focus={focused ? "true" : undefined}
    data-guide-focus-strength={focusAttribute}
    data-object-id={node.objectId} role="img"
    aria-label={"DOT visual: " + node.label}
    style={{
      position: "absolute",
      left: node.point.x + "px",
      top: node.point.y + "px",
      transform: "translate(-50%, -50%)",
      color: theme.objectLabel,
      fontSize: "12px",
      opacity,
      outline: focused ? emphasis : undefined,
      outlineOffset: focused ? "3px" : undefined,
    }}>
    {node.label}
  </span>;
}

/**
 * Semantic source order is preserved for keyboard/screen-reader traversal.
 * Link descriptions are not color-dependent; React escapes every text value.
 */
export default function InfographicOverlay({
  presentation, theme = resolveInfographicTheme("midnight"),
  focusNodeIds = [], nodeOpacities, focusStrength,
}: InfographicOverlayProps) {
  // Validate provided choreography before generating any markup.
  // No opacity props preserves the R2 rendering exactly.
  const strength = validatedChoreographyFocusStrength(focusStrength);
  const nodes = presentation.nodes;
  const alphas = nodeOpacities === undefined ? undefined
    : validatedChoreographyOpacityMap(
        nodeOpacities, nodes.map((node) => node.id), "node"
      );
  const focused = new Set(focusNodeIds);
  const names = new Map(nodes.map((node) => [
    node.id, descriptiveName(node),
  ] as const));

  return (
    <section role="region" aria-label="Infographic explanation"
      style={{
        position: "relative",
        width: presentation.width + "px",
        height: presentation.height + "px",
        pointerEvents: "none",
      }}>
      {nodes.length === 0
        ? <p>No explanation content yet</p>
        : nodes.map((node) => renderNode(
            node, presentation.width, presentation.height, theme,
            focused, alphas?.get(node.id), strength
          ))}
      <ol aria-label="Concept relationships"
        style={{
          position: "absolute",
          width: "1px",
          height: "1px",
          margin: 0,
          padding: 0,
          overflow: "hidden",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}>
        {presentation.links.map((link) => (
          <li key={link.id} data-link-id={link.id}>
            {names.get(link.from) ?? link.from}
            {" " + link.relation + " "}
            {names.get(link.to) ?? link.to}
          </li>
        ))}
      </ol>
    </section>
  );
}
