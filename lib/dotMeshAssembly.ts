import type { DotMeshPrimitive2D, DotVec2 } from "@/lib/dotMeshGeometry";
import {
  compileDotHybridMeshScene,
  type DotHybridMeshScene, type DotHybridMeshPartSpec,
  type DotHybridObjectPose, type DotHybridPoseProvider,
} from "@/lib/dotHybridMeshScene";

/**
 * G2: provider-independent hierarchical mesh assembly. All geometry in
 * parts is LOCAL to the owning node; the engine calculates world triangles.
 */
export interface DotMeshAssemblyNodeSpec {
  readonly id:string;
  readonly label:string;
  readonly parentId:string|null;
  /** Root coordinates are absolute; child offsets are parent-local. */
  readonly offset:DotVec2;
  /** Local rest rotation, radians. */
  readonly rotation:number;
  /** Allowed total local angle, including animated rotation. */
  readonly joint:{readonly min:number;readonly max:number}|null;
}
export interface DotMeshAssemblySpec {
  readonly nodes:readonly DotMeshAssemblyNodeSpec[];
  readonly parts:readonly DotHybridMeshPartSpec[];
}
export interface DotMeshAssemblyResolvedNode extends DotMeshAssemblyNodeSpec {
  readonly restPivot:DotVec2;
  readonly restAngle:number;
}
export interface DotMeshAssembly {
  readonly nodes:readonly DotMeshAssemblyResolvedNode[];
  readonly scene:DotHybridMeshScene;
}
export interface DotMeshLocalPose {
  readonly dx:number;readonly dy:number;readonly rotation:number;
}
export type DotMeshLocalPoseProvider=(nodeId:string,elapsedMs:number)=>DotMeshLocalPose;
export interface DotMeshAssemblyBounds {
  readonly minX:number;readonly maxX:number;
  readonly minY:number;readonly maxY:number;
}
const SAFE_ID=/^[a-z][a-z0-9-]{0,47}$/;
const finite=(n:number,field:string):number=>{
  if(typeof n!=="number"||!Number.isFinite(n)){
    throw new RangeError("DOT assembly "+field+" must be finite");
  }
  return n;
};
const vec=(v:DotVec2):DotVec2=>{
  if(!v||Math.abs(finite(v.x,"x"))>480||
      Math.abs(finite(v.y,"y"))>360){
    throw new RangeError("DOT assembly local vector outside budget");
  }
  return {x:v.x,y:v.y};
};
const rotate=(v:DotVec2,a:number):DotVec2=>({
  x:v.x*Math.cos(a)-v.y*Math.sin(a),
  y:v.x*Math.sin(a)+v.y*Math.cos(a),
});
const add=(a:DotVec2,b:DotVec2):DotVec2=>({x:a.x+b.x,y:a.y+b.y});
const ZERO:DotMeshLocalPose={dx:0,dy:0,rotation:0};

/** Convert locally authored semantic primitives into world-space mesh data. */
function worldShape(
  shape:DotMeshPrimitive2D,pivot:DotVec2,angle:number,
):DotMeshPrimitive2D {
  const place=(v:DotVec2)=>add(pivot,rotate(v,angle));
  switch(shape.type){
    case "disk":return {...shape,center:place(shape.center)};
    case "annulus":return {...shape,center:place(shape.center)};
    case "rectangle":return {
      ...shape,center:place(shape.center),
      angle:(shape.angle??0)+angle*180/Math.PI,
    };
    case "capsule":return {...shape,
      from:place(shape.from),to:place(shape.to)};
    case "bezier-ribbon":return {...shape,
      points:shape.points.map(place) as unknown as
        readonly [DotVec2,DotVec2,DotVec2,DotVec2]};
    case "gear-ring":{
      const theta=(shape.phase??0)+angle;
      return {...shape,center:place(shape.center),
        phase:Math.atan2(Math.sin(theta),Math.cos(theta))};
    }
    case "arc-ribbon":{
      const theta=shape.startAngle+angle;
      return {...shape,center:place(shape.center),
        startAngle:Math.atan2(Math.sin(theta),Math.cos(theta))};
    }
    case "polygon":return {...shape,points:shape.points.map(place)};
  }
}
export function compileDotMeshAssembly(
  spec:DotMeshAssemblySpec,
):DotMeshAssembly {
  if(!spec||!Array.isArray(spec.nodes)||!Array.isArray(spec.parts)||
      spec.nodes.length<1||spec.nodes.length>16||
      spec.parts.length<1||spec.parts.length>72){
    throw new RangeError("DOT assembly exceeds node/part budget");
  }
  const nodes=new Map<string,DotMeshAssemblyNodeSpec>();
  for(const node of spec.nodes){
    if(!node||!SAFE_ID.test(node.id)||nodes.has(node.id)||
       typeof node.label!=="string"||node.label.length<2||
       node.label.length>64||/[<>{}\u0000-\u001f\u007f]/.test(node.label)||
       !(node.parentId===null||
         (SAFE_ID.test(node.parentId)&&node.parentId!==node.id))){
      throw new RangeError("DOT assembly invalid node identity");
    }
    vec(node.offset);
    const rest=finite(node.rotation,"rest angle");
    if(Math.abs(rest)>Math.PI){
      throw new RangeError("DOT assembly rest angle outside budget");
    }
    if(node.joint){
      const min=finite(node.joint.min,"joint min");
      const max=finite(node.joint.max,"joint max");
      if(min>max||min < -Math.PI||max>Math.PI||
         rest<min||rest>max){
        throw new RangeError("DOT assembly invalid joint limits");
      }
    }
    nodes.set(node.id,{
      ...node,offset:{...node.offset},
      joint:node.joint?{...node.joint}:null,
    });
  }
  const sorted:DotMeshAssemblyResolvedNode[]=[];
  const active=new Set<string>();
  const resolve=(id:string):DotMeshAssemblyResolvedNode=>{
    const existing=sorted.find(n=>n.id===id);
    if(existing)return existing;
    const node=nodes.get(id);
    if(!node)throw new RangeError("DOT assembly unknown parent");
    if(active.has(id))throw new RangeError("DOT assembly cyclic hierarchy");
    active.add(id);
    const parent=node.parentId?resolve(node.parentId):null;
    const restPivot=parent
      ?add(parent.restPivot,rotate(node.offset,parent.restAngle))
      :{...node.offset};
    const restAngle=(parent?.restAngle??0)+node.rotation;
    if(![restPivot.x,restPivot.y,restAngle].every(Number.isFinite)||
      restPivot.x<0||restPivot.x>480||
      restPivot.y<0||restPivot.y>360){
      throw new RangeError("DOT assembly rest pivot outside stage");
    }
    const resolved={...node,restPivot,restAngle};
    sorted.push(resolved);
    active.delete(id);
    return resolved;
  };
  for(const id of nodes.keys())resolve(id);
  const byId=new Map(sorted.map(n=>[n.id,n]));
  const parts=spec.parts.map(part=>{
    const owner=byId.get(part.objectId);
    if(!owner)throw new RangeError("DOT assembly part owner missing");
    return {...part,
      shape:worldShape(part.shape,owner.restPivot,owner.restAngle)};
  });
  const scene=compileDotHybridMeshScene({
    objects:sorted.map(n=>({
      id:n.id,label:n.label,pivot:n.restPivot,
    })),parts,
  });
  return {nodes:sorted,scene};
}
interface WorldNode {
  readonly pivot:DotVec2;readonly angle:number;
}
/** Forward-kinematic pose shared by all meshes attached to the node. */
export function sampleDotAssemblyPoses(
  assembly:DotMeshAssembly,
  motion:DotMeshLocalPoseProvider,
  elapsedMs:number,
):DotHybridPoseProvider {
  if(!Number.isFinite(elapsedMs)||elapsedMs<0){
    throw new RangeError("DOT assembly time invalid");
  }
  const world=new Map<string,WorldNode>();
  const poses=new Map<string,DotHybridObjectPose>();
  for(const node of assembly.nodes){
    const local=motion(node.id,elapsedMs)??ZERO;
    const {dx,dy,rotation}=local;
    if(![dx,dy,rotation].every(Number.isFinite)||
       Math.abs(dx)>80||Math.abs(dy)>80||
       Math.abs(rotation)>Math.PI){
      throw new RangeError("DOT assembly local motion exceeds budget");
    }
    const angle=node.rotation+rotation;
    if(node.joint&&(angle<node.joint.min-1e-8||
        angle>node.joint.max+1e-8)){
      throw new RangeError("DOT assembly violates joint constraints");
    }
    const parent=node.parentId?world.get(node.parentId):null;
    if(node.parentId&&!parent){
      throw new RangeError("DOT assembly parent pose missing");
    }
    const shift=add(node.offset,{x:dx,y:dy});
    const pivot=parent
      ?add(parent.pivot,rotate(shift,parent.angle))
      :shift;
    const worldAngle=(parent?.angle??0)+angle;
    const pose={
      dx:pivot.x-node.restPivot.x,
      dy:pivot.y-node.restPivot.y,
      rotation:worldAngle-node.restAngle,
    };
    if(![pose.dx,pose.dy,pose.rotation].every(Number.isFinite)){
      throw new RangeError("DOT assembly invalid world pose");
    }
    world.set(node.id,{pivot,angle:worldAngle});
    poses.set(node.id,pose);
  }
  return id=>{
    const pose=poses.get(id);
    if(!pose)throw new RangeError("DOT assembly unknown pose ID");
    return pose;
  };
}
/** Sample the complete assembly to bound all articulated movement. */
export function dotAssemblyMotionBounds(
  assembly:DotMeshAssembly,
  motion:DotMeshLocalPoseProvider,
  times:readonly number[],
):DotMeshAssemblyBounds {
  if(!Array.isArray(times)||times.length<1||times.length>64){
    throw new RangeError("DOT assembly requires 1..64 bound samples");
  }
  const objects=new Map(assembly.nodes.map(n=>[n.id,n]));
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const t of times){
    const poses=sampleDotAssemblyPoses(assembly,motion,t);
    for(const part of assembly.scene.parts){
      const owner=objects.get(part.objectId)!;
      const pose=poses(part.objectId,t);
      const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
      for(const v of part.mesh.vertices){
        const x0=v.x-owner.restPivot.x,y0=v.y-owner.restPivot.y;
        const x=owner.restPivot.x+pose.dx+x0*c-y0*s;
        const y=owner.restPivot.y+pose.dy+x0*s+y0*c;
        if(x<0||x>480||y<0||y>360){
          throw new RangeError("DOT assembly animation leaves stage");
        }
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
    }
  }
  if(minX>=maxX||minY>=maxY){
    throw new RangeError("DOT assembly invalid animated bounds");
  }
  return {minX,maxX,minY,maxY};
}
