import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicBoxV1,
  type InfographicLinkV1,
  type InfographicNodeV1,
} from "@/lib/infographicScene";
import {
  applyInfographicEdit,
  type InfographicEditorHistory,
} from "@/lib/infographicEditor";

/**
 * T24-J — reusable semantic recipes compiled ONLY into existing infographic
 * v1 text/panel/link structures. No recipe metadata, AI calls or new dot
 * owners enter persisted documents. All generated content remains editable.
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

function requireViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0) {
    throw new RangeError("Infographic diagram viewport dimensions must be positive and finite");
  }
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0 ||
      value.length > 200) {
    throw new RangeError("Invalid infographic diagram " + field + " text");
  }
  return value.trim();
}

function assertFields(record: Record<string, unknown>, fields: readonly string[]): void {
  if (Object.keys(record).length !== fields.length ||
      fields.some((key) => !Object.prototype.hasOwnProperty.call(record, key))) {
    throw new RangeError("Invalid infographic diagram recipe fields");
  }
}

function validateRecipe(value: InfographicDiagramSpec): InfographicDiagramSpec {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid infographic diagram recipe");
  }
  const record = value as unknown as Record<string, unknown>;
  if (value.kind === "process-flow") {
    assertFields(record, ["kind", "title", "steps"]);
    const title = requireText(value.title, "title");
    if (!Array.isArray(value.steps) ||
        value.steps.length < 2 || value.steps.length > 6) {
      throw new RangeError("Invalid process-flow diagram step count (2 to 6)");
    }
    return {
      kind: "process-flow",
      title,
      steps: value.steps.map((step) => requireText(step, "step")),
    };
  }
  if (value.kind === "comparison") {
    assertFields(record, ["kind", "title", "left", "right"]);
    return {
      kind: "comparison",
      title: requireText(value.title, "title"),
      left: requireText(value.left, "left"),
      right: requireText(value.right, "right"),
    };
  }
  throw new RangeError("Unsupported infographic diagram recipe kind");
}

function box(x: number, y: number, width: number, height: number): InfographicBoxV1 {
  return { x, y, width, height };
}

function createRecipeParts(
  spec: InfographicDiagramSpec,
  serial: number,
  width: number,
  height: number
): { nodes: InfographicNodeV1[]; links: InfographicLinkV1[] } {
  const prefix = "diagram-" + serial;
  const nodes: InfographicNodeV1[] = [
    {
      id: prefix + "-title",
      kind: "text",
      text: spec.title,
      role: "heading",
      box: box(0.53, 0.10, 0.42, 0.1),
    },
  ];
  const links: InfographicLinkV1[] = [];

  if (spec.kind === "process-flow") {
    const interval = 0.60 / spec.steps.length;
    spec.steps.forEach((step, i) => {
      const y = 0.24 + interval * i;
      nodes.push({
        id: prefix + "-panel-" + (i + 1),
        kind: "panel",
        role: "step",
        box: box(0.525, y - 0.012, 0.43, Math.min(0.12, interval - 0.012)),
      });
      nodes.push({
        id: prefix + "-step-" + (i + 1),
        kind: "text",
        role: "body",
        text: step,
        box: box(0.54, y, 0.40, Math.min(0.092, interval - 0.032)),
      });
      if (i > 0) {
        links.push({
          id: prefix + "-flow-" + i,
          from: prefix + "-step-" + i,
          to: prefix + "-step-" + (i + 1),
          relation: "flows-to",
        });
      }
    });
  } else {
    const portrait = width < height;
    const columns = portrait
      ? [
          box(0.52, 0.31, 0.42, 0.18),
          box(0.52, 0.56, 0.42, 0.18),
        ]
      : [
          box(0.08, 0.36, 0.38, 0.28),
          box(0.54, 0.36, 0.38, 0.28),
        ];
    [spec.left, spec.right].forEach((label, i) => {
      const panel = columns[i];
      nodes.push({
        id: prefix + "-panel-" + (i + 1),
        kind: "panel",
        role: "group",
        box: panel,
      });
      nodes.push({
        id: prefix + "-concept-" + (i + 1),
        kind: "text",
        role: "body",
        text: label,
        box: box(
          panel.x + 0.02,
          panel.y + 0.035,
          panel.width - 0.04,
          panel.height - 0.07
        ),
      });
    });
    links.push({
      id: prefix + "-compare",
      from: prefix + "-concept-1",
      to: prefix + "-concept-2",
      relation: "compares-with",
    });
  }
  return { nodes, links };
}

/**
 * A deterministic namespace is reserved for the whole insertion. If a user
 * previously edited one generated ID, allocate the next unused namespace
 * instead of overwriting it. The strict v1 validator enforces all limits.
 */
export function compileInfographicDiagram(
  layer: DotInfographicLayerV1,
  spec: InfographicDiagramSpec,
  scene: MultiObjectScene,
  width: number,
  height: number
): DotInfographicLayerV1 {
  requireViewport(width, height);
  const cleanSpec = validateRecipe(spec);
  const currentScene = createMultiObjectScene(scene);
  const objectIds = new Set(currentScene.objects.map((object) => object.id));
  const original = validateDotInfographicLayerV1(layer, objectIds);
  const existingNodes = new Set(original.nodes.map((node) => node.id));
  const existingLinks = new Set(original.links.map((link) => link.id));

  let parts: ReturnType<typeof createRecipeParts>;
  let serial = 1;
  do {
    parts = createRecipeParts(cleanSpec, serial, width, height);
    serial += 1;
  } while (
    parts.nodes.some((node) => existingNodes.has(node.id)) ||
    parts.links.some((link) => existingLinks.has(link.id))
  );

  // All-or-nothing: validation and limits run on the complete candidate.
  return validateDotInfographicLayerV1({
    nodes: [...original.nodes, ...parts.nodes],
    links: [...original.links, ...parts.links],
  }, objectIds);
}

/**
 * Commit every compiled node/link in one T24-E transaction. The editor
 * validates and snapshots the entire proposed layer before changing history.
 */
export function insertInfographicDiagram(
  history: InfographicEditorHistory,
  spec: InfographicDiagramSpec,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicEditorHistory {
  const compiled = compileInfographicDiagram(
    history.layer, spec, scene, width, height
  );
  return applyInfographicEdit(history, {
    type: "insert-diagram",
    nodes: compiled.nodes.slice(history.layer.nodes.length),
    links: compiled.links.slice(history.layer.links.length),
  }, scene);
}
