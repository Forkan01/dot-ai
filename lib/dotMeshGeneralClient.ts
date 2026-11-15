import {
  parseDotMeshGeneralPlan,validateDotGeneralQuestion,
  type DotMeshGeneralCompiled,
} from "@/lib/dotMeshGeneralPlan";
import {assertDotMeshGeneralVisualQuality} from "@/lib/dotMeshGeneralVisualQuality";
const ENDPOINT="/api/ai/mesh/general";
export interface DotMeshGeneralReadiness {
  readonly enabled:boolean;
  readonly model:string|null;
}
export async function dotMeshGeneralReadiness(
  request:typeof fetch=fetch,
):Promise<DotMeshGeneralReadiness>{
  const unavailable={enabled:false,model:null};
  try{
    const response=await request(ENDPOINT,{
      method:"GET",cache:"no-store",credentials:"same-origin",
    });
    if(!response.ok)return unavailable;
    const result:unknown=await response.json();
    if(!result||typeof result!=="object"||
       !("mode" in result)||result.mode!=="dot-mesh-general-experience"){
      return unavailable;
    }
    return {
      enabled:"enabled" in result&&result.enabled===true,
      model:"configuredModel" in result&&
        typeof result.configuredModel==="string"&&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(result.configuredModel)
        ?result.configuredModel:null,
    };
  }catch{return unavailable;}
}
/** Invoke ONLY after a user checks explicit cost approval and clicks. */
export async function requestDotMeshGeneral(
  input:string,request:typeof fetch=fetch,
):Promise<DotMeshGeneralCompiled>{
  const question=validateDotGeneralQuestion(input);
  let response:Response;
  try{
    response=await request(ENDPOINT,{
      method:"POST",
      headers:{"content-type":"application/json"},
      cache:"no-store",credentials:"same-origin",
      body:JSON.stringify({question,confirmCost:true}),
      signal:AbortSignal.timeout(60000),
    });
  }catch{
    throw new Error("General Gemini mesh request timed out. Check usage before any retry.");
  }
  if(!response.ok){
    let code=response.status===429?"cooldown":"request-rejected";
    let cooldownSeconds:number|null=null;
    let schemaSection="unknown";
    let objectIssue="unknown";
    try{
      const data:unknown=await response.json();
      if(response.status===429&&data&&typeof data==="object"&&
        "retryAfterSeconds" in data&&
        typeof data.retryAfterSeconds==="number"&&
        Number.isSafeInteger(data.retryAfterSeconds)&&
        data.retryAfterSeconds>=1&&data.retryAfterSeconds<=120){
        cooldownSeconds=data.retryAfterSeconds;
      }
      if(response.status===429&&data&&typeof data==="object"&&
        "code" in data&&data.code==="request-in-progress"){
        code="request-in-progress";
      }
      if(data&&typeof data==="object"&&"code" in data&&
         typeof data.code==="string"&&
         /^(provider-(?:400|401|403|404|429|500|502|503|504|5xx|other)|response-(?:oversize|invalid|incomplete)|network-or-timeout|dot-plan-rejected|dot-mesh-(?:json|schema|text|geometry|links|motion|bounds|budget|quality|semantic)-rejected)$/.test(data.code)){
        code=data.code;
        if(code==="dot-mesh-schema-rejected"&&
          "schemaSection" in data&&typeof data.schemaSection==="string"&&
          /^(top-level|recipe|object|port|part|shape|constraint|rotation|beat|motion)$/
            .test(data.schemaSection)){
          schemaSection=data.schemaSection;
        }
        if(schemaSection==="object"&&
          "objectIssue" in data&&typeof data.objectIssue==="string"&&
          /^(collection|fields|id|pivot|duplicate-id)$/
            .test(data.objectIssue)){
          objectIssue=data.objectIssue;
        }
      }
    }catch{/* Discard untrusted server/provider diagnostic body. */}
    if(response.status===429){
      const detail=code==="request-in-progress"
        ?"Another local Mesh request is currently running."
        :cooldownSeconds!==null
          ?"DOT Mesh has a safety cooldown. Try again in about "+
            cooldownSeconds+" seconds."
          :"DOT Mesh is temporarily cooling down.";
      throw new Error(detail+
        " No Gemini request was made for this attempt.");
    }
    const reasons:Readonly<Record<string,string>>={
      "dot-mesh-json-rejected":"Gemini returned malformed or oversized mesh JSON",
      "dot-mesh-schema-rejected":"Mesh plan has missing, extra or incorrectly structured fields",
      "dot-mesh-text-rejected":"Mesh plan contains invalid labels or captions",
      "dot-mesh-geometry-rejected":"Mesh plan uses unsupported or unbuildable geometry",
      "dot-mesh-links-rejected":"Mesh parts, ports or constraints do not connect correctly",
      "dot-mesh-motion-rejected":"Mesh animation timing, targets or motion kinds are invalid",
      "dot-mesh-bounds-rejected":"Mesh geometry or animation is outside the safe canvas",
      "dot-mesh-budget-rejected":"Mesh plan exceeds its size or geometry budget",
      "dot-mesh-quality-rejected":"Mesh plan failed DOT's local visual-quality checks",
      "dot-mesh-semantic-rejected":"Gemini returned an invalid compact semantic plan",
    };
    const reason=Object.hasOwn(reasons,code)?reasons[code]:
      "Gemini general mesh planning failed ("+code+")";
    const section=code==="dot-mesh-schema-rejected"&&schemaSection!=="unknown"
      ?" Problem section: "+schemaSection+".":"";
    const objectReasons:Readonly<Record<string,string>>={
      "collection":"object list is malformed",
      "fields":"an object has missing or extra fields",
      "id":"an object ID does not follow lowercase hyphenated format",
      "pivot":"an object has a malformed coordinate pivot",
      "duplicate-id":"object identifiers are duplicated",
    };
    const detail=objectIssue!=="unknown"&&Object.hasOwn(objectReasons,objectIssue)
      ?" Object detail: "+objectReasons[objectIssue]+".":"";
    throw new Error(reason+"."+section+detail+
      " No automatic retry. Review API usage before approving another request.");
  }
  let data:unknown;
  try{data=await response.json();}
  catch{throw new Error("General mesh response was not valid JSON.");}
  if(!data||typeof data!=="object"||
     !("mode" in data)||data.mode!=="dot-mesh-general-experience"||
     !("source" in data)||data.source!=="gemini"||
     !("engineValidated" in data)||data.engineValidated!==true||
     !("meshOnly" in data)||data.meshOnly!==true||
     !("plan" in data)){
    throw new Error("General mesh response failed to match DOT's trust contract.");
  }
  // Recompile untrusted JSON on the client, independently of the server.
  return assertDotMeshGeneralVisualQuality(
    parseDotMeshGeneralPlan(data.plan,question),
  );
}
