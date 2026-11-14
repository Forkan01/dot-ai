import type { DotMeshAssemblySpec } from "@/lib/dotMeshAssembly";
import { compileDotMeshAssembly } from "@/lib/dotMeshAssembly";
import type { DotHybridMeshPartSpec } from "@/lib/dotHybridMeshScene";
import { DOT_MESH_G2_ROBOT_SPEC } from "@/lib/dotMeshG2RobotDemo";
import {
  planDotMeshTarget,
  type DotMeshTargetReady,type DotMeshTargetPlanResult,
} from "@/lib/dotMeshTargetPlanner";

/**
 * The G2 robot's SAME geometric construction is reused; G3 only
 * introduces target-driven joint control and a small collision guard.
 * No hard-coded animation curves, image assets or API calls.
 */
const guard:DotHybridMeshPartSpec={
  id:"guard-block",objectId:"safety-guard",
  shape:{
    type:"rectangle",center:{x:0,y:0},width:34,height:18,
  },
  color:"#426270",dotColor:"#426270",alpha:.84,layer:3,particles:0,
};
export const DOT_MESH_G3_ROBOT_SPEC:DotMeshAssemblySpec={
  nodes:[
    ...DOT_MESH_G2_ROBOT_SPEC.nodes.map(node=>{
      if(node.id==="upper-arm")return {
        ...node,joint:{min:-1.3,max:1.1},
      };
      if(node.id==="forearm")return {
        ...node,joint:{min:-2.2,max:1.85},
      };
      if(node.id==="workpiece")return {
        ...node,offset:{x:375,y:185},
      };
      return node;
    }),
    {
      id:"safety-guard",label:"Collision guard",
      parentId:null,offset:{x:253,y:304},
      rotation:0,joint:null,
    },
  ],
  parts:[...DOT_MESH_G2_ROBOT_SPEC.parts,guard],
};
export const DOT_MESH_G3_TARGETS=[
  {
    id:"workpiece",label:"Approach workpiece",
    x:354,y:185,
  },
  {
    id:"high",label:"High target",
    x:335,y:135,
  },
  {
    id:"center",label:"Center target",
    x:310,y:172,
  },
  {
    id:"unreachable",label:"Beyond reach (safety test)",
    x:460,y:65,
  },
] as const;
export type DotMeshG3TargetId=typeof DOT_MESH_G3_TARGETS[number]["id"];
export interface DotMeshG3Demo {
  readonly assembly:ReturnType<typeof compileDotMeshAssembly>;
  readonly initial:DotMeshTargetReady;
}
export function planDotMeshG3DemoTarget(
  assembly:DotMeshG3Demo["assembly"],
  targetId:DotMeshG3TargetId,
):DotMeshTargetPlanResult {
  const chosen=DOT_MESH_G3_TARGETS.find(t=>t.id===targetId);
  if(!chosen)throw new RangeError("Unknown G3 geometric target");
  return planDotMeshTarget(assembly,{
    shoulderId:"upper-arm",
    elbowId:"forearm",
    toolId:"gripper",
    tipOffset:{x:39,y:0},
    target:{x:chosen.x,y:chosen.y},
    preferred:{shoulder:0,elbow:0},
    forbidden:[
      {movingId:"gripper",obstacleId:"safety-guard"},
      {movingId:"forearm",obstacleId:"safety-guard"},
    ],
  });
}
export function buildDotMeshG3RobotDemo():DotMeshG3Demo {
  const assembly=compileDotMeshAssembly(DOT_MESH_G3_ROBOT_SPEC);
  const initial=planDotMeshG3DemoTarget(assembly,"workpiece");
  if(initial.status!=="ready"){
    throw new RangeError("G3 authored initial target is not geometry-safe");
  }
  return {assembly,initial};
}
export function dotMeshG3Caption(ms:number):string {
  if(!Number.isFinite(ms)||ms<0)throw new RangeError("G3 caption clock invalid");
  const t=ms%10500;
  if(t<1100)return "A target is chosen for the gripper's tool tip.";
  if(t<5500)return "Inverse kinematics calculates the shoulder and elbow rotation.";
  if(t<7900)return "The gripper reaches its validated target without violating joint limits.";
  if(t<9900)return "The arm returns home; connected parts move together.";
  return "Choose another reachable target to plan a new mesh movement.";
}
