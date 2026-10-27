import { ahRecipeById } from "./semanticDotRecipeCatalog";
import { validateAhSemanticRecipe, type AhSemanticRecipeV1 } from "./semanticDotRecipes";
import { prepareAjDotSource, compileAjDotProfile, type AjDeviceProfile, type AjDotProfile } from "./optimizedDotDensity";

/**
 * C4A — provider-neutral, OFFLINE semantic-intent proposal for a CURATED AH recipe.
 * Not the AM-A JSON schema. No AI-generated geometry in C4A; no automatic approval.
 * Deliberately limited to four catalog objects to test reuse without widening V1.
 */
export type C4View = "symbolic-overview" | "semantic-focus";
export type C4Relation = Readonly<{
  from: string;
  to: string;
  relation: "associated-with";
}>;
export type C4SemanticPlanV1 = Readonly<{
  format: "dot-semantic-object-intent";
  version: 1;
  topic: string;
  recipeId: string;
  view: C4View;
  focusPartId: string;
  learningOrder: readonly string[];
  relationships: readonly C4Relation[];
}>;
export type C4ValidatedProposal = Readonly<{
  format: "dot-semantic-object-review";
  version: 1;
  plan: C4SemanticPlanV1;
  recipe: AhSemanticRecipeV1;
  status: "review-required";
  provenance: "curated-ah";
  humanVisualReviewRequired: true;
  scienceVerified: false;
  providerVerified: false;
  readOnly: true;
  providerRequests: 0;
  sceneMutations: 0;
}>;

const IDENTIFIER = /^[a-z][a-z0-9-]{0,47}$/;
const TEXT_UNSAFE = /[<>{}\u0000-\u001f\u007f]/;
const MAX_JSON_LENGTH = 12000;

function record(value: unknown, fields: readonly string[]): Record<string,unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    throw new RangeError("C4 requires a plain record");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Object.keys(descriptors);
  if (keys.length !== fields.length ||
      fields.some(field => !Object.hasOwn(descriptors,field)) ||
      keys.some(key => !fields.includes(key) || !Object.hasOwn(descriptors[key],"value"))) {
    throw new RangeError("C4 unexpected, missing or accessor-backed field");
  }
  return value as Record<string,unknown>;
}
function id(value: unknown): string {
  if (typeof value !== "string" || !IDENTIFIER.test(value)) {
    throw new RangeError("C4 invalid identifier");
  }
  return value;
}
function safeTopic(value: unknown): string {
  if (typeof value !== "string" || value.trim() !== value ||
      value.length < 8 || value.length > 120 || TEXT_UNSAFE.test(value)) {
    throw new RangeError("C4 unsafe topic");
  }
  return value;
}
function denseArray(raw: unknown, min: number, max: number): readonly unknown[] {
  if (!Array.isArray(raw) || Object.getPrototypeOf(raw) !== Array.prototype ||
      raw.length < min || raw.length > max) {
    throw new RangeError("C4 invalid array");
  }
  for (let i = 0; i < raw.length; i++) {
    const property = Object.getOwnPropertyDescriptor(raw,String(i));
    if (!property || !Object.hasOwn(property,"value")) {
      throw new RangeError("C4 sparse or computed array item");
    }
  }
  return raw;
}

/**
 * A model may eventually produce this intent JSON, but it is always untrusted.
 * C4A does NOT generate new shapes, infer physics, or accept arbitrary recipe IDs.
 */
export function validateC4SemanticPlan(raw: unknown): C4ValidatedProposal {
  const value = record(raw, [
    "format","version","topic","recipeId","view","focusPartId","learningOrder","relationships",
  ]);
  if (value.format !== "dot-semantic-object-intent" || value.version !== 1) {
    throw new RangeError("C4 unsupported version or format");
  }
  const recipeId = id(value.recipeId);
  // Only already curated and validated geometry may be resolved in C4A.
  const recipe = validateAhSemanticRecipe(ahRecipeById(recipeId));
  const partIds = recipe.parts.map(part => part.id);
  const ids = new Set(partIds);
  const view = value.view;
  if (view !== "symbolic-overview" && view !== "semantic-focus") {
    throw new RangeError("C4 unknown viewpoint");
  }
  const focusPartId = id(value.focusPartId);
  if (!ids.has(focusPartId)) {
    throw new RangeError("C4 focus is not a known semantic part");
  }

  const sequence = denseArray(value.learningOrder,partIds.length,partIds.length)
    .map(entry => id(entry));
  if (new Set(sequence).size !== partIds.length ||
      sequence.some(partId => !ids.has(partId))) {
    throw new RangeError("C4 learning order must cover each curated part once");
  }

  const rawLinks = denseArray(value.relationships,0,12);
  const seen = new Set<string>();
  const relationships: C4Relation[] = rawLinks.map(rawLink => {
    const relation = record(rawLink,["from","to","relation"]);
    const from = id(relation.from);
    const to = id(relation.to);
    if (!ids.has(from) || !ids.has(to) || from === to ||
        relation.relation !== "associated-with") {
      throw new RangeError("C4 unsupported or ungrounded semantic relationship");
    }
    const key = from + ">" + to;
    if (seen.has(key)) throw new RangeError("C4 duplicate semantic relation");
    seen.add(key);
    return {from,to,relation:"associated-with" as const};
  });
  const plan: C4SemanticPlanV1 = {
    format:"dot-semantic-object-intent",
    version:1,
    topic:safeTopic(value.topic),
    recipeId,
    view,
    focusPartId,
    learningOrder:sequence,
    relationships,
  };
  return {
    format:"dot-semantic-object-review",
    version:1,
    plan,recipe,
    status:"review-required",
    provenance:"curated-ah",
    humanVisualReviewRequired:true,
    scienceVerified:false,
    providerVerified:false,
    readOnly:true,
    providerRequests:0,
    sceneMutations:0,
  };
}
export function parseC4SemanticPlanJson(text: string): C4ValidatedProposal {
  if (typeof text !== "string" || text.length < 2 || text.length > MAX_JSON_LENGTH ||
      !text.trim().startsWith("{") || !text.trim().endsWith("}")) {
    throw new RangeError("C4 expected a bounded JSON object");
  }
  return validateC4SemanticPlan(JSON.parse(text) as unknown);
}

/** Explicit local preview ONLY: AH/AJ outputs are never accepted/saved scenes. */
export function previewC4SemanticPlan(
  proposal: C4ValidatedProposal, profile: AjDeviceProfile = "mobile",
): AjDotProfile {
  if (proposal.status !== "review-required" || proposal.provenance !== "curated-ah" ||
      proposal.providerRequests !== 0 || proposal.sceneMutations !== 0 ||
      proposal.humanVisualReviewRequired !== true ||
      proposal.scienceVerified !== false || proposal.providerVerified !== false ||
      proposal.readOnly !== true) {
    throw new RangeError("C4 preview requires a validated unapproved proposal");
  }
  const rechecked = validateC4SemanticPlan(proposal.plan);
  if (JSON.stringify(rechecked.recipe) !== JSON.stringify(proposal.recipe)) {
    throw new RangeError("C4 preview recipe mismatch");
  }
  if (profile !== "desktop" && profile !== "balanced" && profile !== "mobile") {
    throw new RangeError("C4 unknown device profile");
  }
  return compileAjDotProfile(prepareAjDotSource(rechecked.recipe),profile);
}
