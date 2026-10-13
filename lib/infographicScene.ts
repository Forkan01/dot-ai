import type { DotSceneDocumentV1 } from "@/lib/sceneSerialization";
import type { DotProjectDocumentV1 } from "@/lib/sceneProjectSerialization";
import type {
  DotSequenceProjectDocumentV2,
  LoadedSequenceProject,
} from "@/lib/sceneSequencePersistence";

/**
 * T24-A RED — a separately versioned infographic envelope over the
 * unchanged T16/T17/T18 persisted scene and project formats.
 *
 * Infographic nodes are semantic overlay objects, never additional
 * VisualObject instances or particle groups. No AI or renderer calls here.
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

/**
 * RED: create a deterministic wrapper while strictly validating baseProject
 * through T18's existing legacy-aware project importer. No source mutation.
 */
export function serializeDotInfographicDocument(
  _baseProjectJson: string,
  _layer: DotInfographicLayerV1,
  _width: number,
  _height: number
): string {
  throw new Error("T24-A RED: implement infographic document serialization");
}

/**
 * RED: import only a versioned dot-infographic envelope, deeply validate
 * semantic nodes/links and restore underlying T16/T17/T18 state atomically.
 */
export function deserializeDotInfographicDocument(
  _json: string,
  _width: number,
  _height: number
): LoadedDotInfographicDocument {
  throw new Error("T24-A RED: implement infographic document deserialization");
}
