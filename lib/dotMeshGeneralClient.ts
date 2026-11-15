import {
  parseDotMeshGeneralPlan,validateDotGeneralQuestion,
  type DotMeshGeneralCompiled,
} from "@/lib/dotMeshGeneralPlan";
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
    try{
      const data:unknown=await response.json();
      if(data&&typeof data==="object"&&"code" in data&&
         typeof data.code==="string"&&
         /^(provider-(?:400|401|403|404|429|500|502|503|504|5xx|other)|response-(?:oversize|invalid|incomplete)|network-or-timeout|dot-plan-rejected)$/.test(data.code)){
        code=data.code;
      }
    }catch{/* Discard untrusted server/provider diagnostic body. */}
    throw new Error("Gemini general mesh planning failed ("+code+
      "). No retry. Review provider usage.");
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
  return parseDotMeshGeneralPlan(data.plan,question);
}
