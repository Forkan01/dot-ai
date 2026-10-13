import { createMultiObjectScene, type MultiObjectScene } from "@/lib/multiObjectScenes";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicBoxV1,
  type InfographicLinkV1,
  type InfographicNodeV1,
} from "@/lib/infographicScene";

/**
 * T24-E — immutable semantic infographic editing.
 *
 * All edits operate on the separate validated infographic layer. The DOT
 * particle scene and T16/T17/T18 persisted source documents are untouched.
 * No network, AI provider, storage API or browser dependency exists here.
 */
export type InfographicEditAction =
  | { readonly type: "add-node"; readonly node: InfographicNodeV1 }
  | { readonly type: "edit-text"; readonly nodeId: string; readonly text: string }
  | { readonly type: "set-box"; readonly nodeId: string; readonly box: InfographicBoxV1 }
  | { readonly type: "apply-layout"; readonly boxes: readonly { readonly nodeId: string; readonly box: InfographicBoxV1 }[] }
  | { readonly type: "insert-diagram"; readonly nodes: readonly InfographicNodeV1[]; readonly links: readonly InfographicLinkV1[] }
  | { readonly type: "remove-node"; readonly nodeId: string }
  | { readonly type: "add-link"; readonly link: InfographicLinkV1 }
  | { readonly type: "remove-link"; readonly linkId: string }
  | { readonly type: "select-node"; readonly nodeId: string | null };

export interface InfographicEditorHistory {
  readonly layer: DotInfographicLayerV1;
  readonly selectedNodeId: string | null;
  readonly past: readonly DotInfographicLayerV1[];
  readonly future: readonly DotInfographicLayerV1[];
}

export const INFOGRAPHIC_UNDO_LIMIT = 32;

function validateLayer(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): DotInfographicLayerV1 {
  const objects = createMultiObjectScene(scene).objects;
  const validIds = new Set(objects.map((object) => object.id));
  return validateDotInfographicLayerV1(layer, validIds);
}

function validateHistory(
  history: InfographicEditorHistory,
  scene: MultiObjectScene
): DotInfographicLayerV1 {
  if (!history || typeof history !== "object" ||
      !Array.isArray(history.past) || !Array.isArray(history.future) ||
      history.past.length > INFOGRAPHIC_UNDO_LIMIT ||
      history.future.length > INFOGRAPHIC_UNDO_LIMIT) {
    throw new RangeError("Invalid infographic editor history");
  }
  const layer = validateLayer(history.layer, scene);
  if (history.selectedNodeId !== null &&
      (typeof history.selectedNodeId !== "string" ||
       !layer.nodes.some((node) => node.id === history.selectedNodeId))) {
    throw new RangeError("Selected infographic node does not exist");
  }
  return layer;
}

function findNode(
  layer: DotInfographicLayerV1,
  nodeId: string
): InfographicNodeV1 {
  const node = layer.nodes.find((item) => item.id === nodeId);
  if (!node) throw new RangeError("Infographic node ID does not exist");
  return node;
}

function equalBox(a: InfographicBoxV1, b: InfographicBoxV1): boolean {
  return a.x === b.x && a.y === b.y &&
    a.width === b.width && a.height === b.height;
}

/** Construct a deep-detached, strictly validated editor state. */
export function createInfographicEditor(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): InfographicEditorHistory {
  return {
    layer: validateLayer(layer, scene),
    selectedNodeId: null,
    past: [],
    future: [],
  };
}

/**
 * Validate the entire proposed semantic scene before committing any change.
 * Invalid actions throw before modifying the input history; selecting a node
 * and no-op updates never create an undo snapshot.
 */
export function applyInfographicEdit(
  history: InfographicEditorHistory,
  action: InfographicEditAction,
  scene: MultiObjectScene
): InfographicEditorHistory {
  const current = validateHistory(history, scene);
  if (!action || typeof action !== "object") {
    throw new RangeError("Invalid infographic edit action");
  }

  if (action.type === "select-node") {
    if (action.nodeId !== null) findNode(current, action.nodeId);
    if (action.nodeId === history.selectedNodeId) return history;
    return { ...history, selectedNodeId: action.nodeId };
  }

  let nodes: readonly InfographicNodeV1[] = current.nodes;
  let links: readonly InfographicLinkV1[] = current.links;
  let selectedNodeId = history.selectedNodeId;

  switch (action.type) {
    case "add-node":
      nodes = [...nodes, action.node];
      break;

    case "edit-text": {
      const node = findNode(current, action.nodeId);
      if (node.kind !== "text") {
        throw new RangeError("Cannot edit text on a non-text node");
      }
      if (node.text === action.text) return history;
      nodes = nodes.map((item) => item.id === action.nodeId
        ? { ...node, text: action.text }
        : item);
      break;
    }

    case "set-box": {
      const node = findNode(current, action.nodeId);
      if (node.kind === "primitive-ref") {
        throw new RangeError("Cannot set box on primitive-reference node");
      }
      if (action.box && equalBox(node.box, action.box)) return history;
      nodes = nodes.map((item) => item.id === action.nodeId
        ? { ...node, box: action.box }
        : item);
      break;
    }

    case "apply-layout": {
      // Apply the entire layout as ONE edit. Only existing text/panel boxes
      // may change; IDs, semantic content, links and DOT references stay intact.
      const editable = current.nodes.filter((item) =>
        item.kind !== "primitive-ref"
      );
      if (!Array.isArray(action.boxes) ||
          action.boxes.length !== editable.length) {
        throw new RangeError("Invalid infographic layout box count");
      }
      const byId = new Map<string, InfographicBoxV1>();
      const allowed = new Set(editable.map((item) => item.id));
      for (const entry of action.boxes) {
        if (!entry || !allowed.has(entry.nodeId) ||
            byId.has(entry.nodeId)) {
          throw new RangeError("Invalid or duplicate infographic layout node");
        }
        byId.set(entry.nodeId, entry.box);
      }
      nodes = current.nodes.map((item) =>
        item.kind === "primitive-ref"
          ? item
          : { ...item, box: byId.get(item.id)! }
      );
      if (editable.every((item) =>
        equalBox(item.box, byId.get(item.id)!))) {
        return history;
      }
      break;
    }

    case "insert-diagram": {
      // Generated diagrams are ONE atomic edit: either every node and
      // relationship validates or the original editor history is untouched.
      if (!Array.isArray(action.nodes) || action.nodes.length === 0 ||
          !Array.isArray(action.links)) {
        throw new RangeError("Invalid infographic diagram insertion payload");
      }
      nodes = [...nodes, ...action.nodes];
      links = [...links, ...action.links];
      break;
    }

    case "remove-node":
      findNode(current, action.nodeId);
      nodes = nodes.filter((item) => item.id !== action.nodeId);
      links = links.filter((link) =>
        link.from !== action.nodeId && link.to !== action.nodeId);
      if (selectedNodeId === action.nodeId) selectedNodeId = null;
      break;

    case "add-link":
      links = [...links, action.link];
      break;

    case "remove-link":
      if (!links.some((link) => link.id === action.linkId)) {
        throw new RangeError("Infographic link ID does not exist");
      }
      links = links.filter((link) => link.id !== action.linkId);
      break;

    default:
      throw new RangeError("Unsupported infographic edit action");
  }

  const validated = validateLayer({ nodes, links }, scene);
  return {
    layer: validated,
    selectedNodeId,
    past: [...history.past, current].slice(-INFOGRAPHIC_UNDO_LIMIT),
    future: [],
  };
}

/** Undo an edit and preserve one redo snapshot. Returns the state if empty. */
export function undoInfographicEdit(
  history: InfographicEditorHistory,
  scene: MultiObjectScene
): InfographicEditorHistory {
  const current = validateHistory(history, scene);
  if (history.past.length === 0) return history;
  const last = history.past[history.past.length - 1];
  const layer = validateLayer(last, scene);
  return {
    layer,
    selectedNodeId:
      layer.nodes.some((node) => node.id === history.selectedNodeId)
        ? history.selectedNodeId : null,
    past: history.past.slice(0, -1),
    future: [...history.future, current].slice(-INFOGRAPHIC_UNDO_LIMIT),
  };
}

/** Redo a previously undone edit and restore its undo snapshot. */
export function redoInfographicEdit(
  history: InfographicEditorHistory,
  scene: MultiObjectScene
): InfographicEditorHistory {
  const current = validateHistory(history, scene);
  if (history.future.length === 0) return history;
  const last = history.future[history.future.length - 1];
  const layer = validateLayer(last, scene);
  return {
    layer,
    selectedNodeId:
      layer.nodes.some((node) => node.id === history.selectedNodeId)
        ? history.selectedNodeId : null,
    past: [...history.past, current].slice(-INFOGRAPHIC_UNDO_LIMIT),
    future: history.future.slice(0, -1),
  };
}
