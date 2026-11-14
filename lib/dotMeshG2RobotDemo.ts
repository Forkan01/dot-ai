import type { DotHybridMeshPartSpec } from "@/lib/dotHybridMeshScene";
import type { DotVec2, DotMeshPrimitive2D } from "@/lib/dotMeshGeometry";
import {
  compileDotMeshAssembly, dotAssemblyMotionBounds,
  type DotMeshAssembly, type DotMeshLocalPose, type DotMeshAssemblyBounds,
  type DotMeshAssemblySpec,
} from "@/lib/dotMeshAssembly";

const ZERO:DotMeshLocalPose={dx:0,dy:0,rotation:0};
const v=(x:number,y:number):DotVec2=>({x,y});
const rect=(x:number,y:number,width:number,height:number,angle=0):DotMeshPrimitive2D=>({
  type:"rectangle",center:v(x,y),width,height,angle,
});
const disk=(x:number,y:number,radius:number):DotMeshPrimitive2D=>({
  type:"disk",center:v(x,y),radius,segments:48,
});
const beam=(ax:number,ay:number,bx:number,by:number,thickness:number):DotMeshPrimitive2D=>({
  type:"capsule",from:v(ax,ay),to:v(bx,by),thickness,segments:36,
});
const hose=(
  a:DotVec2,b:DotVec2,c:DotVec2,d:DotVec2,
  thickness:number,
):DotMeshPrimitive2D=>({
  type:"bezier-ribbon",points:[a,b,c,d],thickness,segments:40,
});
const C={
  shadow:"#1c3544",steel:"#567b92",
  bright:"#9dd0dd",joint:"#d2ecf3",hose:"#28556a",
  tool:"#d2a470",detail:"#dbf3fb",target:"#47676e",
};
const part=(
  id:string,objectId:string,shape:DotMeshPrimitive2D,
  color:string,layer:number,alpha=.96,
):DotHybridMeshPartSpec=>({
  id,objectId,shape,color,dotColor:color,particles:0,layer,alpha,
});
/**
 * Declarative G2 demonstration: every mesh primitive is in LOCAL node
 * coordinates. Elbow, wrist and tool inherit parent transforms automatically.
 */
export const DOT_MESH_G2_ROBOT_SPEC:DotMeshAssemblySpec={
  nodes:[
    {
      id:"base",label:"Robot base",parentId:null,
      offset:v(112,285),rotation:0,joint:null,
    },
    {
      id:"upper-arm",label:"Shoulder and upper arm",parentId:"base",
      offset:v(0,-48),rotation:0,joint:{min:-.58,max:.35},
    },
    {
      id:"forearm",label:"Elbow and forearm",parentId:"upper-arm",
      offset:v(95,-50),rotation:0,joint:{min:-.75,max:.7},
    },
    {
      id:"wrist",label:"Wrist hinge",parentId:"forearm",
      offset:v(93,-41),rotation:0,joint:{min:-.85,max:.9},
    },
    {
      id:"gripper",label:"Two-finger gripper",parentId:"wrist",
      offset:v(34,0),rotation:0,joint:null,
    },
    {
      id:"workpiece",label:"Target workpiece",parentId:null,
      offset:v(403,275),rotation:0,joint:null,
    },
  ],
  parts:[
    part("base-foot","base",rect(0,23,106,15),C.steel,3),
    part("base-column","base",rect(0,-15,38,58),C.shadow,3),
    part("base-bearing","base",disk(0,-48,16),C.joint,5),
    part("shoulder-beam","upper-arm",beam(0,0,95,-50,21),C.steel,5),
    part("shoulder-housing","upper-arm",disk(0,0,14),C.joint,7),
    part("shoulder-inner","upper-arm",disk(0,0,6),C.shadow,8),
    part("shoulder-hose","upper-arm",hose(
      v(9,-10),v(23,-39),v(64,-62),v(89,-55),4.2),C.hose,8),
    part("forearm-beam","forearm",beam(0,0,93,-41,16),C.bright,6),
    part("elbow-bearing","forearm",disk(0,0,13),C.joint,9),
    part("elbow-inner","forearm",disk(0,0,5),C.shadow,10),
    part("forearm-hose","forearm",hose(
      v(7,-10),v(28,-28),v(72,-49),v(85,-46),3.2),C.hose,9),
    part("wrist-body","wrist",beam(0,0,34,0,12),C.steel,8),
    part("wrist-bearing","wrist",disk(0,0,12),C.joint,10),
    part("wrist-inner","wrist",disk(0,0,4),C.shadow,11),
    part("gripper-collar","gripper",rect(3,0,16,37),C.steel,11),
    part("gripper-top-finger","gripper",rect(20,-17,38,7),C.tool,12),
    part("gripper-bottom-finger","gripper",rect(20,17,38,7),C.tool,12),
    part("gripper-top-tip","gripper",rect(37,-10,6,19),C.tool,13),
    part("gripper-bottom-tip","gripper",rect(37,10,6,19),C.tool,13),
    part("workpiece-main","workpiece",rect(0,0,35,38),C.target,4,.88),
    part("workpiece-mark","workpiece",rect(0,-1,26,3),C.detail,5,.74),
  ],
};
export const DOT_MESH_G2_DURATION_MS=10000;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{
  const u=clamp(v);return u*u*(3-2*u);
};
const forward=(t:number,start:number,end:number)=>
  smooth((t-start)/(end-start));
const holdAndReturn=(t:number,start:number,end:number,returnStart:number,returnEnd:number)=>
  forward(t,start,end)*(1-forward(t,returnStart,returnEnd));

/** Programmed demonstration only, not model planning or inverse kinematics. */
export function dotMeshG2RobotMotion(
  nodeId:string,time:number,
):DotMeshLocalPose {
  if(!Number.isFinite(time)||time<0){
    throw new RangeError("DOT mesh G2 requires finite positive playback time");
  }
  const t=time%DOT_MESH_G2_DURATION_MS;
  switch(nodeId){
    case "upper-arm":return {
      dx:0,dy:0,rotation:-.24*holdAndReturn(t,1000,2800,7700,9900),
    };
    case "forearm":return {
      dx:0,dy:0,rotation:.40*holdAndReturn(t,2800,5100,7500,9900),
    };
    case "wrist":return {
      dx:0,dy:0,rotation:-.22*holdAndReturn(t,4700,6500,7600,9900),
    };
    default:return ZERO;
  }
}
export function dotMeshG2RobotCaption(time:number):string {
  const t=time%DOT_MESH_G2_DURATION_MS;
  if(t<1000)return "A robotic arm is built from connected mesh parts.";
  if(t<2800)return "The shoulder moves the entire downstream assembly.";
  if(t<5100)return "The elbow bends without detaching the forearm.";
  if(t<6500)return "The wrist turns the gripper around its own joint.";
  if(t<7700)return "All parts retain their shape and connected pivots.";
  return "The articulated arm smoothly returns to its starting pose.";
}
export interface DotMeshG2RobotDemo {
  readonly assembly:DotMeshAssembly;
  readonly envelope:DotMeshAssemblyBounds;
}
export function buildDotMeshG2RobotDemo():DotMeshG2RobotDemo {
  const assembly=compileDotMeshAssembly(DOT_MESH_G2_ROBOT_SPEC);
  // 51 evenly spaced samples bound the intended demonstration motion.
  const times=Array.from({length:51},(_,i)=>i*200);
  const envelope=dotAssemblyMotionBounds(
    assembly,dotMeshG2RobotMotion,times,
  );
  return {assembly,envelope};
}
