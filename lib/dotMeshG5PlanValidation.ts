import {
  compileDotMeshRecipe,dotMeshRecipeBounds,dotMeshRecipePoseProvider,
  type DotMeshRecipeV1,type DotRecipeShape,
} from "@/lib/dotMeshG4Recipes";

/**
 * G5 provider boundary. JSON input is UNTRUSTED even if Gemini reports
 * successful structured output. Require exact keys, finite values, known
 * construction operations, bounded topology and a successful G4 compilation.
 *
 * The proposal is 2D and schematic; acceptance does not imply physical or
 * scientific verification, or a guarantee of visual recognizability.
 */
export const DOT_MESH_G5_TASKS={
  gearbox:"How does a three-gear transmission transfer motion?",
  pulley:"How does a fixed pulley redirect a cable?",
  "pipe-network":"How does a three-way branching pipe junction work?",
} as const;
export type DotMeshG5Topic=keyof typeof DOT_MESH_G5_TASKS;
export const DOT_MESH_G5_TOPICS=Object.keys(DOT_MESH_G5_TASKS) as DotMeshG5Topic[];

const ID=/^[a-z][a-z0-9-]{0,47}$/;
const HEX=/^#[0-9a-f]{6}$/i;
const BAD=/[<>{}\u0000-\u001f\u007f]/;

const record=(v:unknown):Record<string,unknown>=>{
  if(!v||typeof v!=="object"||Array.isArray(v)){
    throw new RangeError("DOT G5 proposal requires a JSON record");
  }
  return v as Record<string,unknown>;
};
function exact(v:unknown,fields:readonly string[]):Record<string,unknown>{
  const o=record(v),keys=Object.keys(o);
  if(keys.length!==fields.length||!keys.every(k=>fields.includes(k))){
    throw new RangeError("DOT G5 unsupported or missing JSON field");
  }
  return o;
}
const str=(v:unknown,max:number):string=>{
  if(typeof v!=="string"||v.length<1||v.length>max||BAD.test(v)){
    throw new RangeError("DOT G5 unsafe or invalid text");
  }
  return v;
};
const id=(v:unknown)=>{
  const s=str(v,48);
  if(!ID.test(s))throw new RangeError("DOT G5 invalid semantic ID");
  return s;
};
const number=(v:unknown,min:number,max:number)=>{
  if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max){
    throw new RangeError("DOT G5 numeric dimension out of bounds");
  }
  return v;
};
const point=(v:unknown,absolute=false)=>{
  const p=exact(v,["x","y"]);
  return {
    x:number(p.x,absolute?0:-160,absolute?480:160),
    y:number(p.y,absolute?0:-160,absolute?360:160),
  };
};
function shape(raw:unknown):DotRecipeShape{
  const o=record(raw);
  switch(o.kind){
    case "gear":{
      const x=exact(o,["kind","center","teeth","module","boreRadius","phase"]);
      return {kind:"gear",center:point(x.center),
        teeth:number(x.teeth,8,36),module:number(x.module,1,4.5),
        boreRadius:number(x.boreRadius,1,40),
        phase:number(x.phase,-Math.PI,Math.PI)};
    }
    case "ring":{
      const x=exact(o,["kind","center","outerRadius","innerRadius"]);
      return {kind:"ring",center:point(x.center),
        outerRadius:number(x.outerRadius,2,145),
        innerRadius:number(x.innerRadius,.5,143)};
    }
    case "disk":{
      const x=exact(o,["kind","center","radius"]);
      return {kind:"disk",center:point(x.center),
        radius:number(x.radius,.5,145)};
    }
    case "ellipse":{
      const x=exact(o,["kind","center","radiusX","radiusY"]);
      return {kind:"ellipse",center:point(x.center),
        radiusX:number(x.radiusX,1,130),radiusY:number(x.radiusY,1,100)};
    }
    case "polygon":{
      const x=exact(o,["kind","points"]);
      if(!Array.isArray(x.points)||x.points.length<3||x.points.length>12){
        throw new RangeError("DOT G5 polygon points outside 3..12 budget");
      }
      return {kind:"polygon",points:x.points.map(p=>point(p))};
    }
    case "capsule":{
      const x=exact(o,["kind","from","to","thickness"]);
      return {kind:"capsule",from:point(x.from),to:point(x.to),
        thickness:number(x.thickness,1,28)};
    }
    case "box":{
      const x=exact(o,["kind","center","width","height","angle"]);
      return {kind:"box",center:point(x.center),
        width:number(x.width,1,280),height:number(x.height,1,220),
        angle:number(x.angle,-180,180)};
    }
    case "bar":{
      const x=exact(o,["kind","fromPort","toPort","thickness"]);
      return {kind:"bar",fromPort:id(x.fromPort),toPort:id(x.toPort),
        thickness:number(x.thickness,1,28)};
    }
    case "tube-walls":{
      const x=exact(o,["kind","fromPort","toPort","diameter","wall"]);
      return {kind:"tube-walls",fromPort:id(x.fromPort),
        toPort:id(x.toPort),diameter:number(x.diameter,7,44),
        wall:number(x.wall,1,7)};
    }
    case "arc":{
      const x=exact(o,["kind","center","radius","thickness","startAngle","sweepAngle"]);
      return {kind:"arc",center:point(x.center),
        radius:number(x.radius,2,140),thickness:number(x.thickness,.5,25),
        startAngle:number(x.startAngle,-Math.PI*2,Math.PI*2),
        sweepAngle:number(x.sweepAngle,.02,Math.PI*2-.001)};
    }
    case "curve":{
      const x=exact(o,["kind","controls","thickness"]);
      if(!Array.isArray(x.controls)||x.controls.length!==4){
        throw new RangeError("DOT G5 cubic requires 4 control points");
      }
      return {kind:"curve",
        controls:x.controls.map(p=>point(p)) as
          [ReturnType<typeof point>,ReturnType<typeof point>,
           ReturnType<typeof point>,ReturnType<typeof point>],
        thickness:number(x.thickness,.5,18)};
    }
    default:throw new RangeError("DOT G5 unknown mesh operation");
  }
}
const arr=(v:unknown,min:number,max:number):unknown[]=>{
  if(!Array.isArray(v)||v.length<min||v.length>max){
    throw new RangeError("DOT G5 array outside construction budget");
  }
  return v;
};
const checkUnique=(values:readonly string[])=>{
  if(new Set(values).size!==values.length){
    throw new RangeError("DOT G5 repeated semantic identity");
  }
};
export function parseDotMeshG5Proposal(
  raw:unknown,topic:DotMeshG5Topic,
):DotMeshRecipeV1{
  if(!Object.hasOwn(DOT_MESH_G5_TASKS,topic)){
    throw new RangeError("DOT G5 unsupported learning topic");
  }
  return parseDotMeshRecipeFields(raw,topic,false);
}

/**
 * G5.5: reuse the EXACT G5 typed recipe parser and G4 geometry compiler
 * for other learning subjects, without inventing unsupported primitives.
 * The topic-independent grammar can have zero physical constraints,
 * but still validates all IDs, dimensions, parts and swept bounds.
 */
export function parseDotMeshGeneralRecipe(
  raw:unknown,recipeId:string,
):DotMeshRecipeV1{
  if(typeof recipeId!=="string"||!ID.test(recipeId)){
    throw new RangeError("DOT general recipe requires a safe scene ID");
  }
  return parseDotMeshRecipeFields(raw,recipeId,true);
}
function parseDotMeshRecipeFields(
  raw:unknown,topic:string,general:boolean,
):DotMeshRecipeV1{
  const top=exact(raw,[
    "format","version","id","title","description",
    "objects","ports","parts","constraints","rotations",
  ]);
  if(top.format!=="dot-mesh-recipe"||top.version!==1||top.id!==topic){
    throw new RangeError("DOT G5 invalid recipe identity or version");
  }
  const objects=arr(top.objects,2,10).map(value=>{
    const o=exact(value,["id","label","pivot"]);
    return {id:id(o.id),label:str(o.label,64),pivot:point(o.pivot,true)};
  });
  checkUnique(objects.map(o=>o.id));
  const ports=arr(top.ports,0,24).map(value=>{
    const o=exact(value,["id","ownerId","local"]);
    return {id:id(o.id),ownerId:id(o.ownerId),local:point(o.local)};
  });
  checkUnique(ports.map(o=>o.id));
  const parts=arr(top.parts,general?2:3,24).map(value=>{
    const p=exact(value,["id","ownerId","color","layer","shape"]);
    const color=str(p.color,7);
    if(!HEX.test(color))throw new RangeError("DOT G5 invalid mesh color");
    return {
      id:id(p.id),ownerId:id(p.ownerId),color,
      layer:number(p.layer,0,20),shape:shape(p.shape),
    };
  });
  checkUnique(parts.map(p=>p.id));
  const constraints=arr(top.constraints,general?0:1,14).map(value=>{
    const o=record(value);
    if(o.kind==="gear-pitch"){
      const c=exact(o,["kind","firstId","secondId","tolerance"]);
      return {kind:"gear-pitch" as const,firstId:id(c.firstId),
        secondId:id(c.secondId),tolerance:number(c.tolerance,0,.5)};
    }
    if(o.kind==="port-distance"){
      const c=exact(o,["kind","firstPort","secondPort","distance","tolerance"]);
      return {kind:"port-distance" as const,firstPort:id(c.firstPort),
        secondPort:id(c.secondPort),distance:number(c.distance,0,350),
        tolerance:number(c.tolerance,0,.5)};
    }
    if(o.kind==="port-in-box"){
      const c=exact(o,["kind","portId","boxPartId","tolerance"]);
      return {kind:"port-in-box" as const,portId:id(c.portId),
        boxPartId:id(c.boxPartId),tolerance:number(c.tolerance,0,3)};
    }
    throw new RangeError("DOT G5 unsupported geometric constraint");
  });
  const rotations=arr(top.rotations,0,8).map(value=>{
    const r=exact(value,["objectId","turnsPerCycle"]);
    return {objectId:id(r.objectId),turnsPerCycle:number(r.turnsPerCycle,-2,2)};
  });
  const recipe:DotMeshRecipeV1={
    format:"dot-mesh-recipe",version:1,id:topic,
    title:str(top.title,100),description:str(top.description,260),
    objects,ports,parts,constraints,rotations,
  };
  // Reject placeholder output. These are construction semantics, not just
  // geometry that happens to compile into unrelated shapes.
  const kinds=parts.map(p=>p.shape.kind);
  if(!general&&topic==="gearbox"){
    const gearCount=kinds.filter(kind=>kind==="gear").length;
    if(gearCount!==3||constraints.filter(c=>c.kind==="gear-pitch").length<2||
       rotations.length!==3){
      throw new RangeError("DOT G5 gear scene lacks meshing mechanics");
    }
  }else if(!general&&topic==="pulley"){
    if(!kinds.includes("ring")||!kinds.includes("arc")||
       kinds.filter(k=>k==="bar").length<2||rotations.length!==0||
       constraints.filter(c=>c.kind==="port-in-box").length<2||
       constraints.filter(c=>c.kind==="port-distance").length<1){
      throw new RangeError("DOT G5 pulley scene lacks connected cable geometry");
    }
  }else if(!general&&topic==="pipe-network"){
    if(kinds.filter(k=>k==="tube-walls").length<3||
       !kinds.includes("ring")||rotations.length!==0||
       !constraints.some(c=>c.kind==="port-in-box")||
       constraints.filter(c=>c.kind==="port-distance").length<3){
      throw new RangeError("DOT G5 pipe scene lacks connected hollow branches");
    }
  }
  // The already-tested G4 compiler is the definitive geometry gate.
  const result=compileDotMeshRecipe(recipe);
  if(result.scene.particleCount!==0||result.scene.providerRequests!==0||
     result.scene.triangleCount>4500){
    throw new RangeError("DOT G5 mesh output exceeds safe scene budget");
  }
  // Static compilation is insufficient: all animated frames must also fit
  // inside the trusted 480x360 stage, as learned in G3/G4 visual QA.
  dotMeshRecipeBounds(
    result.scene,dotMeshRecipePoseProvider(recipe,10_000),10_000,
  );
  return recipe;
}

/** Strictly validate original JSON text, never execute raw model content. */
export function parseDotMeshG5Json(text:string,topic:DotMeshG5Topic):DotMeshRecipeV1{
  if(typeof text!=="string"||text.length<50||text.length>18000){
    throw new RangeError("DOT G5 response text outside budget");
  }
  return parseDotMeshG5Proposal(JSON.parse(text) as unknown,topic);
}
