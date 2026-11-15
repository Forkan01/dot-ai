import type {DotMeshG51Plan} from "@/lib/dotMeshG51Animation";
import {parseDotMeshG52Proposal} from "@/lib/dotMeshG52PlanValidation";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";

const ENDPOINT="/api/ai/mesh/animation-plan";
export interface DotMeshG52Readiness {
  readonly enabled:boolean;
  readonly configuredModel:string|null;
}
/** Zero-charge GET. Reports only local configuration, not actual model access. */
export async function dotMeshG52Readiness(
  fetchImpl:typeof fetch=fetch,
):Promise<DotMeshG52Readiness>{
  const inactive={enabled:false,configuredModel:null};
  try{
    const res=await fetchImpl(ENDPOINT,{
      method:"GET",cache:"no-store",credentials:"same-origin",
    });
    if(!res.ok)return inactive;
    const data:unknown=await res.json();
    if(!data||typeof data!=="object"||
       !("mode" in data)||data.mode!=="dot-mesh-animation"){
      return inactive;
    }
    return {
      enabled:"enabled" in data&&data.enabled===true,
      configuredModel:"configuredModel" in data&&
        typeof data.configuredModel==="string"&&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(data.configuredModel)
        ?data.configuredModel:null,
    };
  }catch{return inactive;}
}
/**
 * A real potentially billable POST. Invoke only from the user's direct,
 * checkbox-confirmed click, never from a lifecycle effect or a retry loop.
 */
export async function requestDotMeshG52Animation(
  topic:DotMeshG5Topic,fetchImpl:typeof fetch=fetch,
):Promise<DotMeshG51Plan>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("Unsupported Gemini animation topic");
  }
  let response:Response;
  try{
    response=await fetchImpl(ENDPOINT,{
      method:"POST",cache:"no-store",credentials:"same-origin",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({topic,confirmCost:true}),
      signal:AbortSignal.timeout(60_000),
    });
  }catch{
    throw new Error("Animation request timed out or failed. Check usage before retrying.");
  }
  if(!response.ok){
    let code=response.status===429?"cooldown":"request-rejected";
    try{
      const raw:unknown=await response.json();
      if(raw&&typeof raw==="object"&&"code" in raw&&
         typeof raw.code==="string"&&
         /^(provider-(?:400|401|403|404|429|500|502|503|504|5xx|other)|response-(?:oversize|invalid|incomplete)|network-or-timeout|dot-plan-rejected)$/.test(raw.code)){
        code=raw.code;
      }
    }catch{/* Never expose provider error bodies. */}
    throw new Error("Gemini animation plan failed ("+code+
      "). No retry. Check provider usage before another attempt.");
  }
  let data:unknown;
  try{data=await response.json();}
  catch{throw new Error("Unrecognized Gemini animation response.");}
  if(!data||typeof data!=="object"||
     !("mode" in data)||data.mode!=="dot-mesh-animation"||
     !("topic" in data)||data.topic!==topic||
     !("source" in data)||data.source!=="gemini"||
     !("modelGeneratedPlan" in data)||data.modelGeneratedPlan!==true||
     !("visualReviewRequired" in data)||data.visualReviewRequired!==true||
     !("plan" in data)){
    throw new Error("Untrusted animation response envelope was rejected.");
  }
  // Recompile AGAIN on the client against the same known offline
  // reference scene, not a provider-proposed unverified geometry plan.
  return parseDotMeshG52Proposal(data.plan,topic).plan;
}
