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
  ellipse:["kind","center","radiusX","radiusY"],
  polygon:["kind","points"],
  capsule:["kind","from","to","thickness"],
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
const OBJECT_ALIAS_KEYS=["id","label","pivot","name","position"] as const;
const SAFE_ID=/^[a-z][a-z0-9-]{0,47}$/;
function canonicalObjectId(id:unknown):string|null{
  if(typeof id!=="string"||id.length<1||id.length>96)return null;
  const result=id.trim().toLowerCase().replace(/[\s_]+/g,"-");
  return SAFE_ID.test(result)?result:null;
}
function mapObjectReference(value:unknown,ids:ReadonlyMap<string,string>):unknown{
  return typeof value==="string"?(ids.get(value)??value):value;
}

/**
 * Repairs only verifiable representational differences in provider output:
 * omitted EMPTY recipe collections; exact name->label, position->pivot
 * aliases; and collision-free object ID casing/underscores/spaces.
 *
 * Every semantic reference to a transformed object ID is updated together.
 * No objects, geometry, motion, links or educational claims are synthesized.
 * Any unrecognized fields, conflicts or unsafe values go to the original
 * strict parser; none are stripped or silently accepted.
 */
export function normalizeDotMeshProviderShape(raw:unknown):unknown{
  if(!object(raw)||!exact(raw,ROOT)||!object(raw.recipe)||
     !subset(raw.recipe,RECIPE))return raw;
  const recipe=raw.recipe;
  if(!["format","version","id","title","description","objects","parts"]
    .every(k=>Object.hasOwn(recipe,k)))return raw;
  const missing=["ports","constraints","rotations"]
    .filter(k=>!Object.hasOwn(recipe,k));
  const preparedRecipe:JsonObject=missing.length===0?recipe:{
    ...recipe,...Object.fromEntries(missing.map(k=>[k,[]])),
  };
  const prepared=missing.length===0?raw:{
    ...raw,recipe:preparedRecipe,
  };
  if(!Array.isArray(preparedRecipe.objects)||
     !Array.isArray(preparedRecipe.parts)||
     !Array.isArray(preparedRecipe.ports)||
     !Array.isArray(preparedRecipe.constraints)||
     !Array.isArray(preparedRecipe.rotations)||
     !Array.isArray(raw.motions))return prepared;

  const ids=new Map<string,string>();
  const normalizedIds=new Set<string>();
  const objects:JsonObject[]=[];
  let changed=false;
  for(const entry of preparedRecipe.objects){
    if(!object(entry)||!subset(entry,OBJECT_ALIAS_KEYS)||
       typeof entry.id!=="string"||ids.has(entry.id))return prepared;
    const hasLabel=Object.hasOwn(entry,"label");
    const hasName=Object.hasOwn(entry,"name");
    const hasPivot=Object.hasOwn(entry,"pivot");
    const hasPosition=Object.hasOwn(entry,"position");
    // A conflicting or incomplete object is not repairable by guessing.
    if(hasLabel===hasName||hasPivot===hasPosition)return prepared;
    const label=hasLabel?entry.label:entry.name;
    const pivot=hasPivot?entry.pivot:entry.position;
    const id=canonicalObjectId(entry.id);
    if(id===null||normalizedIds.has(id)||!exact(pivot,["x","y"]))
      return prepared;
    ids.set(entry.id,id);
    normalizedIds.add(id);
    changed ||= id!==entry.id||hasName||hasPosition;
    objects.push({id,label,pivot});
  }
  if(!changed)return prepared;
  const mapId=(id:unknown)=>mapObjectReference(id,ids);
  const replaceOwner=(entry:unknown):unknown=>object(entry)
    ?{...entry,ownerId:mapId(entry.ownerId)}:entry;
  const replaceRotation=(entry:unknown):unknown=>object(entry)
    ?{...entry,objectId:mapId(entry.objectId)}:entry;
  const replaceConstraint=(entry:unknown):unknown=>{
    if(!object(entry)||entry.kind!=="gear-pitch")return entry;
    return {...entry,firstId:mapId(entry.firstId),
      secondId:mapId(entry.secondId)};
  };
  return {
    ...raw,
    recipe:{
      ...preparedRecipe,objects,
      parts:preparedRecipe.parts.map(replaceOwner),
      ports:preparedRecipe.ports.map(replaceOwner),
      rotations:preparedRecipe.rotations.map(replaceRotation),
      constraints:preparedRecipe.constraints.map(replaceConstraint),
    },
    motions:raw.motions.map(replaceRotation),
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
/** Additional fixed, non-sensitive diagnostics for the object section. */
export type DotMeshObjectSchemaIssue=
  "collection"|"fields"|"id"|"pivot"|"duplicate-id"|"unknown";

export function locateDotMeshProviderObjectIssue(
  raw:unknown,
):DotMeshObjectSchemaIssue{
  if(!object(raw)||!object(raw.recipe)||
     !Array.isArray(raw.recipe.objects))return "collection";
  const ids=new Set<string>();
  for(const entry of raw.recipe.objects){
    if(!exact(entry,OBJECT))return "fields";
    const obj=entry as JsonObject;
    if(typeof obj.id!=="string"||!SAFE_ID.test(obj.id))return "id";
    if(ids.has(obj.id))return "duplicate-id";
    ids.add(obj.id);
    if(!exact(obj.pivot,["x","y"])||
       !(typeof (obj.pivot as JsonObject).x==="number"&&
         Number.isFinite((obj.pivot as JsonObject).x))||
       !(typeof (obj.pivot as JsonObject).y==="number"&&
         Number.isFinite((obj.pivot as JsonObject).y))){
      return "pivot";
    }
  }
  return "unknown";
}

export function locateDotMeshProviderSchemaIssue(
  raw:unknown,
  expectedQuestion?:string,
):DotMeshSchemaSection{
  if(!exact(raw,ROOT))return "top-level";
  const top=raw as JsonObject;
  if(top.format!=="dot-mesh-general-experience"||
    top.version!==1||top.durationMs!==10000||
    typeof top.question!=="string"||
    (expectedQuestion!==undefined&&top.question!==expectedQuestion)){
    return "top-level";
  }
  const recipe=top.recipe;
  if(!exact(recipe,RECIPE))return "recipe";
  const r=recipe as JsonObject;
  if(r.format!=="dot-mesh-recipe"||r.version!==1||
     r.id!=="general-explanation")return "recipe";
  const id=/^[a-z][a-z0-9-]{0,47}$/;
  if(mismatchInArray(r.objects,OBJECT)||
     (r.objects as unknown[]).some(obj=>
       !object(obj)||typeof obj.id!=="string"||!id.test(obj.id)||
       !exact(obj.pivot,["x","y"]))){
    return "object";
  }
  if(mismatchInArray(r.ports,PORT)||
     (r.ports as unknown[]).some(port=>
       !object(port)||typeof port.id!=="string"||!id.test(port.id)||
       typeof port.ownerId!=="string"||!id.test(port.ownerId))){
    return "port";
  }
  if(mismatchInArray(r.parts,PART)||
     (r.parts as unknown[]).some(part=>
       !object(part)||typeof part.id!=="string"||!id.test(part.id)||
       typeof part.ownerId!=="string"||!id.test(part.ownerId))){
    return "part";
  }
  if((r.parts as unknown[]).some(p=>
    !object(p)||!object(p.shape)||
    typeof p.shape.kind!=="string"||
    !Object.hasOwn(SHAPES,p.shape.kind)||
    !exact(p.shape,SHAPES[p.shape.kind]))){
    return "shape";
  }
  if(typedCollection(r.constraints,CONSTRAINTS))return "constraint";
  if(mismatchInArray(r.rotations,ROTATION))return "rotation";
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
