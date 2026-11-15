import {
  dotAliveLocalOnlyRequest,readLimitedDotAliveJson,
  createDotAliveAiGate,type DotAliveAiGate,
} from "@/lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "@/lib/dotAliveGeminiVisualSearch";
import {generateDotMeshG53Experience} from "@/lib/dotMeshG53Gemini";
import {parseDotMeshG53Proposal} from "@/lib/dotMeshG53UnifiedPlan";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";

/**
 * The ONLY G5.3 provider entrypoint: disabled by default, local DEV,
 * same-origin, explicit consent to exactly one potentially billable call.
 * Process-local cooldown is not durable billing or cross-worker protection.
 */
const PATH="/api/ai/mesh/experience";
const COOLDOWN_MS=120000;
const gateGlobal=createDotAliveAiGate();
const HEADERS={
  "cache-control":"no-store","vary":"Origin",
  "x-content-type-options":"nosniff",
};
const send=(status:number,payload:Record<string,unknown>)=>
  Response.json(payload,{status,headers:HEADERS});
export interface DotMeshG53HttpDeps {
  readonly enabled:boolean;
  readonly isDevelopment:boolean;
  readonly apiKey?:string;
  readonly model?:string;
  readonly generate?:typeof generateDotMeshG53Experience;
  readonly gate?:DotAliveAiGate;
  readonly now?:()=>number;
}
const configured=(deps:DotMeshG53HttpDeps)=>
  deps.enabled===true&&deps.isDevelopment===true&&
  typeof deps.apiKey==="string"&&deps.apiKey.trim().length>0&&
  typeof deps.model==="string"&&deps.model.trim().length>0;
export async function handleDotMeshG53Http(
  request:Request,deps:DotMeshG53HttpDeps,
):Promise<Response>{
  if(!dotAliveLocalOnlyRequest(request,PATH)){
    return send(403,{error:"DOT G5.3 requires local loopback access"});
  }
  if(request.method==="GET"){
    const configuredModel=typeof deps.model==="string"&&
      /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(deps.model)
      ?deps.model:null;
    return send(200,{
      mode:"dot-mesh-experience",enabled:configured(deps),
      locallyRestricted:true,
      configuredModel,modelVerified:false,
      topics:Object.keys(DOT_MESH_G5_TASKS),
    });
  }
  if(request.method!=="POST")return send(405,{error:"POST required"});
  if(!configured(deps))return send(403,{
    error:"Local unified Gemini experience generator disabled",
  });
  const host=request.headers.get("host")??new URL(request.url).host;
  if(request.headers.get("origin")!=="http://"+host){
    return send(403,{error:"Same-origin request required"});
  }
  const mime=request.headers.get("content-type")
    ?.split(";")[0].trim().toLowerCase();
  if(mime!=="application/json"){
    return send(415,{error:"JSON content required"});
  }
  let topic:DotMeshG5Topic;
  try{
    const raw=await readLimitedDotAliveJson(request);
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||
       Object.keys(raw).length!==2||
       !Object.hasOwn(raw,"topic")||
       !Object.hasOwn(raw,"confirmCost")||
       !("topic" in raw)||!("confirmCost" in raw)||
       typeof raw.topic!=="string"||
       !Object.hasOwn(DOT_MESH_G5_TASKS,raw.topic)||
       raw.confirmCost!==true){
      throw new RangeError("Invalid one-request approval");
    }
    topic=raw.topic as DotMeshG5Topic;
  }catch{return send(400,{
    error:"Select a supported scene and approve one potentially billable request",
  });}
  const gate=deps.gate??gateGlobal;
  const now=(deps.now??Date.now)();
  if(gate.inFlight||now<gate.nextAllowedAt){
    return send(429,{error:"Unified experience provider busy or cooling down"});
  }
  gate.inFlight=true;
  gate.nextAllowedAt=now+COOLDOWN_MS;
  try{
    const propose=deps.generate??generateDotMeshG53Experience;
    const result=await propose(topic,{
      apiKey:deps.apiKey!,model:deps.model!,
    });
    // Trust boundary #2: revalidate both halves atomically even when
    // a test double or a future provider adapter bypasses its own checks.
    const accepted=parseDotMeshG53Proposal(result,topic);
    return send(200,{
      mode:"dot-mesh-experience",topic,
      source:"gemini",
      modelProposedGeometry:true,
      modelProposedAnimation:true,
      engineValidated:true,engineExecuted:true,
      geometryChanged:accepted.geometryChanged,
      appearanceChanged:accepted.appearanceChanged,
      motionChanged:accepted.motionChanged,
      explanationChanged:accepted.explanationChanged,
      animationChanged:accepted.animationChanged,
      visualReviewRequired:true,
      scientificallyVerified:false,persisted:false,
      experience:accepted.proposal,
    });
  }catch(error){
    const code=error instanceof DotAliveGeminiFailure
      ?error.code:"dot-plan-rejected";
    return send(502,{
      error:"Unified scene rejected or provider failed. No retry occurred.",
      code,
    });
  }finally{gate.inFlight=false;}
}
