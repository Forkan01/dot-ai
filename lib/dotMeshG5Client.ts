import {
  parseDotMeshG5Proposal,DOT_MESH_G5_TASKS,
  type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import type {DotMeshRecipeV1} from "@/lib/dotMeshG4Recipes";

const ENDPOINT="/api/ai/mesh/generate";
export interface DotMeshG5Readiness {
  readonly enabled:boolean;
  /** Read-only server configuration, NOT verified provider availability. */
  readonly configuredModel:string|null;
}
/** Local GET: zero Gemini requests and no credentials returned. */
export async function dotMeshG5Readiness(
  fetchImpl:typeof fetch=fetch,
):Promise<DotMeshG5Readiness>{
  const unavailable:DotMeshG5Readiness={
    enabled:false,configuredModel:null,
  };
  try{
    const response=await fetchImpl(ENDPOINT,{
      method:"GET",credentials:"same-origin",cache:"no-store",
    });
    if(!response.ok)return unavailable;
    const data:unknown=await response.json();
    if(!data||typeof data!=="object"||
       !("mode" in data)||data.mode!=="dot-mesh-recipe"){
      return unavailable;
    }
    const configuredModel="configuredModel" in data&&
      typeof data.configuredModel==="string"&&
      /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(data.configuredModel)
      ?data.configuredModel:null;
    return {
      enabled:"enabled" in data&&data.enabled===true,
      configuredModel,
    };
  }catch{return unavailable;}
}
export async function dotMeshG5Ready(
  fetchImpl:typeof fetch=fetch,
):Promise<boolean>{
  return (await dotMeshG5Readiness(fetchImpl)).enabled;
}
/**
 * This is the only G5 client function that may dispatch a billable request.
 * It MUST be called from the explicit, cost-acknowledged user click.
 */
export async function requestDotMeshG5(
  topic:DotMeshG5Topic,fetchImpl:typeof fetch=fetch,
):Promise<DotMeshRecipeV1>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("Unsupported experimental mesh topic");
  }
  let response:Response;
  try{
    response=await fetchImpl(ENDPOINT,{
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({topic,confirmCost:true}),
      cache:"no-store",credentials:"same-origin",
      signal:AbortSignal.timeout(60_000),
    });
  }catch{
    throw new Error("Mesh request failed (network or timeout). Check API usage before retrying.");
  }
  if(!response.ok){
    let code=response.status===429?"cooldown":"request-rejected";
    try{
      const raw:unknown=await response.json();
      if(raw&&typeof raw==="object"&&
         "code" in raw&&typeof raw.code==="string"&&
         /^(provider-(?:400|401|403|404|429|500|502|503|504|5xx|other)|response-(?:oversize|invalid|incomplete)|network-or-timeout|dot-plan-rejected)$/.test(raw.code)){
        code=raw.code;
      }
    }catch{/* Do not show provider error bodies. */}
    throw new Error("Gemini mesh request failed ("+code+
      "). No retry was made. Review provider usage before trying again.");
  }
  let data:unknown;
  try{data=await response.json();}
  catch{throw new Error("Mesh response could not be read.");}
  if(!data||typeof data!=="object"||
     !("source" in data)||data.source!=="gemini"||
     !("mode" in data)||data.mode!=="dot-mesh-recipe"||
     !("topic" in data)||data.topic!==topic||
     !("modelGenerated" in data)||data.modelGenerated!==true||
     !("visualReviewRequired" in data)||data.visualReviewRequired!==true||
     !("recipe" in data)){
    throw new Error("Server returned an unrecognized mesh response.");
  }
  try{
    return parseDotMeshG5Proposal(data.recipe,topic);
  }catch{
    throw new Error("DOT rejected the returned mesh recipe during client validation.");
  }
}
