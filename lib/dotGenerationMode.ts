import {
  resolveDotMeshHomeTopic,
} from "@/lib/dotMeshHomeRouting";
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
