import {
  extractDotAliveGeminiJson,DotAliveGeminiFailure,
  type DotAliveGeminiOptions,type DotAliveGeminiFailureCode,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  DOT_MESH_G51_PLANS,type DotMeshG51Plan,
} from "@/lib/dotMeshG51Animation";
import {dotMeshG4Recipe} from "@/lib/dotMeshG4Examples";
import {
  parseDotMeshG52Json,
} from "@/lib/dotMeshG52PlanValidation";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";

/**
 * Separate G5.2 planner: one potentially billable provider request
 * to propose TIMED BEHAVIOR for a known, validated G4 mesh recipe.
 * It does NOT ask Gemini to output vertices, scripts or rendering code.
 * Never call this adapter from a React client or public Explore route.
 */
const BASE="https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_REPLY_BYTES=28_000;
const MAX_OUTPUT_TOKENS=1900;
function mapStatus(status:number):DotAliveGeminiFailureCode{
  if(status===400)return "provider-400";
  if(status===401)return "provider-401";
  if(status===403)return "provider-403";
  if(status===404)return "provider-404";
  if(status===429)return "provider-429";
  if(status===500)return "provider-500";
  if(status===502)return "provider-502";
  if(status===503)return "provider-503";
  if(status===504)return "provider-504";
  if(status>=500&&status<=599)return "provider-5xx";
  return "provider-other";
}
async function boundedResponse(r:Response):Promise<unknown>{
  const length=r.headers.get("content-length");
  if(length!==null&&(!Number.isSafeInteger(Number(length))||
     Number(length)<0||Number(length)>MAX_REPLY_BYTES)){
    throw new DotAliveGeminiFailure("response-oversize");
  }
  if(!r.body)throw new DotAliveGeminiFailure("response-invalid");
  const reader=r.body.getReader();
  let total=0;const buffers:Uint8Array[]=[];
  try{
    while(true){
      const chunk=await reader.read();
      if(chunk.done)break;
      total+=chunk.value.byteLength;
      if(total>MAX_REPLY_BYTES){
        await reader.cancel().catch(()=>undefined);
        throw new DotAliveGeminiFailure("response-oversize");
      }
      buffers.push(chunk.value);
    }
  }catch(err){
    if(err instanceof DotAliveGeminiFailure)throw err;
    throw new DotAliveGeminiFailure("response-invalid");
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);
  let at=0;
  for(const b of buffers){bytes.set(b,at);at+=b.byteLength;}
  try{return JSON.parse(
    new TextDecoder("utf-8",{fatal:true}).decode(bytes),
  ) as unknown;}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
}
export function dotMeshG52Prompt(topic:DotMeshG5Topic):string{
  const recipe=dotMeshG4Recipe(topic);
  const reference=DOT_MESH_G51_PLANS[topic];
  return [
    "You design clear 2D educational animation instructions for DOT Engine.",
    "Return EXACTLY one JSON object matching the dot-mesh-animation reference schema and no additional fields.",
    "Keep format,version,topic,durationMs,operation.kind,ALL operation IDs, and all FOUR stage IDs/timestamps unchanged.",
    "You may ONLY rewrite the four educational captions to be accurate, concise and pedagogically useful.",
    "For a pulley you may adjust operation.distance between 2 and 32 model units.",
    "DO NOT describe motion that the specified operation does not implement.",
    "Gear-drive rotates linked gears with tooth-count speed ratios, not new independent keyframes.",
    "Pulley-lift moves a handle down and raises the load while DOT maintains constant cable length.",
    "Branch-flow displays directional arrows, not a pressure/flow/velocity simulation.",
    "Avoid claims of physics certification, exact fluid speed, forces, gearing efficiency or CAD/manufacturing tolerances.",
    "No scripts, shaders, expressions, SVG, HTML, images, code, triangle coordinates, external tools or comments.",
    "All stage captions must be plain text, 12-170 characters each; no markup.",
    "The available connected mesh recipe is:",JSON.stringify(recipe),
    "The required known-valid animation plan is:",JSON.stringify(reference),
    "Output a complete plan with the same structure and reference IDs.",
  ].join("\n");
}
export async function generateDotMeshG52Plan(
  topic:DotMeshG5Topic,options:DotAliveGeminiOptions,
):Promise<DotMeshG51Plan>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5.2 unknown learning topic");
  }
  if(typeof options.apiKey!=="string"||!options.apiKey.trim()||
     options.apiKey.length>2048||typeof options.model!=="string"||
     !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(options.model)){
    throw new RangeError("DOT G5.2 missing server-only Gemini configuration");
  }
  const timeout=options.timeoutMs??30000;
  if(!Number.isSafeInteger(timeout)||timeout<1000||timeout>60000){
    throw new RangeError("DOT G5.2 invalid timeout");
  }
  const payload={
    systemInstruction:{parts:[{text:dotMeshG52Prompt(topic)}]},
    contents:[{role:"user",parts:[{
      text:"Explain the mechanism: "+DOT_MESH_G5_TASKS[topic]+
      " Return one validated timed animation-plan JSON object.",
    }]}],
    generationConfig:{
      responseMimeType:"application/json",
      temperature:0.2,maxOutputTokens:MAX_OUTPUT_TOKENS,
    },
  };
  let response:Response;
  try{
    response=await (options.fetchImpl??fetch)(
      BASE+options.model+":generateContent",{
        method:"POST",headers:{
          "x-goog-api-key":options.apiKey,
          "content-type":"application/json",
        },
        body:JSON.stringify(payload),
        cache:"no-store",redirect:"error",credentials:"omit",
        signal:AbortSignal.timeout(timeout),
      },
    );
  }catch{throw new DotAliveGeminiFailure("network-or-timeout");}
  if(!response.ok)throw new DotAliveGeminiFailure(mapStatus(response.status));
  const raw=await boundedResponse(response);
  let json:string;
  try{json=extractDotAliveGeminiJson(raw);}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
  try{return parseDotMeshG52Json(json,topic).plan;}
  catch{throw new DotAliveGeminiFailure("dot-plan-rejected");}
}
