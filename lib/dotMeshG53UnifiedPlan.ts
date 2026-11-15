import {dotMeshG4Recipe,dotMeshG4GearboxVariant} from "@/lib/dotMeshG4Examples";
import type {DotMeshRecipeV1} from "@/lib/dotMeshG4Recipes";
import {
  DOT_MESH_G5_TASKS,parseDotMeshG5Proposal,
  type DotMeshG5Topic,
} from "@/lib/dotMeshG5PlanValidation";
import {
  DOT_MESH_G51_PLANS,type DotMeshG51Plan,
  type DotMeshG51Compiled,
} from "@/lib/dotMeshG51Animation";
import {parseDotMeshG52Proposal} from "@/lib/dotMeshG52PlanValidation";

/**
 * G5.3 unifies model-proposed GEOMETRY + ANIMATION atomically.
 * The animation must compile against the PROPOSED geometry, never
 * against a substitute G4 reference. No partial success or fallback.
 *
 * Supported initial scope remains three curated schematic mechanisms.
 * This is not an unrestricted scene/physics/animation generator.
 */
export interface DotMeshG53Proposal {
  readonly format:"dot-mesh-experience";
  readonly version:1;
  readonly topic:DotMeshG5Topic;
  readonly geometry:DotMeshRecipeV1;
  readonly animation:DotMeshG51Plan;
}
export interface DotMeshG53Accepted {
  readonly proposal:DotMeshG53Proposal;
  readonly compiled:DotMeshG51Compiled;
  /** Positions, shapes and geometric port/constraint topology changed. */
  readonly geometryChanged:boolean;
  /** Colors or layer assignment changed without new geometry. */
  readonly appearanceChanged:boolean;
  /** Rotation rules or bounded kinematic operation changed. */
  readonly motionChanged:boolean;
  /** Educational stage captions changed independently of motion. */
  readonly explanationChanged:boolean;
  /** Compatibility alias: motion or explanatory stage changed. */
  readonly animationChanged:boolean;
}
const ID=/^[a-z][a-z0-9-]{0,47}$/;
const MAX_JSON=24000;
function exact(value:unknown,fields:readonly string[]):Record<string,unknown>{
  if(!value||typeof value!=="object"||Array.isArray(value)){
    throw new RangeError("DOT G5.3 proposal must be a JSON object");
  }
  const data=value as Record<string,unknown>;
  const keys=Object.keys(data);
  if(keys.length!==fields.length||keys.some(key=>!fields.includes(key))){
    throw new RangeError("DOT G5.3 unexpected or missing proposal field");
  }
  return data;
}
function mustIds(ids:readonly string[],needed:readonly string[],label:string):void{
  const found=new Set(ids);
  for(const id of needed){
    if(!ID.test(id)||!found.has(id)){
      throw new RangeError("DOT G5.3 missing animation "+label+": "+id);
    }
  }
}
function edge(
  recipe:DotMeshRecipeV1,a:string,b:string,
):boolean{
  return recipe.constraints.some(c=>c.kind==="gear-pitch"&&
    ((c.firstId===a&&c.secondId===b)||
     (c.firstId===b&&c.secondId===a)));
}
function owner(
  recipe:DotMeshRecipeV1,portId:string,expected:string,
):void {
  if(recipe.ports.find(p=>p.id===portId)?.ownerId!==expected){
    throw new RangeError("DOT G5.3 incompatible motion port: "+portId);
  }
}
function ensureCompatibleGeometry(
  geometry:DotMeshRecipeV1,topic:DotMeshG5Topic,
):void{
  const objects=geometry.objects.map(o=>o.id);
  const partIds=geometry.parts.map(p=>p.id);
  if(topic==="gearbox"){
    mustIds(objects,["drive","idler","output"],"object");
    const gears=geometry.parts.filter(p=>p.shape.kind==="gear");
    if(gears.length!==3||!["drive","idler","output"].every(id=>
       gears.filter(p=>p.ownerId===id).length===1)){
      throw new RangeError("DOT G5.3 gear motion does not bind three toothed objects");
    }
    if(!edge(geometry,"drive","idler")||
       !edge(geometry,"idler","output")){
      throw new RangeError("DOT G5.3 gear motion lacks exact pitch connections");
    }
    mustIds(geometry.rotations.map(r=>r.objectId),
      ["drive","idler","output"],"rotation");
  }else if(topic==="pulley"){
    mustIds(objects,["wheel","cable","handle","load","frame"],"object");
    mustIds(partIds,["left-cable","right-cable","cable-arc"],"part");
    for(const [name,host] of [
      ["wheel-left","wheel"],["wheel-right","wheel"],
      ["handle-top","handle"],["weight-top","load"],
    ] as const)owner(geometry,name,host);
    const left=geometry.parts.find(p=>p.id==="left-cable");
    const right=geometry.parts.find(p=>p.id==="right-cable");
    const arc=geometry.parts.find(p=>p.id==="cable-arc");
    if(left?.ownerId!=="cable"||right?.ownerId!=="cable"||
       arc?.ownerId!=="cable"||arc.shape.kind!=="arc"||
       left.shape.kind!=="bar"||right.shape.kind!=="bar"){
      throw new RangeError("DOT G5.3 animated rope does not attach to stable cable mesh");
    }
    const wheel=geometry.objects.find(o=>o.id==="wheel")!;
    const cable=geometry.objects.find(o=>o.id==="cable")!;
    const pLeft=geometry.ports.find(p=>p.id==="wheel-left")!;
    const pRight=geometry.ports.find(p=>p.id==="wheel-right")!;
    const center={
      x:cable.pivot.x+arc.shape.center.x,
      y:cable.pivot.y+arc.shape.center.y,
    };
    const leftWorld={
      x:wheel.pivot.x+pLeft.local.x,y:wheel.pivot.y+pLeft.local.y,
    };
    const rightWorld={
      x:wheel.pivot.x+pRight.local.x,y:wheel.pivot.y+pRight.local.y,
    };
    // G5.1 can only remesh two free spans around a fixed upper wrap.
    // Reject a model's disconnected wrap even if static G4 compilation passes.
    if(Math.hypot(center.x-wheel.pivot.x,center.y-wheel.pivot.y)>1||
       Math.abs(Math.hypot(center.x-leftWorld.x,center.y-leftWorld.y)-
         arc.shape.radius)>2||
       Math.abs(Math.hypot(center.x-rightWorld.x,center.y-rightWorld.y)-
         arc.shape.radius)>2||
       Math.abs(leftWorld.y-rightWorld.y)>1||
       leftWorld.x>=rightWorld.x){
      throw new RangeError("DOT G5.3 cable wrap is disconnected from pulley contact ports");
    }
  }else if(topic==="pipe-network"){
    mustIds(objects,["source","junction","upper","lower"],"object");
    for(const [name,host] of [
      ["inlet","source"],["junction-center","junction"],
      ["upper-outlet","upper"],["lower-outlet","lower"],
    ] as const)owner(geometry,name,host);
    const joins=[["inlet","junction-center"],
      ["junction-center","upper-outlet"],
      ["junction-center","lower-outlet"]] as const;
    for(const [a,b] of joins){
      if(!geometry.parts.some(p=>p.shape.kind==="tube-walls"&&
         p.shape.fromPort===a&&p.shape.toPort===b)){
        throw new RangeError("DOT G5.3 missing physical pipe branch for animated arrow");
      }
    }
  }
}
export function dotMeshG53Reference(topic:DotMeshG5Topic):DotMeshG53Proposal{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5.3 unsupported topic");
  }
  return {
    format:"dot-mesh-experience",
    version:1,topic,
    geometry:dotMeshG4Recipe(topic),
    animation:DOT_MESH_G51_PLANS[topic],
  };
}
export function parseDotMeshG53Proposal(
  raw:unknown,topic:DotMeshG5Topic,
):DotMeshG53Accepted{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5.3 unsupported topic");
  }
  const top=exact(raw,["format","version","topic","geometry","animation"]);
  if(top.format!=="dot-mesh-experience"||top.version!==1||
     top.topic!==topic){
    throw new RangeError("DOT G5.3 invalid experience version or topic");
  }
  // First validate geometric topology with all existing G4/G5 checks.
  const geometry=parseDotMeshG5Proposal(top.geometry,topic);
  ensureCompatibleGeometry(geometry,topic);
  // Crucial: animation validates its targets and swept mesh bounds
  // against precisely the model-returned geometry above.
  const validated=parseDotMeshG52Proposal(top.animation,topic,geometry);
  const proposal:DotMeshG53Proposal={
    format:"dot-mesh-experience",version:1,topic,
    geometry,animation:validated.plan,
  };
  const ref=dotMeshG53Reference(topic);
  const geometryFingerprint=(r:DotMeshRecipeV1)=>JSON.stringify({
    objects:r.objects.map(o=>({id:o.id,pivot:o.pivot})),
    ports:r.ports,
    parts:r.parts.map(p=>({id:p.id,ownerId:p.ownerId,shape:p.shape})),
    constraints:r.constraints,
  });
  const appearanceFingerprint=(r:DotMeshRecipeV1)=>JSON.stringify(
    r.parts.map(p=>({id:p.id,color:p.color,layer:p.layer})),
  );
  const motionChanged=JSON.stringify({
    rotations:geometry.rotations,operation:validated.plan.operation,
  })!==JSON.stringify({
    rotations:ref.geometry.rotations,operation:ref.animation.operation,
  });
  const explanationChanged=JSON.stringify(
    validated.plan.beats.map(b=>b.caption),
  )!==JSON.stringify(ref.animation.beats.map(b=>b.caption));
  return {
    proposal,compiled:validated.compiled,
    geometryChanged:geometryFingerprint(geometry)!==
      geometryFingerprint(ref.geometry),
    appearanceChanged:appearanceFingerprint(geometry)!==
      appearanceFingerprint(ref.geometry),
    motionChanged,explanationChanged,
    animationChanged:motionChanged||explanationChanged,
  };
}
export function parseDotMeshG53Json(
  text:string,topic:DotMeshG5Topic,
):DotMeshG53Accepted{
  if(typeof text!=="string"||text.length<90||text.length>MAX_JSON){
    throw new RangeError("DOT G5.3 provider response outside JSON budget");
  }
  let data:unknown;
  try{data=JSON.parse(text) as unknown;}
  catch{throw new RangeError("DOT G5.3 malformed JSON response");}
  return parseDotMeshG53Proposal(data,topic);
}

/**
 * FREE deterministic visual QA only. No provider requests and never
 * labeled as Gemini generation. Proves the unified validator/viewer can
 * execute a scene that differs from the original G4/G5.1 reference.
 */
export function dotMeshG53OfflineVariation(
  topic:DotMeshG5Topic,
):DotMeshG53Accepted{
  const ref=dotMeshG53Reference(topic);
  if(topic==="gearbox"){
    return parseDotMeshG53Proposal({
      ...ref,geometry:dotMeshG4GearboxVariant(18),
    },topic);
  }
  if(topic==="pulley"){
    const geometry:DotMeshRecipeV1={
      ...ref.geometry,
      parts:ref.geometry.parts.map(p=>p.id==="weight"&&
        p.shape.kind==="box"
        ?{...p,shape:{...p.shape,width:52}}:p),
    };
    const op=ref.animation.operation;
    if(op.kind!=="pulley-lift"){
      throw new RangeError("Offline pulley fixture has no lift operation");
    }
    const animation:DotMeshG51Plan={
      ...ref.animation,
      operation:{...op,distance:30},
    };
    return parseDotMeshG53Proposal({
      ...ref,geometry,animation,
    },topic);
  }
  const geometry:DotMeshRecipeV1={
    ...ref.geometry,
    objects:ref.geometry.objects.map(o=>o.id==="upper"
      ?{...o,pivot:{...o.pivot,y:100}}:o),
    constraints:ref.geometry.constraints.map(c=>
      c.kind==="port-distance"&&
      c.firstPort==="junction-center"&&c.secondPort==="upper-outlet"
        ?{...c,distance:Math.hypot(143,92)}:c),
  };
  return parseDotMeshG53Proposal({...ref,geometry},topic);
}
