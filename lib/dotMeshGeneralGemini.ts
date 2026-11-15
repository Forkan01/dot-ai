import {
  DotAliveGeminiFailure,extractDotAliveGeminiJson,
  type DotAliveGeminiOptions,type DotAliveGeminiFailureCode,
} from "@/lib/dotAliveGeminiVisualSearch";
import {
  parseDotMeshGeneralJson,validateDotGeneralQuestion,
  type DotMeshGeneralPlan,
} from "@/lib/dotMeshGeneralPlan";
import {buildDotMeshGeneralOffline} from "@/lib/dotMeshGeneralOffline";
import {
  DOT_MESH_SEMANTIC_FORMAT,
  dotMeshSemanticSystemInstruction,
  parseDotMeshSemanticJson,
  compileDotMeshSemanticPlan,
} from "@/lib/dotMeshSemanticV1";
import {assertDotMeshGeneralVisualQuality} from "@/lib/dotMeshGeneralVisualQuality";
import {classifyDotMeshGeneralFailure,
  DotMeshGeneralSchemaFailure} from "@/lib/dotMeshGeneralFailure";
import {locateDotMeshProviderSchemaIssue,
  locateDotMeshProviderObjectIssue,
  normalizeDotMeshProviderText} from "@/lib/dotMeshGeneralProviderShape";

const BASE="https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_BYTES=65000;
const OUTPUT_TOKENS=2400;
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
    "FIRST-REQUEST VISUAL PLANNING: Before writing the final JSON, identify the user's essential physical or conceptual objects, meaningful connections, which shapes best represent them, and ONE clear cause-and-effect motion. Verify the proposed diagram is understandable without relying on its caption.",
    "SELF-CHECK BEFORE RETURNING: Are all named objects actually visible as mesh parts? Are shapes recognizable rather than repeated anonymous boxes? Are essential connected parts linked by valid ports? Does the animation show the asserted mechanism, remain inside 480x360 and avoid disconnecting mechanical links? Are captions scientifically cautious and faithful to what is rendered? Revise internally before returning ONLY final JSON.",
    "Do not output the planning, critique, chain of thought, or two versions. Return exactly ONE final JSON object in ONE Gemini request.",
    "For reliable first-pass plans, prefer 2-6 meaningful objects, 3-12 simple parts, 0-12 ports, 0-6 necessary constraints and 1-3 independent motions. Do not add decorative objects or needless constraints.",
    "Top-level keys exactly: format, version, question, recipe, durationMs, beats, motions. Set format dot-mesh-general-experience, version 1, durationMs 10000.",
    "Recipe keys exactly: format, version, id, title, description, objects, ports, parts, constraints, rotations. Set recipe format dot-mesh-recipe, version 1, id general-explanation.",
    "CRITICAL EXACT FIELDS: Always include ports:[], constraints:[], rotations:[] when unused. Do NOT omit these keys, and do NOT use null in place of an empty array. Include beats and motions with all required fields.",
    "Each object EXACTLY has id,label,pivot; each pivot is an object with numeric x,y. Each part EXACTLY has id,ownerId,color,layer,shape. Every shape has a kind, and ONLY the fields for that kind. A disk shape has kind,center,radius. A box has kind,center,width,height,angle. A ring has kind,center,outerRadius,innerRadius. A bar has kind,fromPort,toPort,thickness.",
    "OBJECT FORMAT IS CRITICAL: each recipe.objects array entry must have exactly THREE keys: id, label, pivot. Example: {\"id\":\"input-layer\",\"label\":\"Input layer\",\"pivot\":{\"x\":105,\"y\":180}}. Use lowercase hyphenated ID strings (not capitals, underscores or spaces); object labels are human-readable. Do not add kind, type, description, shape, center, x, y or any fourth object field. All mesh shapes belong in recipe.parts, not recipe.objects.",
    "Each motion EXACTLY has objectId,kind,startMs,endMs,dx,dy,turns, including zeros. Each beat EXACTLY has id,startMs,endMs,caption. Never add any explanatory keys such as type, animation, keyframes, label to a part, or position instead of pivot.",

    "Four beats EXACTLY: identify [0,1500], actuate [1500,5200], explain [5200,7700], review [7700,10000]. Each beat has only id,startMs,endMs,caption in that order.",
    "Each object must own at least one visible mesh part. Each part's ownerId must match an existing object ID. Every connected bar/tube port must exist and refer to an existing object.",
    "For generic educational diagrams, prefer disk, ring, box or arc shapes with small local centers and valid dimensions. Use bar/tube-walls only for genuine connections with correctly defined ports. Use gears/constraints only when mechanics demand them.",
    "An unconnected object may translate slightly; a rotating object needs a stable disk/ring/box/gear/arc and must not also have a G4 rotation rule. Never independently move a constraint-bound or bar/tube-connected object.",
    "Motions are temporary educational excursions; use one motion per object. For translate, turns=0 and |dx|,|dy| <=32 with at least 4 units total. For rotate, dx=dy=0, turns magnitude >=0.08. For orbit, dx=dy=radius 10-75, turns must equal 1 or -1.",
    "Keep geometry in 480x360 for the entire motion. Give at least two visibly distinct, spatially separated objects with correct labels and a meaningful animated event.",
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
    systemInstruction:{parts:[{text:dotMeshSemanticSystemInstruction()}]},
    contents:[{role:"user",parts:[{text:
      "Return the compact dot-mesh-semantic-v1 concept and relationship plan for this exact question: "+question,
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
  // A compact semantic response is constructed locally into the existing
  // trusted G5.5 mesh output. Legacy full-plan fixtures remain compatible.
  let responseFormat:unknown;
  try{
    const parsed:unknown=JSON.parse(text);
    if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed)&&
       "format" in parsed)responseFormat=parsed.format;
  }catch{/* The bounded parser below will reject malformed JSON. */}
  const normalizedText=normalizeDotMeshProviderText(text);
  try{
    if(responseFormat===DOT_MESH_SEMANTIC_FORMAT){
      return compileDotMeshSemanticPlan(
        parseDotMeshSemanticJson(text,question),
      ).plan;
    }
    if(responseFormat!=="dot-mesh-general-experience"&&
       responseFormat!==undefined){
      throw new RangeError("DOT semantic plan identity or question mismatch");
    }
    return assertDotMeshGeneralVisualQuality(
      parseDotMeshGeneralJson(normalizedText,question),
    ).plan;
  }catch(error){
    const code=classifyDotMeshGeneralFailure(error);
    if(code==="dot-mesh-schema-rejected"){
      let section:ReturnType<typeof locateDotMeshProviderSchemaIssue>="unknown";
      let issue:ReturnType<typeof locateDotMeshProviderObjectIssue>="unknown";
      try{
        // Diagnose the SAME normalized input that strict validation saw.
        const raw:unknown=JSON.parse(normalizedText);
        section=locateDotMeshProviderSchemaIssue(raw,question);
        if(section==="object")issue=locateDotMeshProviderObjectIssue(raw);
      }catch{/* Never expose model data or parsing details. */}
      throw new DotMeshGeneralSchemaFailure(section,issue);
    }
    throw new DotAliveGeminiFailure(code);
  }
}
