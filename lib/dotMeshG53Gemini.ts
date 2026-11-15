import {
  extractDotAliveGeminiJson,DotAliveGeminiFailure,
  type DotAliveGeminiOptions,type DotAliveGeminiFailureCode,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  dotMeshG53Reference,parseDotMeshG53Json,
  type DotMeshG53Proposal,
} from "@/lib/dotMeshG53UnifiedPlan";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";

/**
 * A SINGLE Gemini proposal contains BOTH parametric geometry and a
 * timed animation. DOT Engine verifies the whole pair, without retries,
 * model-written code, fallback content, or second provider request.
 *
 * Server only; never import this module into React client components.
 */
const BASE="https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_RESPONSE_BYTES=70000;
const OUTPUT_TOKENS=7500;
function classify(status:number):DotAliveGeminiFailureCode{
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
async function boundedJson(response:Response):Promise<unknown>{
  const length=response.headers.get("content-length");
  if(length!==null&&(!Number.isSafeInteger(Number(length))||
     Number(length)<0||Number(length)>MAX_RESPONSE_BYTES)){
    throw new DotAliveGeminiFailure("response-oversize");
  }
  if(!response.body)throw new DotAliveGeminiFailure("response-invalid");
  const reader=response.body.getReader();
  let size=0;const chunks:Uint8Array[]=[];
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_RESPONSE_BYTES){
        await reader.cancel().catch(()=>undefined);
        throw new DotAliveGeminiFailure("response-oversize");
      }
      chunks.push(value);
    }
  }catch(error){
    if(error instanceof DotAliveGeminiFailure)throw error;
    throw new DotAliveGeminiFailure("response-invalid");
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);
  let at=0;
  for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength;}
  try{return JSON.parse(
    new TextDecoder("utf-8",{fatal:true}).decode(bytes),
  ) as unknown;}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
}
export function dotMeshG53SystemInstruction(topic:DotMeshG5Topic):string{
  const sample=dotMeshG53Reference(topic);
  return [
    "You are DOT Engine's deterministic 2D construction and animation planner.",
    "Return ONE JSON object, nothing else. Format dot-mesh-experience, version 1.",
    "Two REQUIRED nested fields: geometry (G4 parametric mesh recipe) AND animation (G5.1 timed semantic animation plan).",
    "The geometry must compile as true indexed triangles and remain within the 480x360 stage.",
    "Never return raw mesh vertices, triangle indices, code, scripts, shaders, markdown, SVG, HTML, URLs or images.",
    "Geometry must retain format/version/id and canonical operational object IDs needed by animation.",
    "Gearbox: keep the drive/idler/output objects owning EXACTLY one gear each; retain gear-pitch edges drive-idler and idler-output, and valid opposite-speed rotations for the tooth counts.",
    "Pulley: keep wheel/cable/handle/load/frame objects, wheel-left/right, handle-top and weight-top ports with their original owners, and named left-cable/right-cable/cable-arc parts. Keep the circular wrap connected to wheel contact points.",
    "Pipes: keep source/junction/upper/lower objects and inlet/junction-center/upper-outlet/lower-outlet ports with original owners; keep all three connected tube branches.",
    "You may vary valid dimensions, proportions, colors, and captions, but preserve exact semantic IDs and part/port connections.",
    "Use ONLY the JSON keys and typed shape operations that appear in the reference geometry.",
    "The animation operation kind, all referenced component IDs, the four beat IDs, beat start/end times and 10,000ms duration MUST remain unchanged.",
    "You may rewrite each of the four plain-text explanation captions (12-170 characters) and vary pulley operation.distance from 2 to 32.",
    "The animation is explanatory, not full physical simulation: never assert exact forces, fluid pressure, CAD precision or engineering certification.",
    "Return valid JSON with no additional keys. If uncertain, preserve the known-valid reference geometry/animation exactly rather than invent invalid connections.",
    "The example describes the required JSON schema and compatible geometry-plus-motion reference:",
    JSON.stringify(sample),
  ].join("\n");
}
export async function generateDotMeshG53Experience(
  topic:DotMeshG5Topic,options:DotAliveGeminiOptions,
):Promise<DotMeshG53Proposal>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5.3 unsupported visual explanation topic");
  }
  if(typeof options?.apiKey!=="string"||!options.apiKey.trim()||
     options.apiKey.length>2048||
     typeof options.model!=="string"||
     !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(options.model)){
    throw new RangeError("DOT G5.3 invalid server-only Gemini configuration");
  }
  const timeout=options.timeoutMs??45000;
  if(!Number.isSafeInteger(timeout)||timeout<1000||timeout>60000){
    throw new RangeError("DOT G5.3 timeout outside allowed range");
  }
  const payload={
    systemInstruction:{parts:[{text:dotMeshG53SystemInstruction(topic)}]},
    contents:[{role:"user",parts:[{
      text:"Construct one animated educational 2D mesh experience answering: "+
        DOT_MESH_G5_TASKS[topic]+
        " Include geometry AND linked animation in a single JSON document.",
    }]}],
    generationConfig:{
      responseMimeType:"application/json",
      temperature:.12,maxOutputTokens:OUTPUT_TOKENS,
    },
  };
  let response:Response;
  try{
    response=await (options.fetchImpl??fetch)(
      BASE+options.model+":generateContent",{
        method:"POST",
        headers:{"x-goog-api-key":options.apiKey,
          "content-type":"application/json"},
        body:JSON.stringify(payload),
        signal:AbortSignal.timeout(timeout),
        cache:"no-store",redirect:"error",credentials:"omit",
      },
    );
  }catch{throw new DotAliveGeminiFailure("network-or-timeout");}
  if(!response.ok)throw new DotAliveGeminiFailure(classify(response.status));
  const raw=await boundedJson(response);
  let json:string;
  try{json=extractDotAliveGeminiJson(raw);}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
  try{return parseDotMeshG53Json(json,topic).proposal;}
  catch{throw new DotAliveGeminiFailure("dot-plan-rejected");}
}
