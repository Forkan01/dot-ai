import {
  compileDotMeshG51Animation,
  DOT_MESH_G51_PLANS,
  type DotMeshG51Plan,type DotMeshG51Compiled,
} from "@/lib/dotMeshG51Animation";
import {dotMeshG4Recipe} from "@/lib/dotMeshG4Examples";
import type {DotMeshRecipeV1} from "@/lib/dotMeshG4Recipes";
import {
  DOT_MESH_G5_TASKS,type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";

/**
 * G5.2 boundary: untrusted model JSON is NOT executable animation.
 * Exact fields, canonical component references, allowed operation,
 * fixed duration and segment boundaries are independently checked
 * by the G5.1 compiler against existing verified G4 mesh geometry.
 */
const MAX_JSON_CHARS=5000;
const MAX_CAPTION_CHARS=170;
const strictRecord=(value:unknown,fields:readonly string[]):Record<string,unknown>=>{
  if(value===null||typeof value!=="object"||Array.isArray(value)){
    throw new RangeError("DOT G5.2 animation proposal must be a record");
  }
  const o=value as Record<string,unknown>;
  const keys=Object.keys(o);
  if(keys.length!==fields.length||keys.some(key=>!fields.includes(key))){
    throw new RangeError("DOT G5.2 unsupported or missing JSON fields");
  }
  return o;
};
const plainCaption=(value:unknown)=>{
  if(typeof value!=="string"||
     value.length<12||value.length>MAX_CAPTION_CHARS||
     /[<>{}\u0000-\u001f\u007f]/.test(value)){
    throw new RangeError("DOT G5.2 invalid explanation caption");
  }
  return value;
};
export interface DotMeshG52Validated{
  readonly plan:DotMeshG51Plan;
  readonly compiled:DotMeshG51Compiled;
}
export function parseDotMeshG52Proposal(
  raw:unknown,topic:DotMeshG5Topic,
  recipe:DotMeshRecipeV1=dotMeshG4Recipe(topic),
):DotMeshG52Validated{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5.2 unknown animated topic");
  }
  const p=strictRecord(raw,[
    "format","version","topic","durationMs","operation","beats",
  ]);
  if(p.format!=="dot-mesh-animation"||
     p.version!==1||p.topic!==topic||p.durationMs!==10000){
    throw new RangeError("DOT G5.2 invalid animation identity/version");
  }
  const reference=DOT_MESH_G51_PLANS[topic];
  // Only supported semantic operation may be proposed. All important
  // IDs must match existing certified offline mesh object/port identities.
  const opKeys=Object.keys(reference.operation);
  const op=strictRecord(p.operation,opKeys);
  if(op.kind!==reference.operation.kind){
    throw new RangeError("DOT G5.2 unsupported motion operation");
  }
  for(const key of opKeys){
    if(key==="distance"){
      if(typeof op.distance!=="number"||
         !Number.isFinite(op.distance)||
         op.distance<2||op.distance>32){
        throw new RangeError("DOT G5.2 pulley travel outside range");
      }
    }else if(op[key]!==(
      reference.operation as unknown as Record<string,unknown>
    )[key]){
      throw new RangeError("DOT G5.2 motion targets unknown components");
    }
  }
  if(!Array.isArray(p.beats)||p.beats.length!==4){
    throw new RangeError("DOT G5.2 requires four fixed explanation stages");
  }
  const beats=p.beats.map((value,i)=>{
    const b=strictRecord(value,["id","startMs","endMs","caption"]);
    const expected=reference.beats[i];
    if(b.id!==expected.id||b.startMs!==expected.startMs||
       b.endMs!==expected.endMs){
      throw new RangeError("DOT G5.2 animation time stages invalid");
    }
    return {
      id:expected.id,
      startMs:expected.startMs,endMs:expected.endMs,
      caption:plainCaption(b.caption),
    };
  });
  const operation={
    ...reference.operation,
    ...(reference.operation.kind==="pulley-lift"
      ?{distance:op.distance as number}:{}),
  } as DotMeshG51Plan["operation"];
  const plan:DotMeshG51Plan={
    format:"dot-mesh-animation",version:1,topic,
    durationMs:10000,operation,beats,
  };
  const compiled=compileDotMeshG51Animation(recipe,plan);
  return {plan,compiled};
}
export function parseDotMeshG52Json(
  text:string,topic:DotMeshG5Topic,
  recipe:DotMeshRecipeV1=dotMeshG4Recipe(topic),
):DotMeshG52Validated{
  if(typeof text!=="string"||text.length<60||
     text.length>MAX_JSON_CHARS){
    throw new RangeError("DOT G5.2 provider JSON outside size budget");
  }
  let data:unknown;
  try{data=JSON.parse(text) as unknown;}
  catch{throw new RangeError("DOT G5.2 malformed provider JSON");}
  return parseDotMeshG52Proposal(data,topic,recipe);
}
