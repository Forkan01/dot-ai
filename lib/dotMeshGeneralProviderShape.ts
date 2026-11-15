/**
 * Narrow, deterministic provider-only JSON compatibility layer.
 *
 * Correct ONLY omitted empty recipe collections; never infer geometry,
 * semantic objects, links, motions or educational claims. Strict G5.5/G4
 * validation and compilation still decide whether the result is accepted.
 */
const ROOT=["format","version","question","recipe","durationMs","beats","motions"] as const;
const RECIPE=[
  "format","version","id","title","description",
  "objects","ports","parts","constraints","rotations",
] as const;
const OBJECT=["id","label","pivot"] as const;
const PART=["id","ownerId","color","layer","shape"] as const;
const PORT=["id","ownerId","local"] as const;
const MOTION=["objectId","kind","startMs","endMs","dx","dy","turns"] as const;
const BEAT=["id","startMs","endMs","caption"] as const;
const ROTATION=["objectId","turnsPerCycle"] as const;
const SHAPES:Readonly<Record<string,readonly string[]>>={
  disk:["kind","center","radius"],
  ring:["kind","center","outerRadius","innerRadius"],
  box:["kind","center","width","height","angle"],
  gear:["kind","center","teeth","module","boreRadius","phase"],
  arc:["kind","center","radius","thickness","startAngle","sweepAngle"],
  bar:["kind","fromPort","toPort","thickness"],
  "tube-walls":["kind","fromPort","toPort","diameter","wall"],
  curve:["kind","controls","thickness"],
};
const CONSTRAINTS:Readonly<Record<string,readonly string[]>>={
  "gear-pitch":["kind","firstId","secondId","tolerance"],
  "port-distance":["kind","firstPort","secondPort","distance","tolerance"],
  "port-in-box":["kind","portId","boxPartId","tolerance"],
};
type JsonObject=Record<string,unknown>;
const object=(v:unknown):v is JsonObject=>
  v!==null&&typeof v==="object"&&!Array.isArray(v)&&
  Object.getPrototypeOf(v)===Object.prototype;
const exact=(value:unknown,keys:readonly string[])=>object(value)&&
  Object.keys(value).length===keys.length&&
  keys.every(k=>Object.hasOwn(value,k));
const subset=(value:JsonObject,keys:readonly string[])=>
  Object.keys(value).every(k=>keys.includes(k));

/** Source JSON must already be bounded before calling this helper. */
export function normalizeDotMeshProviderShape(raw:unknown):unknown{
  if(!object(raw)||!subset(raw,ROOT)||!object(raw.recipe)||
    !subset(raw.recipe,RECIPE))return raw;
  const recipe=raw.recipe;
  // Only three zero-or-more collections can be inferred safely when absent.
  // Never replace null, a malformed field, unknown field, or a nonempty array.
  if(!["format","version","id","title","description","objects","parts"]
    .every(k=>Object.hasOwn(recipe,k)))return raw;
  const missing=["ports","constraints","rotations"]
    .filter(k=>!Object.hasOwn(recipe,k));
  if(missing.length===0)return raw;
  return {
    ...raw,
    recipe:{
      ...recipe,
      ...Object.fromEntries(missing.map(k=>[k,[]])),
    },
  };
}

/** Fixed diagnostic labels only; model keys and values are never exposed. */
export type DotMeshSchemaSection=
  |"top-level"|"recipe"|"object"|"port"|"part"|"shape"
  |"constraint"|"rotation"|"beat"|"motion"|"unknown";

function mismatchInArray(
  arr:unknown,keys:readonly string[],
):boolean{
  return !Array.isArray(arr)||
    arr.some(item=>!exact(item,keys));
}
function typedCollection(
  arr:unknown,kindMap:Readonly<Record<string,readonly string[]>>,
):boolean{
  return !Array.isArray(arr)||arr.some(item=>{
    if(!object(item)||typeof item.kind!=="string")return true;
    const keys=kindMap[item.kind];
    return !keys||!exact(item,keys);
  });
}
export function locateDotMeshProviderSchemaIssue(
  raw:unknown,
):DotMeshSchemaSection{
  if(!exact(raw,ROOT))return "top-level";
  const recipe=(raw as JsonObject).recipe;
  if(!exact(recipe,RECIPE))return "recipe";
  const r=recipe as JsonObject;
  if(mismatchInArray(r.objects,OBJECT))return "object";
  if(mismatchInArray(r.ports,PORT))return "port";
  if(mismatchInArray(r.parts,PART))return "part";
  if((r.parts as unknown[]).some(p=>
    !object(p)||!object(p.shape)||
    typeof p.shape.kind!=="string"||
    !Object.hasOwn(SHAPES,p.shape.kind)||
    !exact(p.shape,SHAPES[p.shape.kind]))){
    return "shape";
  }
  if(typedCollection(r.constraints,CONSTRAINTS))return "constraint";
  if(mismatchInArray(r.rotations,ROTATION))return "rotation";
  const top=raw as JsonObject;
  if(mismatchInArray(top.beats,BEAT))return "beat";
  if(mismatchInArray(top.motions,MOTION))return "motion";
  return "unknown";
}

/** On a well-formed Gemini envelope, normalize known omissions without
 * changing malformed JSON or the strict 24k JSON text budget. */
export function normalizeDotMeshProviderText(text:string):string{
  if(typeof text!=="string"||text.length<80||text.length>24000)return text;
  try{
    const raw:unknown=JSON.parse(text);
    const normalized=normalizeDotMeshProviderShape(raw);
    if(normalized===raw)return text;
    const result=JSON.stringify(normalized);
    return result.length<=24000?result:text;
  }catch{return text;}
}
