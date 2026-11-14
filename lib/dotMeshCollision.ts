import type { DotVec2 } from "@/lib/dotMeshGeometry";
import type {
  DotHybridMeshScene,DotHybridObjectPose,DotHybridPoseProvider,
} from "@/lib/dotHybridMeshScene";

/**
 * G3: precise 2D triangle-mesh collision detection.
 *
 * Unlike bounding-box-only collisions, broad-phase boxes are followed by
 * triangle/triangle separating-axis intersection in world coordinates.
 * Callers select semantic object pairs explicitly; adjacent articulations
 * naturally overlap at their designed pivots and must NOT be forbidden.
 *
 * This is discrete 2D detection, not swept/continuous collision physics.
 */
export interface DotMeshForbiddenPair {
  readonly movingId:string;
  readonly obstacleId:string;
}
export interface DotMeshCollision {
  readonly movingId:string;
  readonly obstacleId:string;
  readonly movingPartId:string;
  readonly obstaclePartId:string;
}
interface Bounds {
  readonly minX:number;readonly maxX:number;
  readonly minY:number;readonly maxY:number;
}
interface Triangle {
  readonly points:readonly [DotVec2,DotVec2,DotVec2];
  readonly bounds:Bounds;
}
interface TransformedPart {
  readonly id:string;
  readonly ownerId:string;
  readonly bounds:Bounds;
  readonly triangles:readonly Triangle[];
}
const EPS=1e-7;
function boundsOf(vertices:readonly DotVec2[]):Bounds {
  return {
    minX:Math.min(...vertices.map(v=>v.x)),
    maxX:Math.max(...vertices.map(v=>v.x)),
    minY:Math.min(...vertices.map(v=>v.y)),
    maxY:Math.max(...vertices.map(v=>v.y)),
  };
}
function boxesOverlap(a:Bounds,b:Bounds):boolean {
  return a.maxX>=b.minX-EPS&&b.maxX>=a.minX-EPS&&
    a.maxY>=b.minY-EPS&&b.maxY>=a.minY-EPS;
}
function projection(
  tri:Triangle,axis:DotVec2,
):{min:number;max:number}{
  let min=Infinity,max=-Infinity;
  for(const pt of tri.points){
    const dot=pt.x*axis.x+pt.y*axis.y;
    min=Math.min(min,dot);max=Math.max(max,dot);
  }
  return {min,max};
}
function trianglesTouch(a:Triangle,b:Triangle):boolean {
  if(!boxesOverlap(a.bounds,b.bounds))return false;
  for(const t of [a,b]){
    for(let i=0;i<3;i++){
      const v=t.points[i],w=t.points[(i+1)%3];
      const axis={x:-(w.y-v.y),y:w.x-v.x};
      const pa=projection(a,axis),pb=projection(b,axis);
      const tolerance=EPS*Math.hypot(axis.x,axis.y);
      if(pa.max<pb.min-tolerance||pb.max<pa.min-tolerance)return false;
    }
  }
  return true;
}
function transform(
  point:DotVec2,pivot:DotVec2,pose:DotHybridObjectPose,
):DotVec2 {
  const x=point.x-pivot.x,y=point.y-pivot.y;
  const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
  return {
    x:pivot.x+pose.dx+x*c-y*s,
    y:pivot.y+pose.dy+x*s+y*c,
  };
}
function objectTriangles(
  scene:DotHybridMeshScene,id:string,
  pose:DotHybridObjectPose,
):readonly TransformedPart[]{
  const object=scene.objects.find(o=>o.id===id);
  if(!object)throw new RangeError("DOT mesh collision unknown object");
  if(![pose.dx,pose.dy,pose.rotation].every(Number.isFinite)){
    throw new RangeError("DOT mesh collision invalid object pose");
  }
  return scene.parts.filter(part=>part.objectId===id).map(part=>{
    const vertices=part.mesh.vertices.map(v=>
      transform(v,object.pivot,pose));
    const triangles:Triangle[]=[];
    const indices=part.mesh.indices;
    for(let i=0;i<indices.length;i+=3){
      const points:[DotVec2,DotVec2,DotVec2]=[
        vertices[indices[i]],
        vertices[indices[i+1]],
        vertices[indices[i+2]],
      ];
      triangles.push({points,bounds:boundsOf(points)});
    }
    return {
      id:part.id,ownerId:id,
      bounds:boundsOf(vertices),triangles,
    };
  });
}

/**
 * Detect collisions among explicitly forbidden object pairs.
 * Limited pairs/mesh comparisons prevent untrusted scenarios from causing
 * unbounded expensive quadratic geometric tests.
 */
export function detectDotMeshCollisions(
  scene:DotHybridMeshScene,
  poses:DotHybridPoseProvider,
  time:number,
  forbidden:readonly DotMeshForbiddenPair[],
):readonly DotMeshCollision[] {
  if(!Number.isFinite(time)||time<0||
      !Array.isArray(forbidden)||forbidden.length>12){
    throw new RangeError("DOT mesh collision query exceeds budget");
  }
  const seen=new Set<string>();
  const cache=new Map<string,readonly TransformedPart[]>();
  const load=(id:string)=>{
    if(!cache.has(id))cache.set(id,objectTriangles(scene,id,poses(id,time)));
    return cache.get(id)!;
  };
  const collisions:DotMeshCollision[]=[];
  let comparisons=0;
  for(const pair of forbidden){
    if(!pair||!pair.movingId||!pair.obstacleId||
       pair.movingId===pair.obstacleId){
      throw new RangeError("DOT mesh collision needs two distinct objects");
    }
    // Check semantic references BEFORE querying the pose provider.
    // Otherwise the FK adapter throws "unknown pose ID" first, masking
    // an invalid collision request and making the error depend on callback.
    if(!scene.objects.some(o=>o.id===pair.movingId)||
       !scene.objects.some(o=>o.id===pair.obstacleId)){
      throw new RangeError("DOT mesh collision unknown object");
    }
    const key=pair.movingId+"::"+pair.obstacleId;
    if(seen.has(key))throw new RangeError("DOT mesh collision duplicate pair");
    seen.add(key);
    const moving=load(pair.movingId);
    const obstacles=load(pair.obstacleId);
    let found=false;
    for(const left of moving){
      if(found)break;
      for(const right of obstacles){
        if(!boxesOverlap(left.bounds,right.bounds))continue;
        for(const a of left.triangles){
          if(found)break;
          if(!boxesOverlap(a.bounds,right.bounds))continue;
          for(const b of right.triangles){
            comparisons++;
            if(comparisons>120_000){
              throw new RangeError("DOT mesh collision complexity budget exceeded");
            }
            if(trianglesTouch(a,b)){
              collisions.push({
                movingId:pair.movingId,obstacleId:pair.obstacleId,
                movingPartId:left.id,obstaclePartId:right.id,
              });
              found=true;break;
            }
          }
        }
        if(found)break;
      }
    }
  }
  return collisions;
}
