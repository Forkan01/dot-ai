import {
  dotAliveLocalOnlyRequest,readLimitedDotAliveJson,
  createDotAliveAiGate,type DotAliveAiGate,
} from "@/lib/dotAliveAiHttp";
import {
  generateDotMeshG5Recipe,
} from "@/lib/dotMeshG5Gemini";
import {
  DOT_MESH_G5_TASKS,parseDotMeshG5Proposal,
  type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import {DotAliveGeminiFailure} from "@/lib/dotAliveGeminiVisualSearch";

/**
 * G5 local development ONLY. GET is free readiness; a POST explicitly
 * acknowledging provider billing is ONE possible billable attempt.
 *
 * Process-local cooldown is not a production quota ledger. This endpoint
 * must not be exposed as a public product or a BYOK route.
 */
export interface DotMeshG5HttpDeps {
  readonly enabled:boolean;
  readonly isDevelopment:boolean;
  readonly apiKey?:string;
  readonly model?:string;
  readonly generate?:typeof generateDotMeshG5Recipe;
  readonly gate?:DotAliveAiGate;
  readonly now?:()=>number;
}
const singletonGate=createDotAliveAiGate();
const COOLDOWN_MS=120_000;
const HEADERS={
  "cache-control":"no-store",
  "vary":"Origin",
  "x-content-type-options":"nosniff",
};
const respond=(status:number,data:Record<string,unknown>)=>
  Response.json(data,{status,headers:HEADERS});
const enabled=(deps:DotMeshG5HttpDeps)=>
  deps.enabled===true&&deps.isDevelopment===true&&
  typeof deps.apiKey==="string"&&deps.apiKey.trim().length>0&&
  typeof deps.model==="string"&&deps.model.trim().length>0;
export async function handleDotMeshG5Http(
  request:Request,deps:DotMeshG5HttpDeps,
):Promise<Response>{
  if(!dotAliveLocalOnlyRequest(request,"/api/ai/mesh/generate")){
    return respond(403,{error:"Local loopback mesh access only"});
  }
  if(request.method==="GET"){
    // The model ID is non-secret local configuration. Expose it only
    // for diagnostics; this does NOT verify provider availability.
    const configuredModel=typeof deps.model==="string"&&
      /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(deps.model)
      ?deps.model:null;
    return respond(200,{
      enabled:enabled(deps),mode:"dot-mesh-recipe",
      topics:Object.keys(DOT_MESH_G5_TASKS),
      locallyRestricted:true,configuredModel,
      modelVerified:false,
    });
  }
  if(request.method!=="POST"){
    return respond(405,{error:"POST required"});
  }
  if(!enabled(deps)){
    return respond(403,{error:"Local Gemini mesh generation is disabled"});
  }
  const host=request.headers.get("host")??new URL(request.url).host;
  if(request.headers.get("origin")!=="http://"+host){
    return respond(403,{error:"Same-origin browser request required"});
  }
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==
      "application/json"){
    return respond(415,{error:"JSON input required"});
  }
  let topic:DotMeshG5Topic;
  try{
    const raw=await readLimitedDotAliveJson(request);
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||
       Object.keys(raw).length!==2||
       !Object.hasOwn(raw,"topic")||!Object.hasOwn(raw,"confirmCost")||
       !("topic" in raw)||!("confirmCost" in raw)||
       raw.confirmCost!==true||typeof raw.topic!=="string"||
       !Object.hasOwn(DOT_MESH_G5_TASKS,raw.topic)){
      throw new RangeError("Invalid explicit mesh generation request");
    }
    topic=raw.topic as DotMeshG5Topic;
  }catch{
    return respond(400,{
      error:"Choose one supported mesh topic and explicitly confirm one provider request",
    });
  }
  const gate=deps.gate??singletonGate;
  const now=(deps.now??Date.now)();
  if(gate.inFlight||now<gate.nextAllowedAt){
    return respond(429,{error:"Mesh provider request busy or cooling down"});
  }
  gate.inFlight=true;
  gate.nextAllowedAt=now+COOLDOWN_MS;
  try{
    const propose=deps.generate??generateDotMeshG5Recipe;
    const proposed=await propose(topic,{
      apiKey:deps.apiKey!,model:deps.model!,
    });
    // Validate again AT THE HTTP TRUST BOUNDARY, including test doubles.
    const recipe=parseDotMeshG5Proposal(proposed,topic);
    return respond(200,{
      recipe,topic,source:"gemini",mode:"dot-mesh-recipe",
      modelGenerated:true,scientificallyVerified:false,
      visualReviewRequired:true,persisted:false,
    });
  }catch(error){
    // Never leak a provider response body, model transcript, raw exception,
    // API key, or account/project information to the browser.
    const code=error instanceof DotAliveGeminiFailure
      ?error.code:"dot-plan-rejected";
    return respond(502,{
      error:"Mesh proposal rejected or provider request failed. No retry occurred.",
      code,
    });
  }finally{
    gate.inFlight=false;
  }
}
