import {
  dotAliveLocalOnlyRequest,readLimitedDotAliveJson,
  createDotAliveAiGate,type DotAliveAiGate,
} from "@/lib/dotAliveAiHttp";
import {DotAliveGeminiFailure} from "@/lib/dotAliveGeminiVisualSearch";
import {generateDotMeshGeneralPlan} from "@/lib/dotMeshGeneralGemini";
import {classifyDotMeshGeneralFailure,
  DotMeshGeneralSchemaFailure} from "@/lib/dotMeshGeneralFailure";
import {assertDotMeshGeneralVisualQuality} from "@/lib/dotMeshGeneralVisualQuality";
import {
  parseDotMeshGeneralPlan,validateDotGeneralQuestion,
} from "@/lib/dotMeshGeneralPlan";

/**
 * G5.5 general-topic mesh planning is an isolated LOCAL DEV experiment.
 * Every POST requires explicit cost consent and uses one model request.
 * This is NOT a public inference endpoint or durable quota/billing gate.
 */
const PATH="/api/ai/mesh/general";
const COOLDOWN_MS=120000;
const sharedGate=createDotAliveAiGate();
const headers={
  "cache-control":"no-store","vary":"Origin",
  "x-content-type-options":"nosniff",
};
const reply=(status:number,body:Record<string,unknown>)=>
  Response.json(body,{status,headers});
export interface DotMeshGeneralHttpDeps {
  readonly enabled:boolean;
  readonly development:boolean;
  readonly apiKey?:string;
  readonly model?:string;
  readonly generate?:typeof generateDotMeshGeneralPlan;
  readonly gate?:DotAliveAiGate;
  readonly now?:()=>number;
}
const ready=(deps:DotMeshGeneralHttpDeps)=>
  deps.enabled===true&&deps.development===true&&
  typeof deps.apiKey==="string"&&deps.apiKey.trim().length>0&&
  typeof deps.model==="string"&&deps.model.trim().length>0;
export async function handleDotMeshGeneralHttp(
  request:Request,deps:DotMeshGeneralHttpDeps,
):Promise<Response>{
  if(!dotAliveLocalOnlyRequest(request,PATH)){
    return reply(403,{error:"Local loopback mesh generation only"});
  }
  if(request.method==="GET"){
    return reply(200,{
      enabled:ready(deps),mode:"dot-mesh-general-experience",
      modelVerified:false,locallyRestricted:true,
      diagnosticsVersion:"mesh-schema-v3",
      plannerMode:"semantic-v1",
      configuredModel:typeof deps.model==="string"&&
        /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(deps.model)
        ?deps.model:null,
    });
  }
  if(request.method!=="POST"){
    return reply(405,{error:"Only POST general mesh planning allowed"});
  }
  if(!ready(deps)){
    return reply(403,{error:"General mesh provider is not enabled"});
  }
  const host=request.headers.get("host")??new URL(request.url).host;
  if(request.headers.get("origin")!=="http://"+host){
    return reply(403,{error:"Same-origin mesh request required"});
  }
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==
     "application/json"){
    return reply(415,{error:"JSON input required"});
  }
  let question:string;
  try{
    const input=await readLimitedDotAliveJson(request);
    if(!input||typeof input!=="object"||Array.isArray(input)||
       Object.keys(input).length!==2||
       !("question" in input)||!("confirmCost" in input)||
       input.confirmCost!==true){
      throw new RangeError("General mesh requires explicit one-call approval");
    }
    question=validateDotGeneralQuestion(input.question);
  }catch{
    return reply(400,{
      error:"Enter a safe 4–120 character topic and approve exactly one model request",
    });
  }
  const gate=deps.gate??sharedGate;
  const now=(deps.now??Date.now)();
  if(gate.inFlight||now<gate.nextAllowedAt){
    // Cooldown rejects occur before Gemini is contacted or billed.
    const seconds=gate.inFlight?null:
      Math.max(1,Math.ceil((gate.nextAllowedAt-now)/1000));
    return reply(429,{
      error:"General mesh planner busy or cooling down",
      code:gate.inFlight?"request-in-progress":"cooldown",
      ...(seconds===null?{}:{retryAfterSeconds:seconds}),
    });
  }
  gate.inFlight=true;
  gate.nextAllowedAt=now+COOLDOWN_MS;
  try{
    const proposed=await (deps.generate??generateDotMeshGeneralPlan)(
      question,{apiKey:deps.apiKey!,model:deps.model!},
    );
    // Recheck injected and real provider results at the HTTP trust boundary.
    const result=assertDotMeshGeneralVisualQuality(
      parseDotMeshGeneralPlan(proposed,question),
    );
    return reply(200,{
      source:"gemini",mode:"dot-mesh-general-experience",
      plan:result.plan,
      meshOnly:true,engineValidated:true,engineExecuted:true,
      scientificallyVerified:false,visualReviewRequired:true,
      modelGenerated:true,persisted:false,
    });
  }catch(error){
    const code=error instanceof DotAliveGeminiFailure
      ?error.code:classifyDotMeshGeneralFailure(error);
    return reply(502,{
      error:"General mesh plan rejected or provider failed. No retry occurred.",
      code,
      ...(error instanceof DotMeshGeneralSchemaFailure
        ?{schemaSection:error.schemaSection,
          ...(error.schemaSection==="object"&&error.objectIssue!=="unknown"
            ?{objectIssue:error.objectIssue}:{})}
        :{}),
    });
  }finally{gate.inFlight=false;}
}
