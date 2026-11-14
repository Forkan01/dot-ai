import type { DotVec2 } from "@/lib/dotMeshGeometry";
import {
  type DotMeshAssembly, type DotMeshAssemblyBounds,
  type DotMeshLocalPose, type DotMeshLocalPoseProvider,
  dotAssemblyMotionBounds, sampleDotAssemblyPoses,
} from "@/lib/dotMeshAssembly";
import {
  solveDotMeshTwoJointIK,
  type DotMeshIKRequest, type DotMeshIKSolution,
  type DotMeshIKRejected,
} from "@/lib/dotMeshInverseKinematics";
import {
  detectDotMeshCollisions,
  type DotMeshForbiddenPair, type DotMeshCollision,
} from "@/lib/dotMeshCollision";

export const DOT_MESH_G3_DURATION_MS=10500;
const TIMES=Array.from({length:54},(_,i)=>Math.min(
  DOT_MESH_G3_DURATION_MS,i*200,
));
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(t:number)=>{
  const p=clamp(t);return p*p*(3-2*p);
};
const ZERO:DotMeshLocalPose={dx:0,dy:0,rotation:0};

export interface DotMeshTargetRequest extends DotMeshIKRequest {
  /**
   * Explicitly forbidden collision pairs, e.g. gripper vs fixed guard.
   * Permitted object contacts (gripper vs target workpiece) are omitted.
   */
  readonly forbidden:readonly DotMeshForbiddenPair[];
}
export interface DotMeshTargetReady {
  readonly status:"ready";
  readonly solution:DotMeshIKSolution;
  readonly target:DotVec2;
  readonly envelope:DotMeshAssemblyBounds;
  /** Deterministic semantic actuator motion, independent of rendering. */
  readonly motion:DotMeshLocalPoseProvider;
  readonly checkedFrames:number;
}
export interface DotMeshTargetBlocked {
  readonly status:"blocked";
  readonly target:DotVec2;
  readonly reason:"collision"|"out-of-bounds";
  readonly collisions:readonly DotMeshCollision[];
}
export type DotMeshTargetPlanResult=DotMeshTargetReady|
  DotMeshIKRejected|DotMeshTargetBlocked;

/**
 * Turn one validated IK solution into an executable finite timeline.
 * Motion is held at target and returns to its previous rest pose.
 */
export function dotMeshTargetMotion(
  solution:DotMeshIKSolution,
  shoulderId:string,elbowId:string,
):DotMeshLocalPoseProvider {
  return (id,ms)=>{
    if(!Number.isFinite(ms)||ms<0)throw new RangeError("DOT G3 time invalid");
    const t=ms%DOT_MESH_G3_DURATION_MS;
    const reach=ease((t-1100)/4300);
    const returnHome=ease((t-7900)/2000);
    const fraction=reach*(1-returnHome);
    if(id===shoulderId)return {
      ...ZERO,rotation:solution.shoulderAngle*fraction,
    };
    if(id===elbowId)return {
      ...ZERO,rotation:solution.elbowAngle*fraction,
    };
    return ZERO;
  };
}

/**
 * Target-driven motion planner: IK -> FK verification -> swept bounds ->
 * explicit forbidden-pair mesh collision checks.
 *
 * Invalid targets are never silently clamped or "repaired" by an LLM.
 * Collision checks sample 54 frames: good offline preview admission,
 * NOT a mathematical continuous-time guarantee or physics simulator.
 */
export function planDotMeshTarget(
  assembly:DotMeshAssembly,
  request:DotMeshTargetRequest,
):DotMeshTargetPlanResult {
  const result=solveDotMeshTwoJointIK(assembly,request);
  if(result.status!=="reached")return result;
  if(!Array.isArray(request.forbidden)||
     request.forbidden.length>12){
    throw new RangeError("DOT G3 forbidden pairs exceed safety budget");
  }
  const motion=dotMeshTargetMotion(
    result,request.shoulderId,request.elbowId,
  );
  let envelope:DotMeshAssemblyBounds;
  try {
    envelope=dotAssemblyMotionBounds(assembly,motion,TIMES);
  } catch(error){
    if(error instanceof RangeError&&
       /leaves stage|animated bounds/i.test(error.message)){
      return {
        status:"blocked",target:result.target,
        reason:"out-of-bounds",collisions:[],
      };
    }
    throw error;
  }
  for(const ms of TIMES){
    const poses=sampleDotAssemblyPoses(assembly,motion,ms);
    const collisions=detectDotMeshCollisions(
      assembly.scene,poses,ms,request.forbidden,
    );
    if(collisions.length){
      return {
        status:"blocked",target:result.target,
        reason:"collision",collisions,
      };
    }
  }
  return {
    status:"ready",solution:result,target:result.target,
    motion,envelope,checkedFrames:TIMES.length,
  };
}
