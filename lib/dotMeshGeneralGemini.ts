import {
  DotAliveGeminiFailure,extractDotAliveGeminiJson,
  type DotAliveGeminiOptions,type DotAliveGeminiFailureCode,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  parseDotMeshGeneralJson,validateDotGeneralQuestion,
  type DotMeshGeneralPlan,
} from "@/lib/dotMeshGeneralPlan";
import {buildDotMeshGeneralOffline} from "@/lib/dotMeshGeneralOffline";

const BASE="https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_BYTES=65000;
const OUTPUT_TOKENS=6800;
const responseCode=(status:number):DotAliveGeminiFailureCode=>{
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
};
async function boundedJson(response:Response):Promise<unknown>{
  const length=response.headers.get("content-length");
  if(length!==null&&(!Number.isSafeInteger(Number(length))||
     Number(length)<0||Number(length)>MAX_BYTES)){
    throw new DotAliveGeminiFailure("response-oversize");
  }
  if(!response.body)throw new DotAliveGeminiFailure("response-invalid");
  const reader=response.body.getReader();
  const chunks:Uint8Array[]=[];let count=0;
  try{
    while(true){
      const chunk=await reader.read();
      if(chunk.done)break;
      count+=chunk.value.byteLength;
      if(count>MAX_BYTES){
        await reader.cancel().catch(()=>undefined);
        throw new DotAliveGeminiFailure("response-oversize");
      }
      chunks.push(chunk.value);
    }
  }catch(error){
    if(error instanceof DotAliveGeminiFailure)throw error;
    throw new DotAliveGeminiFailure("response-invalid");
  }finally{reader.releaseLock();}
  const combined=new Uint8Array(count);
  let at=0;
  for(const chunk of chunks){combined.set(chunk,at);at+=chunk.length;}
  try{return JSON.parse(
    new TextDecoder("utf-8",{fatal:true}).decode(combined),
  ) as unknown;}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
}
export function dotMeshGeneralSystemInstruction():string{
  const reference=buildDotMeshGeneralOffline("How does photosynthesis work?")!;
  return [
    "You are DOT Engine's conservative 2D mesh-visual learning planner.",
    "Output a single JSON object matching dot-mesh-general-experience V1 schema. No prose outside JSON.",
    "You must illustrate the USER'S ACTUAL TOPIC, not copy the example subject.",
    "Use the exact given question as the question field. Recipe id MUST be general-explanation.",
    "All objects have absolute 480x360 pivots, while disk/ring/box/gear/arc centers are local to the owning object.",
    "Use 2-10 semantic objects, 2-24 real triangular mesh parts, 0-24 ports, 0-14 constraints, and 0-8 G4 rotation rules.",
    "Each object requires id,label,pivot; each part requires id,ownerId,color(#rrggbb),layer,shape.",
    "Allowed mesh shape kinds: disk(center,radius), ring(center,outerRadius,innerRadius), box(center,width,height,angle), gear(center,teeth,module,boreRadius,phase), arc(center,radius,thickness,startAngle,sweepAngle), bar(fromPort,toPort,thickness), tube-walls(fromPort,toPort,diameter,wall), curve(controls[4 points],thickness).",
    "Constraints allowed: gear-pitch, port-distance and port-in-box. If not required, use an empty constraints array.",
    "Always prefer accurate and recognizable schematic shapes; use labels to identify parts clearly.",
    "NO raw mesh vertices, triangle indices, polygons, JavaScript, HTML, SVG, shader sources, images or external links.",
    "Each animated object must have a separate motion instruction with EXACT fields objectId,kind,startMs,endMs,dx,dy,turns.",
    "Allowed motion kinds translate, rotate, orbit. Translate: turns=0, dx/dy each -32..32; rotate: dx=dy=0, turns between -1..1; orbit: dx=dy as radius 10..75, turns=1 or -1.",
    "Motion times must be within 0..10000ms, with a minimum 700ms duration. Each object may have at most one motion.",
    "Do NOT move an object that carries a connected bar/tube or a geometric constraint: its endpoints would visually detach. For linked mechanisms, use G4 rotations instead.",
    "An orbiting object must begin horizontally to the right of the orbit center, and the orbit marker should be a stationary ring with the corresponding radius.",
    "The 10-second four stages are fixed: identify 0-1500, actuate 1500-5200, explain 5200-7700, review 7700-10000.",
    "Captions are plain text 12-160 characters, describe exactly what the meshes show and do NOT invent unmodeled physical effects.",
    "Use 1-6 simple motions that are visually meaningful and remain inside the 480x360 canvas at every time.",
    "Diagrams are simplified teaching models, not complete physics or scientific certifications. Note important omitted context in the caption.",
    "The reference below demonstrates the strict data schema for an unrelated learning concept; DO NOT repeat its photosynthesis content when the requested topic differs.",
    JSON.stringify(reference.plan),
  ].join("\n");
}
export async function generateDotMeshGeneralPlan(
  rawQuestion:string,options:DotAliveGeminiOptions,
):Promise<DotMeshGeneralPlan>{
  const question=validateDotGeneralQuestion(rawQuestion);
  if(typeof options?.apiKey!=="string"||!options.apiKey.trim()||
     options.apiKey.length>2048||
     typeof options.model!=="string"||
     !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(options.model)){
    throw new RangeError("DOT general Gemini server configuration invalid");
  }
  const timeout=options.timeoutMs??45000;
  if(!Number.isSafeInteger(timeout)||timeout<1000||timeout>60000){
    throw new RangeError("DOT general Gemini timeout out of bounds");
  }
  const payload={
    systemInstruction:{parts:[{text:dotMeshGeneralSystemInstruction()}]},
    contents:[{role:"user",parts:[{text:
      "Create one semantic mesh-based educational diagram with meaningful animated objects, answering exactly: "+question,
    }]}],
    generationConfig:{
      responseMimeType:"application/json",
      temperature:0.2,maxOutputTokens:OUTPUT_TOKENS,
    },
  };
  let response:Response;
  try{
    response=await (options.fetchImpl??fetch)(
      BASE+options.model+":generateContent",{
        method:"POST",
        headers:{
          "x-goog-api-key":options.apiKey,"content-type":"application/json",
        },
        body:JSON.stringify(payload),
        credentials:"omit",redirect:"error",cache:"no-store",
        signal:AbortSignal.timeout(timeout),
      },
    );
  }catch{throw new DotAliveGeminiFailure("network-or-timeout");}
  if(!response.ok)throw new DotAliveGeminiFailure(
    responseCode(response.status),
  );
  const envelope=await boundedJson(response);
  let text:string;
  try{text=extractDotAliveGeminiJson(envelope);}
  catch{throw new DotAliveGeminiFailure("response-invalid");}
  try{return parseDotMeshGeneralJson(text,question).plan;}
  catch{throw new DotAliveGeminiFailure("dot-plan-rejected");}
}
