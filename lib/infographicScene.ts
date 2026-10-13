import type { DotSceneDocumentV1 } from "@/lib/sceneSerialization";
import type { DotProjectDocumentV1 } from "@/lib/sceneProjectSerialization";
import {
  deserializeSequenceProject,
  type DotSequenceProjectDocumentV2,
  type LoadedSequenceProject,
} from "@/lib/sceneSequencePersistence";

/**
 * T24 — a separately versioned, additive semantic infographic envelope
 * over unchanged T16/T17/T18 project formats.
 *
 * No new particle owners are created. Rendering, layout, AI planning and
 * interaction are deliberately outside this initial persistence contract.
 */
export interface InfographicBoxV1 {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface InfographicTextNodeV1 {
  readonly id: string;
  readonly kind: "text";
  readonly text: string;
  readonly role: "heading" | "body" | "caption";
  readonly box: InfographicBoxV1;
}

export interface InfographicPanelNodeV1 {
  readonly id: string;
  readonly kind: "panel";
  readonly role: "group" | "step" | "callout";
  readonly box: InfographicBoxV1;
}

export interface InfographicPrimitiveRefNodeV1 {
  readonly id: string;
  readonly kind: "primitive-ref";
  readonly role: "illustration" | "example";
  readonly objectId: string;
}

export type InfographicNodeV1 =
  | InfographicTextNodeV1
  | InfographicPanelNodeV1
  | InfographicPrimitiveRefNodeV1;

export interface InfographicLinkV1 {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly relation: "explains" | "flows-to" | "causes" | "compares-with";
}

export interface DotInfographicLayerV1 {
  readonly nodes: readonly InfographicNodeV1[];
  readonly links: readonly InfographicLinkV1[];
}

export interface DotInfographicDocumentV1 {
  readonly format: "dot-infographic";
  readonly version: 1;
  readonly baseProject:
    | DotSceneDocumentV1
    | DotProjectDocumentV1
    | DotSequenceProjectDocumentV2;
  readonly infographic: DotInfographicLayerV1;
}

export interface LoadedDotInfographicDocument {
  readonly base: LoadedSequenceProject;
  readonly layer: DotInfographicLayerV1;
  readonly sourceFormat: LoadedSequenceProject["sourceVersion"];
}

const MAX_DOCUMENT_LENGTH = 2_000_000;
const MAX_NODES = 128;
const MAX_LINKS = 256;
const MAX_TEXT_LENGTH = 2_048;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const TEXT_ROLES = ["heading", "body", "caption"] as const;
const PANEL_ROLES = ["group", "step", "callout"] as const;
const REF_ROLES = ["illustration", "example"] as const;
const LINK_RELATIONS = [
  "explains", "flows-to", "causes", "compares-with",
] as const;

function record(value: unknown, name: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" ||
      Array.isArray(value)) {
    throw new RangeError(name + " must be an object");
  }
  return value as Record<string, unknown>;
}

function exactFields(
  value: Record<string, unknown>,
  fields: readonly string[],
  name: string
): void {
  const allowed = new Set(fields);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new RangeError("Unexpected " + name + " field: " + key);
    }
  }
  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      throw new RangeError("Missing " + name + " field: " + field);
    }
  }
}

function safeId(value: unknown, name: string): string {
  if (typeof value !== "string" || !SAFE_ID.test(value)) {
    throw new RangeError("Invalid " + name + " ID");
  }
  return value;
}

function allowedValue<T extends string>(
  value: unknown,
  options: readonly T[],
  name: string
): T {
  if (typeof value !== "string" ||
      !options.includes(value as T)) {
    throw new RangeError("Invalid or unsupported " + name);
  }
  return value as T;
}

function validViewport(width: number, height: number): void {
  if (typeof width !== "number" || !Number.isFinite(width) || width <= 0 ||
      typeof height !== "number" || !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic viewport dimensions must be positive and finite");
  }
}

function boundedJSON(json: string, name: string): unknown {
  if (typeof json !== "string" || json.trim().length === 0 ||
      json.length > MAX_DOCUMENT_LENGTH) {
    throw new RangeError(name + " JSON exceeds the size limit or is empty");
  }
  try {
    return JSON.parse(json) as unknown;
  } catch {
    throw new RangeError("Invalid " + name + " JSON");
  }
}

function cleanBox(value: unknown): InfographicBoxV1 {
  const box = record(value, "Infographic box");
  exactFields(box, ["x", "y", "width", "height"], "box");
  const { x, y, width, height } = box;
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0 ||
      typeof y !== "number" || !Number.isFinite(y) || y < 0 ||
      typeof width !== "number" || !Number.isFinite(width) || width <= 0 ||
      typeof height !== "number" || !Number.isFinite(height) || height <= 0 ||
      x + width > 1 || y + height > 1) {
    throw new RangeError("Infographic box has invalid normalized coordinates or dimensions");
  }
  return { x, y, width, height };
}

function cleanNode(
  value: unknown,
  visualObjectIds: ReadonlySet<string>
): InfographicNodeV1 {
  const node = record(value, "Infographic node");
  const id = safeId(node.id, "node");
  const kind = node.kind;

  if (kind === "text") {
    exactFields(node, ["id", "kind", "text", "role", "box"], "node");
    if (typeof node.text !== "string" ||
        node.text.trim().length === 0 ||
        node.text.length > MAX_TEXT_LENGTH) {
      throw new RangeError("Infographic text must be nonempty and at most 2048 characters");
    }
    return {
      id,
      kind,
      text: node.text,
      role: allowedValue(node.role, TEXT_ROLES, "text role"),
      box: cleanBox(node.box),
    };
  }

  if (kind === "panel") {
    exactFields(node, ["id", "kind", "role", "box"], "node");
    return {
      id,
      kind,
      role: allowedValue(node.role, PANEL_ROLES, "panel role"),
      box: cleanBox(node.box),
    };
  }

  if (kind === "primitive-ref") {
    exactFields(node, ["id", "kind", "role", "objectId"], "node");
    if (typeof node.objectId !== "string" ||
        !visualObjectIds.has(node.objectId)) {
      throw new RangeError("Unknown or invalid visual object reference");
    }
    return {
      id,
      kind,
      role: allowedValue(node.role, REF_ROLES, "primitive reference role"),
      objectId: node.objectId,
    };
  }

  throw new RangeError("Unsupported infographic node kind");
}

function cleanLayer(
  value: unknown,
  visualObjectIds: ReadonlySet<string>
): DotInfographicLayerV1 {
  const input = record(value, "Infographic layer");
  exactFields(input, ["nodes", "links"], "infographic");
  if (!Array.isArray(input.nodes) || input.nodes.length > MAX_NODES) {
    throw new RangeError("Infographic node limit exceeded or invalid node array");
  }
  if (!Array.isArray(input.links) || input.links.length > MAX_LINKS) {
    throw new RangeError("Infographic link limit exceeded or invalid link array");
  }

  const ids = new Set<string>();
  const nodes = input.nodes.map((value: unknown) => {
    const node = cleanNode(value, visualObjectIds);
    if (ids.has(node.id)) {
      throw new RangeError("Duplicate infographic node ID");
    }
    ids.add(node.id);
    return node;
  });

  const linkIds = new Set<string>();
  const links: InfographicLinkV1[] = input.links.map((value: unknown) => {
    const link = record(value, "Infographic link");
    exactFields(link, ["id", "from", "to", "relation"], "link");
    const id = safeId(link.id, "link");
    if (linkIds.has(id)) {
      throw new RangeError("Duplicate infographic link ID");
    }
    linkIds.add(id);

    const from = safeId(link.from, "link endpoint");
    const to = safeId(link.to, "link endpoint");
    if (!ids.has(from) || !ids.has(to)) {
      throw new RangeError("Unknown infographic link endpoint reference");
    }
    if (from === to) {
      throw new RangeError("Infographic self-links are unsupported");
    }
    return {
      id,
      from,
      to,
      relation: allowedValue(link.relation, LINK_RELATIONS, "link relation"),
    };
  });

  return { nodes, links };
}


/**
 * Validate and independently copy the semantic overlay against live DOT
 * object identities. Reuses the exact same strict rules as T24 persistence,
 * so rendering cannot accidentally accept a second, weaker schema.
 */
export function validateDotInfographicLayerV1(
  layer: DotInfographicLayerV1,
  visualObjectIds: ReadonlySet<string>
): DotInfographicLayerV1 {
  return cleanLayer(layer, visualObjectIds);
}

/**
 * Copy the persisted document as JSON data after it has been validated by
 * the legacy sequence project loader. The historical storage shapes and dot
 * counters are preserved; whitespace in the source JSON is not preserved.
 */
function restoreBase(
  baseProject: unknown,
  width: number,
  height: number
): { baseProject: DotInfographicDocumentV1["baseProject"];
     loaded: LoadedSequenceProject } {
  const project = record(baseProject, "Infographic base project");
  const baseJson = JSON.stringify(project);
  if (baseJson.length > MAX_DOCUMENT_LENGTH) {
    throw new RangeError("Infographic base project exceeds the size limit");
  }

  const loaded = deserializeSequenceProject(baseJson, width, height);
  return {
    baseProject: project as unknown as DotInfographicDocumentV1["baseProject"],
    loaded,
  };
}

/**
 * Strictly serialize an opt-in infographic envelope. A caller cannot use it
 * to alter a T16/T17/T18 format, animation, particle owner or dot ID.
 */
export function serializeDotInfographicDocument(
  baseProjectJson: string,
  layer: DotInfographicLayerV1,
  width: number,
  height: number
): string {
  validViewport(width, height);
  const source = boundedJSON(baseProjectJson, "base project");
  const { baseProject, loaded } = restoreBase(source, width, height);
  const objectIds = new Set(
    loaded.editor.scene.objects.map((object) => object.id)
  );
  const infographic = cleanLayer(layer, objectIds);
  const document: DotInfographicDocumentV1 = {
    format: "dot-infographic",
    version: 1,
    baseProject,
    infographic,
  };
  const json = JSON.stringify(document);
  if (json.length > MAX_DOCUMENT_LENGTH) {
    throw new RangeError("Infographic document exceeds the size limit");
  }
  return json;
}

/**
 * Strictly parse and restore the entire infographic and source scene.
 * This is atomic and does not modify storage or active scene state.
 */
export function deserializeDotInfographicDocument(
  json: string,
  width: number,
  height: number
): LoadedDotInfographicDocument {
  validViewport(width, height);
  const input = record(boundedJSON(json, "infographic"), "Infographic document");
  if (input.format !== "dot-infographic") {
    throw new RangeError("Unsupported infographic format");
  }
  if (input.version !== 1) {
    throw new RangeError("Unsupported infographic version");
  }
  exactFields(input, ["format", "version", "baseProject", "infographic"], "infographic document");

  const { loaded } = restoreBase(input.baseProject, width, height);
  const objectIds = new Set(
    loaded.editor.scene.objects.map((object) => object.id)
  );
  const layer = cleanLayer(input.infographic, objectIds);

  return {
    base: loaded,
    layer,
    sourceFormat: loaded.sourceVersion,
  };
}
