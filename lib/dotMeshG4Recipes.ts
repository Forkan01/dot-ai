import type {
  DotMeshPrimitive2D, DotVec2,
} from "@/lib/dotMeshGeometry";
import {
  compileDotHybridMeshScene,
  type DotHybridMeshPartSpec, type DotHybridMeshScene,
  type DotHybridObjectPose, type DotHybridPoseProvider,
} from "@/lib/dotHybridMeshScene";

/**
 * G4: model-neutral, declarative parametric mesh recipe.
 * Templates are assembled from a small *construction vocabulary*, not
 * author-supplied vertices/triangle indices or executable code.
 *
 * The G4 recipe is an OFFLINE compiler contract. There is no provider
 * endpoint and no authority to execute unknown model operations.
 */
export interface DotRecipeObject {
  readonly id:string;
  readonly label:string;
  readonly pivot:DotVec2;
}
export interface DotRecipePort {
  readonly id:string;
  readonly ownerId:string;
  readonly local:DotVec2;
}
type Center={readonly center:DotVec2};
export type DotRecipeShape =
  | ({readonly kind:"gear";readonly teeth:number;readonly module:number;
      readonly boreRadius:number;readonly phase:number} & Center)
  | ({readonly kind:"ring";readonly outerRadius:number;
      readonly innerRadius:number} & Center)
  | ({readonly kind:"disk";readonly radius:number} & Center)
  | ({readonly kind:"ellipse";readonly radiusX:number;
      readonly radiusY:number} & Center)
  | {readonly kind:"polygon";readonly points:readonly DotVec2[]}
  | {readonly kind:"capsule";readonly from:DotVec2;readonly to:DotVec2;
      readonly thickness:number}
  | ({readonly kind:"box";readonly width:number;readonly height:number;
      readonly angle:number} & Center)
  | {readonly kind:"bar";readonly fromPort:string;readonly toPort:string;
      readonly thickness:number}
  | {readonly kind:"tube-walls";readonly fromPort:string;
      readonly toPort:string;readonly diameter:number;readonly wall:number}
  | ({readonly kind:"arc";readonly radius:number;readonly thickness:number;
      readonly startAngle:number;readonly sweepAngle:number} & Center)
  | {readonly kind:"curve";readonly controls:
      readonly [DotVec2,DotVec2,DotVec2,DotVec2];
      readonly thickness:number};
export interface DotRecipePart {
  readonly id:string;
  readonly ownerId:string;
  readonly color:string;
  readonly layer:number;
  readonly shape:DotRecipeShape;
}
export type DotRecipeConstraint =
  | {readonly kind:"gear-pitch";readonly firstId:string;
      readonly secondId:string;readonly tolerance:number}
  | {readonly kind:"port-distance";readonly firstPort:string;
      readonly secondPort:string;readonly distance:number;
      readonly tolerance:number}
  | {readonly kind:"port-in-box";readonly portId:string;
      readonly boxPartId:string;readonly tolerance:number};
export interface DotMeshRecipeV1 {
  readonly format:"dot-mesh-recipe";
  readonly version:1;
  readonly id:string;
  readonly title:string;
  readonly description:string;
  readonly objects:readonly DotRecipeObject[];
  readonly ports:readonly DotRecipePort[];
  readonly parts:readonly DotRecipePart[];
  readonly constraints:readonly DotRecipeConstraint[];
  readonly rotations:readonly {readonly objectId:string;
    readonly turnsPerCycle:number}[];
}
export interface DotMeshRecipeResult {
  readonly recipeId:string;
  readonly scene:DotHybridMeshScene;
  readonly constraintCount:number;
  readonly ports:Readonly<Record<string,DotVec2>>;
  readonly providerRequests:0;
  readonly readOnly:true;
}
const ID=/^[a-z][a-z0-9-]{0,47}$/;
const COLOR=/^#[0-9a-f]{6}$/i;
const BAD=/[<>{}\u0000-\u001f\u007f]/;
const validId=(id:string)=>typeof id==="string"&&ID.test(id);
const num=(n:number,min:number,max:number,label:string):number=>{
  if(typeof n!=="number"||!Number.isFinite(n)||n<min||n>max){
    throw new RangeError("DOT G4 "+label+" outside finite bounds");
  }
  return n;
};
const vec=(v:DotVec2,absolute=false):DotVec2=>{
  if(!v||typeof v!=="object")throw new RangeError("DOT G4 point missing");
  return {
    x:num(v.x,absolute?0:-160,absolute?480:160,"coordinate x"),
    y:num(v.y,absolute?0:-160,absolute?360:160,"coordinate y"),
  };
};
const attach=(pivot:DotVec2,local:DotVec2):DotVec2=>({
  x:pivot.x+local.x,y:pivot.y+local.y,
});
const material=(part:DotRecipePart,shape:DotMeshPrimitive2D,
  suffix=""):DotHybridMeshPartSpec=>({
  id:part.id+suffix,objectId:part.ownerId,shape,
  color:part.color,dotColor:part.color,alpha:.9,
  particles:0,layer:part.layer,
});
const checkObject=(obj:DotRecipeObject)=>{
  if(!obj||!validId(obj.id)||
    typeof obj.label!=="string"||obj.label.length<2||
    obj.label.length>64||BAD.test(obj.label)){
    throw new RangeError("DOT G4 invalid object name/identity");
  }
  vec(obj.pivot,true);
};
const checkPart=(part:DotRecipePart)=>{
  if(!part||!validId(part.id)||!validId(part.ownerId)||
     typeof part.color!=="string"||!COLOR.test(part.color)||
     !Number.isSafeInteger(part.layer)||part.layer<0||part.layer>20){
    throw new RangeError("DOT G4 invalid parametric part identity/material");
  }
};
function compileGeometry(
  part:DotRecipePart,
  owner:DotRecipeObject,
  port:(id:string)=>DotVec2,
):readonly DotHybridMeshPartSpec[]{
  const q=part.shape;
  if(!q||typeof q!=="object")throw new RangeError("DOT G4 missing shape");
  if(q.kind==="bar"||q.kind==="tube-walls"){
    const from=port(q.fromPort),to=port(q.toPort);
    const dx=to.x-from.x,dy=to.y-from.y;
    const length=Math.hypot(dx,dy);
    if(length<6||length>350){
      throw new RangeError("DOT G4 connector length invalid");
    }
    if(q.kind==="bar"){
      const thickness=num(q.thickness,1,28,"bar thickness");
      return [material(part,{type:"capsule",from,to,thickness})];
    }
    const diameter=num(q.diameter,7,44,"pipe diameter");
    const wall=num(q.wall,1,7,"pipe wall thickness");
    if(2*wall>=diameter-1){
      throw new RangeError("DOT G4 pipe must have a visible inner channel");
    }
    const nx=-dy/length*(diameter-wall)/2;
    const ny=dx/length*(diameter-wall)/2;
    const shift=(p:DotVec2,sign:number):DotVec2=>({
      x:p.x+nx*sign,y:p.y+ny*sign,
    });
    return [
      material(part,{type:"capsule",
        from:shift(from,1),to:shift(to,1),thickness:wall},"-outer"),
      material(part,{type:"capsule",
        from:shift(from,-1),to:shift(to,-1),thickness:wall},"-inner"),
    ];
  }
  if(q.kind==="capsule"){
    return [material(part,{
      type:"capsule",from:attach(owner.pivot,vec(q.from)),
      to:attach(owner.pivot,vec(q.to)),
      thickness:num(q.thickness,1,28,"capsule thickness"),
    })];
  }
  if(q.kind==="polygon"){
    if(!Array.isArray(q.points)||q.points.length<3||q.points.length>12){
      throw new RangeError("DOT G4 polygon requires 3..12 local points");
    }
    const points=q.points.map(p=>attach(owner.pivot,vec(p)));
    return [material(part,{type:"polygon",points})];
  }
  if(q.kind==="curve"){
    const controls=q.controls;
    if(!Array.isArray(controls)||controls.length!==4){
      throw new RangeError("DOT G4 curved pipe needs four control points");
    }
    return [material(part,{
      type:"bezier-ribbon",
      points:controls.map(p=>attach(owner.pivot,vec(p))) as unknown as
        readonly [DotVec2,DotVec2,DotVec2,DotVec2],
      thickness:num(q.thickness,.5,18,"curve thickness"),
      segments:48,
    })];
  }
  const center=attach(owner.pivot,vec(q.center));
  switch(q.kind){
    case "gear":return [material(part,{
      type:"gear-ring",center,
      teeth:num(q.teeth,8,36,"gear teeth"),
      module:num(q.module,1,4.5,"gear module"),
      boreRadius:num(q.boreRadius,1,40,"gear bore"),
      phase:num(q.phase,-Math.PI,Math.PI,"gear phase"),
    })];
    case "ring":return [material(part,{
      type:"annulus",center,
      outerRadius:num(q.outerRadius,2,145,"ring outer radius"),
      innerRadius:num(q.innerRadius,.5,143,"ring inner radius"),
      segments:96,
    })];
    case "ellipse":{
      const radiusX=num(q.radiusX,1,130,"ellipse radiusX");
      const radiusY=num(q.radiusY,1,100,"ellipse radiusY");
      const points=Array.from({length:32},(_,i)=>{
        const angle=2*Math.PI*i/32;
        return {x:center.x+radiusX*Math.cos(angle),
          y:center.y+radiusY*Math.sin(angle)};
      });
      return [material(part,{type:"polygon",points})];
    }
    case "disk":return [material(part,{
      type:"disk",center,radius:num(q.radius,.5,145,"disk radius"),
      segments:64,
    })];
    case "box":return [material(part,{
      type:"rectangle",center,
      width:num(q.width,1,280,"box width"),
      height:num(q.height,1,220,"box height"),
      angle:num(q.angle,-180,180,"box angle"),
    })];
    case "arc":return [material(part,{
      type:"arc-ribbon",center,
      radius:num(q.radius,2,140,"arc radius"),
      thickness:num(q.thickness,.5,25,"arc thickness"),
      startAngle:num(q.startAngle,-Math.PI*2,Math.PI*2,"arc start"),
      sweepAngle:num(q.sweepAngle,.02,Math.PI*2-.001,"arc sweep"),
      segments:48,
    })];
    default:throw new RangeError("DOT G4 unknown parametric operation");
  }
}
/** Construct from a compact composition plan, with no freehand mesh indices. */
export function compileDotMeshRecipe(recipe:DotMeshRecipeV1):DotMeshRecipeResult {
  if(!recipe||recipe.format!=="dot-mesh-recipe"||recipe.version!==1||
     !validId(recipe.id)||typeof recipe.title!=="string"||
     recipe.title.length<4||recipe.title.length>100||BAD.test(recipe.title)||
     typeof recipe.description!=="string"||
     recipe.description.length<8||recipe.description.length>260||
     BAD.test(recipe.description)){
    throw new RangeError("DOT G4 invalid recipe/version");
  }
  if(!Array.isArray(recipe.objects)||recipe.objects.length<2||
     recipe.objects.length>16||!Array.isArray(recipe.ports)||
     recipe.ports.length>32||!Array.isArray(recipe.parts)||
     recipe.parts.length<2||recipe.parts.length>48||
     !Array.isArray(recipe.constraints)||recipe.constraints.length>16||
     !Array.isArray(recipe.rotations)||recipe.rotations.length>16){
    throw new RangeError("DOT G4 recipe exceeds compilation budget");
  }
  const objects=new Map<string,DotRecipeObject>();
  for(const obj of recipe.objects){
    checkObject(obj);
    if(objects.has(obj.id))throw new RangeError("DOT G4 duplicate object");
    objects.set(obj.id,obj);
  }
  const ports=new Map<string,DotVec2>();
  for(const port of recipe.ports){
    if(!port||!validId(port.id)||!validId(port.ownerId)||
       !objects.has(port.ownerId)||ports.has(port.id)){
      throw new RangeError("DOT G4 invalid or duplicate port reference");
    }
    ports.set(port.id,attach(objects.get(port.ownerId)!.pivot,vec(port.local)));
  }
  const findPort=(id:string):DotVec2=>{
    const p=ports.get(id);
    if(!p)throw new RangeError("DOT G4 unknown named connector port");
    return p;
  };
  const parts:DotHybridMeshPartSpec[]=[];
  const ids=new Set<string>();
  const gear=new Map<string,{center:DotVec2;teeth:number;module:number}>();
  for(const part of recipe.parts){
    checkPart(part);
    const owner=objects.get(part.ownerId);
    if(!owner||ids.has(part.id)){
      throw new RangeError("DOT G4 unknown owner or duplicate part");
    }
    ids.add(part.id);
    if(!part.shape||typeof part.shape!=="object"){
      throw new RangeError("DOT G4 part has no parametric geometry");
    }
    if(part.shape.kind==="gear"){
      if(gear.has(owner.id))throw new RangeError("DOT G4 multiple driving gears per object");
      const q=part.shape;
      gear.set(owner.id,{
        center:attach(owner.pivot,vec(q.center)),
        teeth:q.teeth,module:q.module,
      });
    }
    parts.push(...compileGeometry(part,owner,findPort));
  }
  for(const c of recipe.constraints){
    if(!c||typeof c!=="object")throw new RangeError("DOT G4 missing constraint");
    if(c.kind==="gear-pitch"){
      const a=gear.get(c.firstId),b=gear.get(c.secondId);
      if(!a||!b||c.firstId===c.secondId){
        throw new RangeError("DOT G4 pitch constraint needs distinct gears");
      }
      num(c.tolerance,0,.5,"pitch tolerance");
      if(Math.abs(a.module-b.module)>.000001){
        throw new RangeError("DOT G4 meshing gears require equal module");
      }
      const expected=(a.teeth+b.teeth)*a.module/2;
      const actual=Math.hypot(a.center.x-b.center.x,a.center.y-b.center.y);
      if(Math.abs(actual-expected)>c.tolerance){
        throw new RangeError("DOT G4 gear pitch centers do not match");
      }
      // Mesh engagement imposes an angular-velocity tooth-count ratio:
      // gear A rotation * teeth A + gear B rotation * teeth B = 0.
      // This checks the kinematic instruction, not an involute contact
      // simulation or an actual force transmission calculation.
      const spinA=recipe.rotations.find(r=>r.objectId===c.firstId);
      const spinB=recipe.rotations.find(r=>r.objectId===c.secondId);
      if(Boolean(spinA)!==Boolean(spinB)||
          (spinA&&spinB&&Math.abs(
            spinA.turnsPerCycle*a.teeth+spinB.turnsPerCycle*b.teeth
          )>1e-5)){
        throw new RangeError("DOT G4 meshing gear speed ratios do not match tooth counts");
      }
    }else if(c.kind==="port-distance"){
      num(c.distance,0,350,"port distance");
      num(c.tolerance,0,.5,"port tolerance");
      const a=findPort(c.firstPort),b=findPort(c.secondPort);
      if(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-c.distance)>c.tolerance){
        throw new RangeError("DOT G4 port dimensions violate constraint");
      }
    }else if(c.kind==="port-in-box"){
      // Construction constraint: a named connector must physically meet
      // the specified rectangular mesh part, even when they are owned
      // by different semantic objects. This prevents the dangling
      // cable, mounting hanger, and support foot seen in G4 visual QA.
      num(c.tolerance,0,3,"box contact tolerance");
      const box=recipe.parts.find(p=>p.id===c.boxPartId);
      if(!box||box.shape.kind!=="box"){
        throw new RangeError("DOT G4 contact needs an existing box part");
      }
      const anchor=findPort(c.portId);
      const owner=objects.get(box.ownerId)!;
      const center=attach(owner.pivot,vec(box.shape.center));
      const radians=box.shape.angle*Math.PI/180;
      const cosine=Math.cos(radians),sine=Math.sin(radians);
      const dx=anchor.x-center.x,dy=anchor.y-center.y;
      const localX=dx*cosine+dy*sine;
      const localY=-dx*sine+dy*cosine;
      if(Math.abs(localX)>box.shape.width/2+c.tolerance||
         Math.abs(localY)>box.shape.height/2+c.tolerance){
        throw new RangeError("DOT G4 connector does not meet box mesh");
      }
    }else throw new RangeError("DOT G4 unsupported geometric constraint");
  }
  const rotationIds=new Set<string>();
  for(const rot of recipe.rotations){
    if(!rot||!objects.has(rot.objectId)||rotationIds.has(rot.objectId)){
      throw new RangeError("DOT G4 invalid rotating object");
    }
    rotationIds.add(rot.objectId);
    num(rot.turnsPerCycle,-2,2,"rotation budget");
    if(!gear.has(rot.objectId)&&
       !recipe.parts.some(p=>p.ownerId===rot.objectId&&
         (["ring","disk","box","arc","ellipse","polygon","capsule"].includes(p.shape.kind)))){
      throw new RangeError("DOT G4 unsupported rotating object geometry");
    }
  }
  const scene=compileDotHybridMeshScene({
    objects:[...objects.values()].map(o=>({
      id:o.id,label:o.label,pivot:o.pivot,
    })),parts,
  });
  return {
    recipeId:recipe.id,scene,constraintCount:recipe.constraints.length,
    ports:Object.fromEntries(ports),providerRequests:0,readOnly:true,
  };
}

/** Every rotating part shares its original semantic object pivot. */
export function dotMeshRecipePose(
  recipe:DotMeshRecipeV1,objectId:string,elapsedMs:number,
  durationMs:number,
):DotHybridObjectPose {
  if(!Number.isFinite(elapsedMs)||elapsedMs<0||
     !Number.isFinite(durationMs)||durationMs<1000||durationMs>30000){
    throw new RangeError("DOT G4 invalid animation time");
  }
  const rule=recipe.rotations.find(r=>r.objectId===objectId);
  return {dx:0,dy:0,
    rotation:rule?2*Math.PI*rule.turnsPerCycle*
      ((elapsedMs%durationMs)/durationMs):0};
}
export function dotMeshRecipePoseProvider(
  recipe:DotMeshRecipeV1,durationMs:number,
):DotHybridPoseProvider {
  return (id,time)=>dotMeshRecipePose(recipe,id,time,durationMs);
}

/** Sample moving mesh vertices, including rotating gears, for safe layout. */
export function dotMeshRecipeBounds(
  scene:DotHybridMeshScene,
  provider:DotHybridPoseProvider,
  durationMs:number,
):{readonly minX:number;readonly maxX:number;
  readonly minY:number;readonly maxY:number}{
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  const byId=new Map(scene.objects.map(o=>[o.id,o]));
  for(let tick=0;tick<=32;tick++){
    const time=durationMs*tick/32;
    for(const part of scene.parts){
      const owner=byId.get(part.objectId)!;
      const pose=provider(owner.id,time);
      if(![pose.dx,pose.dy,pose.rotation].every(Number.isFinite)){
        throw new RangeError("DOT G4 nonfinite object transform");
      }
      const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
      for(const v of part.mesh.vertices){
        const x0=v.x-owner.pivot.x,y0=v.y-owner.pivot.y;
        const x=owner.pivot.x+pose.dx+x0*c-y0*s;
        const y=owner.pivot.y+pose.dy+x0*s+y0*c;
        if(x<0||x>480||y<0||y>360){
          throw new RangeError("DOT G4 recipe animation leaves design stage");
        }
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
    }
  }
  return {minX,maxX,minY,maxY};
}
