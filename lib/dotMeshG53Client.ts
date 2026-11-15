import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import {
  parseDotMeshG53Proposal,type DotMeshG53Accepted,
} from "@/lib/dotMeshG53UnifiedPlan";

const ENDPOINT="/api/ai/mesh/experience";
export interface DotMeshG53Readiness {
  readonly enabled:boolean;
  readonly configuredModel:string|null;
}
/** No-cost local readiness. NEVER contacts a Gemini model. */
export async function dotMeshG53Readiness(
  fetchImpl:typeof fetch=fetch,
):Promise<DotMeshG53Readiness>{
  const disabled:DotMeshG53Readiness={enabled:false,configuredModel:null};
  try{
    const r=await fetchImpl(ENDPOINT,{
      method:"GET",credentials:"same-origin",cache:"no-store",
    });
    if(!r.ok)return disabled;
    const d:unknown=await r.json();
    if(!d||typeof d!=="object"||
       !("mode" in d)||d.mode!=="dot-mesh-experience"){
      return disabled;
    }
    return {
      enabled:"enabled" in d&&d.enabled===true,
      configuredModel:"configuredModel" in d&&
        typeof d.configuredModel==="string"&&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(d.configuredModel)
        ?d.configuredModel:null,
    };
  }catch{return disabled;}
}
/**
 * Invoke ONLY on a direct, checkbox-confirmed click.
 * One upstream Gemini call can be billable, even on failure.
 * No automatic retries, fallback content or response persistence.
 */
export async function requestDotMeshG53Experience(
  topic:DotMeshG5Topic,fetchImpl:typeof fetch=fetch,
):Promise<DotMeshG53Accepted>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("Unsupported unified experience topic");
  }
  let response:Response;
  try{
    response=await fetchImpl(ENDPOINT,{
      method:"POST",
      headers:{"content-type":"application/json"},
      credentials:"same-origin",cache:"no-store",
      body:JSON.stringify({topic,confirmCost:true}),
      signal:AbortSignal.timeout(60000),
    });
  }catch{
    throw new Error("Unified request failed or timed out. Review API usage before any retry.");
  }
  if(!response.ok){
    let code=response.status===429?"cooldown":"request-rejected";
    try{
      const d:unknown=await response.json();
      if(d&&typeof d==="object"&&
         "code" in d&&typeof d.code==="string"&&
         /^(provider-(?:400|401|403|404|429|500|502|503|504|5xx|other)|response-(?:oversize|invalid|incomplete)|network-or-timeout|dot-plan-rejected)$/.test(d.code)){
        code=d.code;
      }
    }catch{/* Provider diagnostic bodies are untrusted. */}
    throw new Error("Unified Gemini experience failed ("+code+
      "). No retry was made. Check provider usage before trying again.");
  }
  let json:unknown;
  try{json=await response.json();}
  catch{throw new Error("Unified scene response was not valid JSON.");}
  if(!json||typeof json!=="object"||
     !("mode" in json)||json.mode!=="dot-mesh-experience"||
     !("topic" in json)||json.topic!==topic||
     !("source" in json)||json.source!=="gemini"||
     !("modelProposedGeometry" in json)||json.modelProposedGeometry!==true||
     !("modelProposedAnimation" in json)||json.modelProposedAnimation!==true||
     !("engineValidated" in json)||json.engineValidated!==true||
     !("visualReviewRequired" in json)||json.visualReviewRequired!==true||
     !("experience" in json)){
    throw new Error("Unified visual response envelope was rejected.");
  }
  // Even a successful HTTP status is not trusted; compile the REAL
  // proposed geometry and animation together again in the browser.
  return parseDotMeshG53Proposal(json.experience,topic);
}
