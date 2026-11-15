import {
  dotAliveLocalOnlyRequest,readLimitedDotAliveJson,
  createDotAliveAiGate,type DotAliveAiGate,
} from "@/lib/dotAliveAiHttp";
import {generateDotMeshG52Plan} from "@/lib/dotMeshG52Gemini";
import {parseDotMeshG52Proposal} from "@/lib/dotMeshG52PlanValidation";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import {DotAliveGeminiFailure} from "@/lib/dotAliveGeminiVisualSearch";

/**
 * G5.2 is LOCAL DEVELOPMENT ONLY and requires separate opt-in for a
 * single potentially billable animation-plan request.
 * Cooldown is process local, not a quota/accounting system.
 */
const PATH="/api/ai/mesh/animation-plan";
const HEADERS={
  "cache-control":"no-store","vary":"Origin",
  "x-content-type-options":"nosniff",
};
const COOLDOWN_MS=120000;
const oneGate=createDotAliveAiGate();
const respond=(status:number,data:Record<string,unknown>)=>
  Response.json(data,{status,headers:HEADERS});
export interface DotMeshG52Deps {
  readonly enabled:boolean;
  readonly isDevelopment:boolean;
  readonly apiKey?:string;
  readonly model?:string;
  readonly generate?:typeof generateDotMeshG52Plan;
  readonly gate?:DotAliveAiGate;
  readonly now?:()=>number;
}
const configured=(deps:DotMeshG52Deps)=>
  deps.enabled===true&&deps.isDevelopment===true&&
  typeof deps.apiKey==="string"&&deps.apiKey.trim().length>0&&
  typeof deps.model==="string"&&deps.model.trim().length>0;
export async function handleDotMeshG52Http(
  request:Request,deps:DotMeshG52Deps,
):Promise<Response>{
  if(!dotAliveLocalOnlyRequest(request,PATH)){
    return respond(403,{error:"Local loopback animation-plan access only"});
  }
  if(request.method==="GET"){
    return respond(200,{
      enabled:configured(deps),
      mode:"dot-mesh-animation",locallyRestricted:true,
      modelVerified:false,
      configuredModel:typeof deps.model==="string"&&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(deps.model)
        ?deps.model:null,
      topics:Object.keys(DOT_MESH_G5_TASKS),
    });
  }
  if(request.method!=="POST")return respond(405,{error:"POST required"});
  if(!configured(deps)){
    return respond(403,{error:"Local Gemini animation planning disabled"});
  }
  const host=request.headers.get("host")??new URL(request.url).host;
  if(request.headers.get("origin")!=="http://"+host){
    return respond(403,{error:"Same-origin request required"});
  }
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==
    "application/json"){
    return respond(415,{error:"JSON content required"});
  }
  let topic:DotMeshG5Topic;
  try{
    const raw=await readLimitedDotAliveJson(request);
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||
       Object.keys(raw).length!==2||
       !Object.hasOwn(raw,"topic")||
       !Object.hasOwn(raw,"confirmCost")||
       !("topic" in raw)||!("confirmCost" in raw)||
       raw.confirmCost!==true||
       typeof raw.topic!=="string"||
       !Object.hasOwn(DOT_MESH_G5_TASKS,raw.topic)){
      throw new RangeError("Invalid animation approval request");
    }
    topic=raw.topic as DotMeshG5Topic;
  }catch{
    return respond(400,{
      error:"Choose a supported topic and confirm one billable animation-plan request",
    });
  }
  const gate=deps.gate??oneGate;
  const now=(deps.now??Date.now)();
  if(gate.inFlight||now<gate.nextAllowedAt){
    return respond(429,{error:"Animation provider busy or cooling down"});
  }
  gate.inFlight=true;
  gate.nextAllowedAt=now+COOLDOWN_MS;
  try{
    const plan=await (deps.generate??generateDotMeshG52Plan)(topic,{
      apiKey:deps.apiKey!,model:deps.model!,
    });
    // Defense in depth. Even a mock/test transport must pass this gate.
    const checked=parseDotMeshG52Proposal(plan,topic);
    return respond(200,{
      topic,plan:checked.plan,
      source:"gemini",mode:"dot-mesh-animation",
      modelGeneratedPlan:true,engineExecuted:true,
      scientificallyVerified:false,visualReviewRequired:true,
      persisted:false,
    });
  }catch(error){
    const code=error instanceof DotAliveGeminiFailure
      ?error.code:"dot-plan-rejected";
    return respond(502,{
      error:"Animation plan rejected or provider failed. No retry occurred.",
      code,
    });
  }finally{gate.inFlight=false;}
}
