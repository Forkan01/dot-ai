import {DotAliveGeminiFailure,
  type DotAliveGeminiFailureCode} from "@/lib/dotAliveGeminiVisualSearch";
import type {
  DotMeshSchemaSection,DotMeshObjectSchemaIssue,
} from "@/lib/dotMeshGeneralProviderShape";

/**
 * Strict allowlist of local validation failure categories. Never send a
 * provider body, model output, untrusted string, or exception message to
 * the browser. Unrecognized failures remain the generic safe category.
 */
export const DOT_MESH_GENERAL_REJECTION_CODES=[
  "dot-mesh-json-rejected",
  "dot-mesh-schema-rejected",
  "dot-mesh-text-rejected",
  "dot-mesh-geometry-rejected",
  "dot-mesh-links-rejected",
  "dot-mesh-motion-rejected",
  "dot-mesh-bounds-rejected",
  "dot-mesh-budget-rejected",
  "dot-mesh-quality-rejected",
  "dot-mesh-semantic-rejected",
] as const;
export type DotMeshGeneralRejectionCode=
  typeof DOT_MESH_GENERAL_REJECTION_CODES[number];

/** A finite, non-sensitive section tag for schema rejection only. */
export class DotMeshGeneralSchemaFailure extends DotAliveGeminiFailure{
  readonly schemaSection:DotMeshSchemaSection;
  readonly objectIssue:DotMeshObjectSchemaIssue;
  constructor(
    section:DotMeshSchemaSection,
    objectIssue:DotMeshObjectSchemaIssue="unknown",
  ){
    super("dot-mesh-schema-rejected");
    this.name="DotMeshGeneralSchemaFailure";
    this.schemaSection=section;
    this.objectIssue=section==="object"?objectIssue:"unknown";
  }
}

const exactMessages:Readonly<Record<string,DotMeshGeneralRejectionCode>>={
  "DOT semantic plan expects a JSON record":"dot-mesh-semantic-rejected",
  "DOT semantic plan has unexpected or missing fields":"dot-mesh-semantic-rejected",
  "DOT semantic plan text outside safe bounds":"dot-mesh-semantic-rejected",
  "DOT semantic plan invalid concept ID":"dot-mesh-semantic-rejected",
  "DOT semantic plan identity or question mismatch":"dot-mesh-semantic-rejected",
  "DOT semantic plan exceeds concept/link budget":"dot-mesh-semantic-rejected",
  "DOT semantic plan unknown concept role":"dot-mesh-semantic-rejected",
  "DOT semantic plan duplicate/reserved concept ID":"dot-mesh-semantic-rejected",
  "DOT semantic plan invalid relationship reference":"dot-mesh-semantic-rejected",
  "DOT semantic plan unknown relationship":"dot-mesh-semantic-rejected",
  "DOT semantic plan duplicate relationship":"dot-mesh-semantic-rejected",
  "DOT semantic plan JSON length outside budget":"dot-mesh-semantic-rejected",
  "DOT semantic plan invalid JSON":"dot-mesh-semantic-rejected",
  "DOT semantic relationship outside safe layout":"dot-mesh-semantic-rejected",
  "DOT semantic caption cannot be represented safely":"dot-mesh-semantic-rejected",
  "DOT general plan outside JSON budget":"dot-mesh-json-rejected",
  "DOT general provider returned malformed JSON":"dot-mesh-json-rejected",
  "DOT general plan expects a JSON object":"dot-mesh-schema-rejected",
  "DOT general plan unexpected/missing JSON field":"dot-mesh-schema-rejected",
  "DOT general scene identity or duration mismatch":"dot-mesh-schema-rejected",
  "DOT general recipe requires a safe scene ID":"dot-mesh-schema-rejected",
  "DOT G5 proposal requires a JSON record":"dot-mesh-schema-rejected",
  "DOT G5 unsupported or missing JSON field":"dot-mesh-schema-rejected",
  "DOT G5 invalid recipe identity or version":"dot-mesh-schema-rejected",
  "DOT G5 invalid semantic ID":"dot-mesh-schema-rejected",
  "DOT G5 unknown mesh operation":"dot-mesh-geometry-rejected",
  "DOT G5 cubic requires 4 control points":"dot-mesh-geometry-rejected",
  "DOT G5 invalid mesh color":"dot-mesh-geometry-rejected",
  "DOT G5 numeric dimension out of bounds":"dot-mesh-bounds-rejected",
  "DOT G5 array outside construction budget":"dot-mesh-budget-rejected",
  "DOT G5 mesh output exceeds safe scene budget":"dot-mesh-budget-rejected",
  "DOT G5 repeated semantic identity":"dot-mesh-links-rejected",
  "DOT G5 unsupported geometric constraint":"dot-mesh-links-rejected",
  "DOT G4 duplicate object":"dot-mesh-links-rejected",
  "DOT G4 invalid or duplicate port reference":"dot-mesh-links-rejected",
  "DOT G4 unknown named connector port":"dot-mesh-links-rejected",
  "DOT G4 unknown owner or duplicate part":"dot-mesh-links-rejected",
  "DOT G4 multiple driving gears per object":"dot-mesh-links-rejected",
  "DOT G4 meshing gears require equal module":"dot-mesh-links-rejected",
  "DOT G4 gear pitch centers do not match":"dot-mesh-links-rejected",
  "DOT G4 meshing gear speed ratios do not match tooth counts":"dot-mesh-links-rejected",
  "DOT G4 port dimensions violate constraint":"dot-mesh-links-rejected",
  "DOT G4 contact needs an existing box part":"dot-mesh-links-rejected",
  "DOT G4 connector does not meet box mesh":"dot-mesh-links-rejected",
  "DOT G4 unsupported geometric constraint":"dot-mesh-links-rejected",
  "DOT G4 nonfinite object transform":"dot-mesh-bounds-rejected",
  "DOT G4 recipe animation leaves design stage":"dot-mesh-bounds-rejected",
  "DOT general plan unsafe educational caption":"dot-mesh-text-rejected",
  "DOT general scene contains placeholder objects":"dot-mesh-text-rejected",
  "DOT G5 unsafe or invalid text":"dot-mesh-text-rejected",
  "DOT general plan requires four timed educational stages":"dot-mesh-motion-rejected",
  "DOT general explanation timing must be canonical":"dot-mesh-motion-rejected",
  "DOT general motion count outside safe budget":"dot-mesh-motion-rejected",
  "DOT general motion outside bounded format":"dot-mesh-motion-rejected",
  "DOT general motion cannot mix transform kinds":"dot-mesh-motion-rejected",
  "DOT general repeated animated object":"dot-mesh-motion-rejected",
  "DOT general motion targets unsupported object":"dot-mesh-motion-rejected",
  "DOT general motion would disconnect a mechanical link or constraint":"dot-mesh-links-rejected",
  "DOT general rotation requires a stable surface":"dot-mesh-motion-rejected",
  "DOT general animation emitted nonfinite transform":"dot-mesh-bounds-rejected",
  "DOT general animation leaves mesh stage":"dot-mesh-bounds-rejected",
  "DOT general mesh/particle budget exceeded":"dot-mesh-budget-rejected",
  "DOT mesh general scene fails deterministic visual checks":"dot-mesh-quality-rejected",
};

export function classifyDotMeshGeneralFailure(
  error:unknown,
):DotAliveGeminiFailureCode{
  if(!(error instanceof RangeError))return "dot-plan-rejected";
  return exactMessages[error.message]??"dot-plan-rejected";
}
