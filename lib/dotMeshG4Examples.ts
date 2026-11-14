import {
  compileDotMeshRecipe,dotMeshRecipeBounds,dotMeshRecipePoseProvider,
  type DotMeshRecipeV1,type DotRecipePart,type DotRecipeShape,
  type DotMeshRecipeResult,
} from "@/lib/dotMeshG4Recipes";
import type { DotVec2 } from "@/lib/dotMeshGeometry";

/**
 * Three independent offline G4 visual-quality samples.
 *
 * Every example is built from the SAME validated parametric recipe
 * compiler. No model response, freehand mesh indices, scene images,
 * provider dispatch or particle rendering is involved.
 */
const q=(x:number,y:number):DotVec2=>({x,y});
const obj=(id:string,label:string,x:number,y:number)=>({
  id,label,pivot:q(x,y),
});
const port=(id:string,ownerId:string,x:number,y:number)=>({
  id,ownerId,local:q(x,y),
});
const part=(
  id:string,ownerId:string,shape:DotRecipeShape,
  color:string,layer:number,
):DotRecipePart=>({id,ownerId,shape,color,layer});
const origin=q(0,0);
const gear=(teeth:number,module:number,boreRadius:number,phase=0):DotRecipeShape=>({
  kind:"gear",center:origin,teeth,module,boreRadius,phase,
});
const ring=(outerRadius:number,innerRadius:number,
  center:DotVec2=origin):DotRecipeShape=>({
  kind:"ring",center,outerRadius,innerRadius,
});
const disk=(radius:number,center:DotVec2=origin):DotRecipeShape=>({
  kind:"disk",center,radius,
});
const box=(width:number,height:number,
  center:DotVec2=origin,angle=0):DotRecipeShape=>({
  kind:"box",center,width,height,angle,
});
const bar=(fromPort:string,toPort:string,thickness:number):DotRecipeShape=>({
  kind:"bar",fromPort,toPort,thickness,
});
const tube=(fromPort:string,toPort:string,diameter:number,wall:number):DotRecipeShape=>({
  kind:"tube-walls",fromPort,toPort,diameter,wall,
});
const arc=(radius:number,thickness:number,
  startAngle:number,sweepAngle:number):DotRecipeShape=>({
  kind:"arc",center:origin,radius,thickness,startAngle,sweepAngle,
});

export const DOT_MESH_G4_GEARBOX:DotMeshRecipeV1={
  format:"dot-mesh-recipe",version:1,id:"gearbox",
  title:"Three-gear transmission",
  description:"Three toothed meshes have exact integer tooth counts and center-to-center pitch spacing. The middle idler reverses rotation; these are schematic tooth shapes, not manufacturing involutes.",
  objects:[
    obj("housing","Gearbox mounting plate",218,190),
    obj("drive","16-tooth input gear",138,190),
    obj("idler","24-tooth idler gear",218,190),
    obj("output","12-tooth output gear",290,190),
  ],
  ports:[],
  parts:[
    part("housing-plate","housing",box(257,145),"#1a2b3d",1),
    part("housing-rib","housing",box(244,7,q(0,-57)),"#315365",2),
    part("drive-gear","drive",gear(16,4,8),"#76b9d0",5),
    part("idler-gear","idler",gear(24,4,10,Math.PI/24),"#9fcbd5",5),
    part("output-gear","output",gear(12,4,7),"#d1aa79",5),
    part("drive-shaft","drive",disk(5),"#294959",6),
    part("idler-shaft","idler",disk(7),"#294959",6),
    part("output-shaft","output",disk(4),"#294959",6),
  ],
  constraints:[
    {kind:"gear-pitch",firstId:"drive",secondId:"idler",tolerance:.001},
    {kind:"gear-pitch",firstId:"idler",secondId:"output",tolerance:.001},
  ],
  // 16*1.5 = 24 tooth steps; all gear phases return to an equivalent
  // orientation at loop boundaries. Tooth-count speed ratios are exact.
  rotations:[
    {objectId:"drive",turnsPerCycle:1.5},
    {objectId:"idler",turnsPerCycle:-1},
    {objectId:"output",turnsPerCycle:2},
  ],
};

export const DOT_MESH_G4_PULLEY:DotMeshRecipeV1={
  format:"dot-mesh-recipe",version:1,id:"pulley",
  title:"Pulley and redirected cable",
  description:"A dimensioned hollow pulley, mounting bracket, curved cable wrap and connected hanging mass demonstrate parametric geometry. This is a static schematic, not a load/force simulation.",
  objects:[
    obj("frame","Overhead beam and hanger",241,83),
    obj("wheel","Grooved pulley wheel",241,151),
    obj("cable","Wrapped cable",241,151),
    obj("load","Hanging weight",294,272),
    obj("handle","Free cable end",188,250),
  ],
  ports:[
    port("frame-pin","frame",0,5),
    port("wheel-center","wheel",0,0),
    port("wheel-left","wheel",-38,0),
    port("wheel-right","wheel",38,0),
    port("handle-top","handle",0,0),
    port("weight-top","load",0,-22),
  ],
  parts:[
    part("overhead-beam","frame",box(102,13),"#56778b",4),
    part("hanger","frame",bar("frame-pin","wheel-center",8),"#88a6b8",5),
    part("pulley-rim","wheel",ring(35,23),"#769cac",6),
    part("pulley-outer-groove","wheel",ring(38,35),"#243f54",7),
    part("pulley-hub","wheel",disk(8),"#d4e5ec",8),
    part("left-cable","cable",bar("wheel-left","handle-top",3.4),"#dec7a6",9),
    part("cable-arc","cable",arc(38,3.4,Math.PI,Math.PI),"#dec7a6",9),
    part("right-cable","cable",bar("wheel-right","weight-top",3.4),"#dec7a6",9),
    part("weight","load",box(46,45),"#bd9769",7),
    part("weight-mark","load",box(31,5,q(0,-2)),"#e1c79a",8),
    part("pull-grip","handle",box(35,9,q(0,0)),"#829ba8",10),
  ],
  constraints:[
    {kind:"port-distance",firstPort:"frame-pin",
      secondPort:"wheel-center",distance:63,tolerance:.01},
    {kind:"port-distance",firstPort:"wheel-right",
      secondPort:"weight-top",distance:Math.hypot(15,99),tolerance:.01},
    {kind:"port-in-box",portId:"frame-pin",
      boxPartId:"overhead-beam",tolerance:.01},
    {kind:"port-in-box",portId:"handle-top",
      boxPartId:"pull-grip",tolerance:.01},
  ],
  rotations:[],
};

export const DOT_MESH_G4_PIPE:DotMeshRecipeV1={
  format:"dot-mesh-recipe",version:1,id:"pipe-network",
  title:"Branching pipe geometry",
  description:"Three tubes join at named geometric ports. Parallel mesh walls preserve visible channels; the junction is schematic, not a watertight Boolean-union fluid model.",
  objects:[
    obj("source","Pipe inlet",91,192),
    obj("junction","Three-way junction",230,192),
    obj("upper","Upper outlet",373,108),
    obj("lower","Lower outlet",373,272),
    obj("bracket","Support bracket",229,299),
  ],
  ports:[
    port("inlet","source",0,0),
    port("junction-center","junction",0,0),
    port("upper-outlet","upper",0,0),
    port("lower-outlet","lower",0,0),
    port("support-top","bracket",0,-6),
  ],
  parts:[
    part("inlet-walls","source",tube("inlet","junction-center",26,4),"#7dbbca",6),
    part("upper-walls","upper",tube("junction-center","upper-outlet",26,4),"#7dbbca",6),
    part("lower-walls","lower",tube("junction-center","lower-outlet",26,4),"#7dbbca",6),
    part("junction-collar","junction",ring(17,8),"#c4dce2",8),
    part("inlet-collar","source",ring(16,9),"#567f94",8),
    part("upper-collar","upper",ring(16,9),"#567f94",8),
    part("lower-collar","lower",ring(16,9),"#567f94",8),
    part("support-beam","bracket",bar("support-top","junction-center",6),"#526c81",3),
    part("support-foot","bracket",box(70,12),"#5b7385",3),
  ],
  constraints:[
    {kind:"port-distance",firstPort:"inlet",
      secondPort:"junction-center",distance:139,tolerance:.01},
    {kind:"port-distance",firstPort:"junction-center",
      secondPort:"upper-outlet",distance:Math.hypot(143,84),tolerance:.01},
    {kind:"port-distance",firstPort:"junction-center",
      secondPort:"lower-outlet",distance:Math.hypot(143,80),tolerance:.01},
    {kind:"port-in-box",portId:"support-top",
      boxPartId:"support-foot",tolerance:.01},
  ],
  rotations:[],
};

/**
 * Parameter variation proves this is a compiler, not a screenshot recipe.
 * Changing a gear's tooth count automatically updates its pitch center
 * and speed ratio while leaving the two other gears unchanged.
 */
export type DotMeshG4InputTeeth=16|18|20;
export function dotMeshG4GearboxVariant(teeth:DotMeshG4InputTeeth):DotMeshRecipeV1{
  if(teeth!==16&&teeth!==18&&teeth!==20){
    throw new RangeError("Unsupported G4 demonstration tooth count");
  }
  const x=218-(teeth+24)*4/2;
  return {
    ...DOT_MESH_G4_GEARBOX,
    objects:DOT_MESH_G4_GEARBOX.objects.map(o=>
      o.id==="drive"?{...o,pivot:q(x,190)}:o),
    parts:DOT_MESH_G4_GEARBOX.parts.map(p=>
      p.id==="drive-gear"&&p.shape.kind==="gear"
        ?{...p,shape:{...p.shape,teeth}}:p),
    rotations:DOT_MESH_G4_GEARBOX.rotations.map(r=>
      r.objectId==="drive"?{...r,turnsPerCycle:24/teeth}:r),
  };
}

export const DOT_MESH_G4_SAMPLES=[
  {id:"gearbox",label:"Gear train"},
  {id:"pulley",label:"Pulley"},
  {id:"pipe-network",label:"Branching pipes"},
] as const;
export type DotMeshG4SampleId=typeof DOT_MESH_G4_SAMPLES[number]["id"];
export const DOT_MESH_G4_DURATION_MS=10000;

export function dotMeshG4Recipe(id:DotMeshG4SampleId):DotMeshRecipeV1{
  switch(id){
    case "gearbox":return DOT_MESH_G4_GEARBOX;
    case "pulley":return DOT_MESH_G4_PULLEY;
    case "pipe-network":return DOT_MESH_G4_PIPE;
  }
}
export interface DotMeshG4Demo extends DotMeshRecipeResult{
  readonly recipe:DotMeshRecipeV1;
  readonly envelope:{readonly minX:number;readonly maxX:number;
    readonly minY:number;readonly maxY:number};
}
export function buildDotMeshG4Demo(
  id:DotMeshG4SampleId,inputTeeth:DotMeshG4InputTeeth=16,
):DotMeshG4Demo{
  const recipe=id==="gearbox"?
    dotMeshG4GearboxVariant(inputTeeth):dotMeshG4Recipe(id);
  const result=compileDotMeshRecipe(recipe);
  const envelope=dotMeshRecipeBounds(
    result.scene,
    dotMeshRecipePoseProvider(recipe,DOT_MESH_G4_DURATION_MS),
    DOT_MESH_G4_DURATION_MS,
  );
  return {...result,recipe,envelope};
}
export function dotMeshG4Caption(id:DotMeshG4SampleId):string{
  switch(id){
    case "gearbox":
      return "Meshing gears keep pitch-circle spacing and rotate with tooth-count speed ratios.";
    case "pulley":
      return "Named cable endpoints, a curved mesh wrap and a hollow wheel form a single schematic assembly.";
    case "pipe-network":
      return "Connected pipe walls and a three-way junction illustrate reusable topology and dimensional constraints.";
  }
}
