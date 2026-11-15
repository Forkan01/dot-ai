import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";

/**
 * Mesh-first main learning entry: only three independently validated G5
 * recipe families are currently supported. Never silently route an
 * unrelated question into a misleading model scene or a legacy DOT
 * particle animation. No network calls, raw prompt transfer, or guessing.
 */
export const DOT_MESH_HOME_EXAMPLES:ReadonlyArray<{
  readonly topic:DotMeshG5Topic;
  readonly label:string;
  readonly question:string;
}>=[
  {topic:"gearbox",label:"Connected gears",
    question:"How do connected gears transmit rotation?"},
  {topic:"pulley",label:"Lifting pulley",
    question:"How does pulling a cable lift a weight?"},
  {topic:"pipe-network",label:"Branching pipes",
    question:"How does flow split through a branching pipe network?"},
];
const PATTERNS:Readonly<Record<DotMeshG5Topic,RegExp>>={
  gearbox:/\b(?:gears?|gearboxes?|gearbox|cogs?|gearwheels?|toothed[- ]wheels?|meshing[- ]teeth|transmission[- ]gears?)\b/i,
  pulley:/\b(?:pulleys?|hoists?|block[- ]and[- ]tackle)\b/i,
  "pipe-network":/\b(?:pipes?|pipelines?|piping|pipework|pipe[- ]networks?|three[- ]way[- ]junctions?)\b/i,
};
/** Intentionally refuses competing or unsupported mechanisms. */
export function resolveDotMeshHomeTopic(
  raw:string,
):DotMeshG5Topic|null{
  if(typeof raw!=="string")return null;
  const text=raw.trim();
  if(text.length<2||text.length>120||
     /[<>{}\u0000-\u001f\u007f]/.test(text)){
    return null;
  }
  const found=(Object.keys(PATTERNS) as DotMeshG5Topic[])
    .filter(topic=>PATTERNS[topic].test(text));
  return found.length===1?found[0]:null;
}
