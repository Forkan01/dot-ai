import {
  extractDotAliveGeminiJson,DotAliveGeminiFailure,
  type DotAliveGeminiOptions,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  parseDotMeshG5Json,DOT_MESH_G5_TASKS,
  type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import {dotMeshG4Recipe} from "@/lib/dotMeshG4Examples";
import type {DotMeshRecipeV1} from "@/lib/dotMeshG4Recipes";

/**
 * One-shot local G5 provider adapter. It only asks Gemini to propose
 * bounded semantic operations; DOT constructs all triangle geometry.
 * NEVER import this module into client code or route from public Explore.
 *
 * The template is a format reference, NOT a fallback answer. If Gemini
 * returns invalid/unsafe geometry, fail closed without an automatic retry.
 */
const BASE="https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_UPSTREAM_BYTES=48_000;
const OUTPUT_TOKENS=3500;

export interface DotMeshG5GeminiOptions extends DotAliveGeminiOptions {
  readonly fetchImpl?:typeof fetch;
}

export function dotMeshG5SystemInstruction(topic:DotMeshG5Topic):string{
  const exemplar=dotMeshG4Recipe(topic);
  return [
    "You are DOT Engine's cautious two-dimensional procedural mesh planner.",
    "Return ONE JSON object and NOTHING ELSE, complying with the dot-mesh-recipe V1 example below.",
    "Use a 480x360 absolute coordinate stage; object pivots are ABSOLUTE and shape centers/port locals are relative to their owner.",
    "Create visually recognizable, dimensioned mechanical components using ONLY the listed shape kinds.",
    "Allowed kinds: gear(center,teeth,module,boreRadius,phase), ring(center,outerRadius,innerRadius), disk(center,radius), box(center,width,height,angle), bar(fromPort,toPort,thickness), tube-walls(fromPort,toPort,diameter,wall), arc(center,radius,thickness,startAngle,sweepAngle), curve(controls,thickness).",
    "Every part requires id, ownerId, color in #rrggbb, layer and shape. Every object needs id,label,pivot. Every port needs id,ownerId,local.",
    "Every constraint is ONE of gear-pitch(firstId,secondId,tolerance), port-distance(firstPort,secondPort,distance,tolerance), or port-in-box(portId,boxPartId,tolerance).",
    "Use lowercase kebab-case unique IDs. Include all required JSON properties and NO unexpected properties.",
    "Use 2 to 10 objects, 3 to 24 parts, 0 to 24 ports, 1 to 14 constraints, at most 8 rotations.",
    "Never output code, markup, URLs, base64, SVG, images, shader programs or triangle vertex/index buffers.",
    "Stay within every example's scale and construction limits. Prefer matching the reference positions and complete physical connections.",
    "For gearbox use exactly 3 toothed gears, 2 pitch constraints, 3 speed-ratio rotations; rotating teeth count must match gear-pitch mechanics.",
    "For pulley use an open channel ring, curved arc and 2 cable bars; connect hanger and handle to real port-in-box contacts. No physical-force claims or invented rope motion.",
    "For pipe-network use 3 paired mesh tube-walls attached to the same junction with visible openings; connect its support to a real port-in-box contact. No simulated fluid dynamics.",
    "Model construction is schematic; never claim manufacturing or engineering certification.",
    "The id MUST match the example id exactly. Keep the format and version exact.",
    "Here is a known-valid reference recipe (do NOT output this as prose; return complete JSON with modestly varied dimensions/colors while preserving all connection constraints):",
    JSON.stringify(exemplar),
  ].join("\n");
}

async function readBounded(response:Response):Promise<unknown>{
  const advertised=response.headers.get("content-length");
  if(advertised!==null&&(!Number.isSafeInteger(Number(advertised))||
      Number(advertised)>MAX_UPSTREAM_BYTES||Number(advertised)<0)){
    throw new DotAliveGeminiFailure("response-oversize");
  }
  if(!response.body)throw new DotAliveGeminiFailure("response-invalid");
  const reader=response.body.getReader();
  const chunks:Uint8Array[]=[];let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>MAX_UPSTREAM_BYTES){
        await reader.cancel().catch(()=>undefined);
        throw new DotAliveGeminiFailure("response-oversize");
      }
      chunks.push(value);
    }
  }catch(e){
    if(e instanceof DotAliveGeminiFailure)throw e;
    throw new DotAliveGeminiFailure("response-invalid");
  }finally{
    reader.releaseLock();
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  try{
    return JSON.parse(
      new TextDecoder("utf-8",{fatal:true}).decode(bytes),
    ) as unknown;
  }catch{
    throw new DotAliveGeminiFailure("response-invalid");
  }
}
function code(status:number):ConstructorParameters<typeof DotAliveGeminiFailure>[0]{
  if(status===400)return "provider-400";
  if(status===401)return "provider-401";
  if(status===403)return "provider-403";
  if(status===404)return "provider-404";
  if(status===429)return "provider-429";
  // Distinguish an internal error from capacity and timeout failures.
  // Never read or return Google's untrusted error body or credentials.
  if(status===500)return "provider-500";
  if(status===502)return "provider-502";
  if(status===503)return "provider-503";
  if(status===504)return "provider-504";
  if(status>=500&&status<600)return "provider-5xx";
  return "provider-other";
}
export async function generateDotMeshG5Recipe(
  topic:DotMeshG5Topic,options:DotMeshG5GeminiOptions,
):Promise<DotMeshRecipeV1>{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5 unsupported request");
  }
  if(typeof options?.apiKey!=="string"||!options.apiKey.trim()||
     options.apiKey.length>2048||typeof options.model!=="string"||
     !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(options.model)){
    throw new RangeError("Invalid server-only Gemini mesh configuration");
  }
  const timeoutMs=options.timeoutMs??30_000;
  if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1000||timeoutMs>60_000){
    throw new RangeError("Invalid Gemini mesh timeout");
  }
  const payload={
    systemInstruction:{parts:[{text:dotMeshG5SystemInstruction(topic)}]},
    contents:[{role:"user",parts:[{text:
      "Propose a safe mesh recipe explaining: "+DOT_MESH_G5_TASKS[topic]+
      ". Reply with exactly one JSON recipe satisfying the given class and constraints."}]}],
    generationConfig:{
      responseMimeType:"application/json",
      temperature:.15,
      maxOutputTokens:OUTPUT_TOKENS,
    },
  };
  let response:Response;
  try{
    response=await (options.fetchImpl??fetch)(BASE+options.model+":generateContent",{
      method:"POST",
      headers:{"x-goog-api-key":options.apiKey,"content-type":"application/json"},
      body:JSON.stringify(payload),
      signal:AbortSignal.timeout(timeoutMs),
      cache:"no-store",redirect:"error",credentials:"omit",
    });
  }catch{
    throw new DotAliveGeminiFailure("network-or-timeout");
  }
  if(!response.ok)throw new DotAliveGeminiFailure(code(response.status));
  const raw=await readBounded(response);
  let text:string;
  try{
    text=extractDotAliveGeminiJson(raw);
  }catch{
    throw new DotAliveGeminiFailure("response-invalid");
  }
  try{
    return parseDotMeshG5Json(text,topic);
  }catch{
    throw new DotAliveGeminiFailure("dot-plan-rejected");
  }
}
