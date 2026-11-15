import {
  DOT_MESH_HOME_EXAMPLES,resolveDotMeshHomeTopic,
} from "@/lib/dotMeshHomeRouting";
import {DOT_GENERAL_OFFLINE_FAMILIES} from "@/lib/dotMeshGeneralOffline";
import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import {validateDotGeneralQuestion} from "@/lib/dotMeshGeneralPlan";

/**
 * One user prompt, two explicitly selected generation engines.
 * Selection never performs a network request or silently changes
 * the requested renderer. The server endpoint validates each plan
 * again under its OWN schema.
 */
export type DotGenerationMode="particles"|"mesh";
export const DOT_GENERATION_OPTIONS=[
  {mode:"particles",label:"DOT Particles",
    description:"DOT point-based objects and flowing animations"},
  {mode:"mesh",label:"DOT Mesh",
    description:"Solid meshes, component geometry and animations"},
] as const;
export type DotGenerationRoute=
  | {readonly kind:"particles";readonly question:string}
  | {readonly kind:"mesh-mechanism";readonly topic:DotMeshG5Topic}
  | {readonly kind:"mesh-general";readonly question:string};

export const DOT_PARTICLE_EXAMPLES=[
  {label:"Photosynthesis",question:"How does photosynthesis work?"},
  {label:"Bicycle rim brakes",question:"How do bicycle brakes work?"},
] as const;

/**
 * One stable set of sample QUESTIONS for both selectable engines.
 * The samples are not engine-bound presets: clicking one routes the
 * question through the CURRENTLY SELECTED generator, just like Submit.
 * Deduplicate photosynthesis, which is authored for both engines.
 *
 * The home sample rail is always a single non-wrapping row, so adding
 * or switching engine modes cannot change its vertical footprint.
 */
export const DOT_HOME_SAMPLE_QUESTIONS:ReadonlyArray<{
  readonly label:string;
  readonly question:string;
}>=[
  ...DOT_MESH_HOME_EXAMPLES.map(({label,question})=>({label,question})),
  ...DOT_GENERAL_OFFLINE_FAMILIES.map(({label,prompt})=>({
    label,question:prompt,
  })),
  ...DOT_PARTICLE_EXAMPLES.filter(({question})=>
    !DOT_MESH_HOME_EXAMPLES.some(item=>item.question===question)&&
    !DOT_GENERAL_OFFLINE_FAMILIES.some(item=>item.prompt===question),
  ),
];

export function resolveDotGenerationRoute(
  input:string,mode:DotGenerationMode,
):DotGenerationRoute{
  const question=validateDotGeneralQuestion(input.trim());
  if(mode==="particles")return {kind:"particles",question};
  if(mode!=="mesh")throw new RangeError("Unknown DOT generation engine");
  const topic=resolveDotMeshHomeTopic(question);
  return topic
    ?{kind:"mesh-mechanism",topic}
    :{kind:"mesh-general",question};
}
