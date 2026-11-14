import { describe,expect,it,vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  compileDotMeshAssembly,sampleDotAssemblyPoses,
  type DotMeshLocalPoseProvider,
} from "../lib/dotMeshAssembly";
import {
  solveDotMeshTwoJointIK,sampleDotMeshToolTip,
} from "../lib/dotMeshInverseKinematics";
import {
  detectDotMeshCollisions,
} from "../lib/dotMeshCollision";
import {
  DOT_MESH_G3_ROBOT_SPEC,DOT_MESH_G3_TARGETS,
  buildDotMeshG3RobotDemo,planDotMeshG3DemoTarget,
} from "../lib/dotMeshG3TargetDemo";
import {
  DOT_MESH_G3_DURATION_MS,planDotMeshTarget,
  dotMeshTargetMotion,
} from "../lib/dotMeshTargetPlanner";
import {
  compileDotHybridMeshScene, type DotHybridMeshSceneSpec,
} from "../lib/dotHybridMeshScene";
import { renderDotHybridMeshScene } from "../lib/dotHybridMeshRenderer";

const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const zero:DotMeshLocalPoseProvider=()=>({dx:0,dy:0,rotation:0});
const fixture=()=>buildDotMeshG3RobotDemo();

describe("DOT Mesh G3 — target IK and collision-safe admissions",()=>{
  it("solves multiple targets accurately with bounded joint angles and a real gripper tip",()=>{
    const {assembly,initial}=fixture();
    expect(initial.status).toBe("ready");
    expect(initial.checkedFrames).toBe(54);
    expect(initial.solution.error).toBeLessThan(1e-4);
    for(const target of DOT_MESH_G3_TARGETS.filter(t=>t.id!=="unreachable")){
      const result=planDotMeshG3DemoTarget(assembly,target.id);
      expect(result.status).toBe("ready");
      if(result.status!=="ready")continue;
      expect(result.solution.error).toBeLessThan(1e-4);
      expect(result.solution.computedTip.x).toBeCloseTo(target.x,5);
      expect(result.solution.computedTip.y).toBeCloseTo(target.y,5);
      expect(result.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(result.envelope.maxX).toBeLessThanOrEqual(480);
      expect(result.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(result.envelope.maxY).toBeLessThanOrEqual(360);
      const atTarget=sampleDotMeshToolTip(
        assembly,"gripper",{x:39,y:0},result.motion,5500,
      );
      expect(atTarget.x).toBeCloseTo(target.x,5);
      expect(atTarget.y).toBeCloseTo(target.y,5);
    }
  });

  it("does not move the machine for an unreachable target",()=>{
    const {assembly}=fixture();
    const result=planDotMeshG3DemoTarget(assembly,"unreachable");
    expect(result.status).toBe("unreachable");
    if(result.status==="unreachable"){
      expect(result.target).toEqual({x:460,y:65});
      expect(result.maxReach).toBeLessThan(
        Math.hypot(460-112,65-237));
    }
  });

  it("distinguishes joint-limited targets from physically unreachable ones",()=>{
    const narrowed={
      ...DOT_MESH_G3_ROBOT_SPEC,
      nodes:DOT_MESH_G3_ROBOT_SPEC.nodes.map(node=>
        node.id==="forearm"
          ?{...node,joint:{min:-.06,max:.06}}:node),
    };
    const assembly=compileDotMeshAssembly(narrowed);
    const result=solveDotMeshTwoJointIK(assembly,{
      shoulderId:"upper-arm",elbowId:"forearm",toolId:"gripper",
      tipOffset:{x:39,y:0},
      target:{x:330,y:175},
    });
    expect(result.status).toBe("joint-limited");
  });

  it("returns identical solutions for identical targets and rejects malformed chains",()=>{
    const {assembly}=fixture();
    const a=planDotMeshG3DemoTarget(assembly,"high");
    const b=planDotMeshG3DemoTarget(assembly,"high");
    expect(a.status).toBe("ready");
    expect(b.status).toBe("ready");
    if(a.status==="ready"&&b.status==="ready"){
      expect(a.solution).toEqual(b.solution);
      const start=sampleDotMeshToolTip(
        assembly,"gripper",{x:39,y:0},zero,0,
      );
      const home=sampleDotMeshToolTip(
        assembly,"gripper",{x:39,y:0},a.motion,
        DOT_MESH_G3_DURATION_MS-100,
      );
      expect(home.x).toBeCloseTo(start.x,7);
      expect(home.y).toBeCloseTo(start.y,7);
    }
    expect(()=>solveDotMeshTwoJointIK(assembly,{
      shoulderId:"forearm",elbowId:"upper-arm",toolId:"gripper",
      tipOffset:{x:39,y:0},target:{x:335,y:135},
    })).toThrow("directly");
    expect(()=>solveDotMeshTwoJointIK(assembly,{
      shoulderId:"upper-arm",elbowId:"forearm",toolId:"workpiece",
      tipOffset:{x:0,y:0},target:{x:335,y:135},
    })).toThrow("descend");
    expect(()=>solveDotMeshTwoJointIK(assembly,{
      shoulderId:"upper-arm",elbowId:"forearm",toolId:"gripper",
      tipOffset:{x:Infinity,y:0},target:{x:335,y:135},
    })).toThrow();
    expect(()=>solveDotMeshTwoJointIK(assembly,{
      shoulderId:"upper-arm",elbowId:"forearm",toolId:"gripper",
      tipOffset:{x:39,y:0},target:{x:481,y:135},
    })).toThrow();
  });

  it("detects actual triangle intersection, not merely overlapping AABBs",()=>{
    const base:DotHybridMeshSceneSpec={
      objects:[
        {id:"moving",label:"Moving triangle",pivot:{x:0,y:0}},
        {id:"obstacle",label:"Obstacle triangle",pivot:{x:0,y:0}},
      ],
      parts:[
        {
          id:"moving-shape",objectId:"moving",
          shape:{type:"polygon",points:[
            {x:100,y:100},{x:145,y:100},{x:100,y:145},
          ]},
          color:"#98caed",dotColor:"#98caed",
          alpha:1,particles:0,layer:1,
        },
        {
          id:"obstacle-shape",objectId:"obstacle",
          shape:{type:"polygon",points:[
            {x:134,y:132},{x:145,y:135},{x:137,y:145},
          ]},
          color:"#ea94ab",dotColor:"#ea94ab",
          alpha:1,particles:0,layer:2,
        },
      ],
    };
    const pair=[{movingId:"moving",obstacleId:"obstacle"}];
    const separated=compileDotHybridMeshScene(base);
    // Their AABBs overlap, yet the two triangles are disjoint.
    expect(detectDotMeshCollisions(
      separated,()=>({dx:0,dy:0,rotation:0}),0,pair,
    )).toEqual([]);
    const overlapping=compileDotHybridMeshScene({
      ...base,
      parts:base.parts.map(part=>part.id==="obstacle-shape"
        ?{...part,shape:{type:"polygon" as const,points:[
          {x:111,y:108},{x:120,y:108},{x:115,y:116},
        ]}}:part),
    });
    const collisions=detectDotMeshCollisions(
      overlapping,()=>({dx:0,dy:0,rotation:0}),0,pair,
    );
    expect(collisions).toHaveLength(1);
    expect(collisions[0].movingPartId).toBe("moving-shape");
    expect(collisions[0].obstaclePartId).toBe("obstacle-shape");
    const shifted=detectDotMeshCollisions(
      overlapping,id=>({dx:id==="obstacle"?100:0,dy:0,rotation:0}),
      0,pair,
    );
    expect(shifted).toEqual([]);
  });

  it("blocks colliding mesh trajectories before any target motion begins",()=>{
    const unsafe={
      ...DOT_MESH_G3_ROBOT_SPEC,
      nodes:DOT_MESH_G3_ROBOT_SPEC.nodes.map(node=>
        node.id==="safety-guard"
          ?{...node,offset:{x:354,y:185}}:node),
    };
    const assembly=compileDotMeshAssembly(unsafe);
    const result=planDotMeshG3DemoTarget(assembly,"workpiece");
    expect(result.status).toBe("blocked");
    if(result.status==="blocked"){
      expect(result.reason).toBe("collision");
      expect(result.collisions.some(c=>c.obstacleId==="safety-guard"))
        .toBe(true);
    }
  });

  it("rejects unknown mesh collision references before invoking the pose callback",()=>{
    const {assembly}=fixture();
    const pose=vi.fn(()=>({dx:0,dy:0,rotation:0}));
    expect(()=>detectDotMeshCollisions(
      assembly.scene,pose,0,
      [{movingId:"unknown-part",obstacleId:"safety-guard"}],
    )).toThrow("unknown object");
    expect(pose).not.toHaveBeenCalled();
    expect(()=>detectDotMeshCollisions(
      assembly.scene,pose,0,
      [{movingId:"gripper",obstacleId:"unknown-obstacle"}],
    )).toThrow("unknown object");
    expect(pose).not.toHaveBeenCalled();
  });

  it("uses the G2 compiled mesh renderer without adding particle effects",()=>{
    const {assembly,initial}=fixture();
    const fill=vi.fn(),arc=vi.fn();
    const ctx={
      save:vi.fn(),restore:vi.fn(),
      translate:vi.fn(),rotate:vi.fn(),
      beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),
      closePath:vi.fn(),fill,stroke:vi.fn(),arc,
      fillStyle:"",strokeStyle:"",globalAlpha:1,lineWidth:1,
    } as unknown as CanvasRenderingContext2D;
    renderDotHybridMeshScene(ctx,assembly.scene,{
      mode:"mesh",elapsedMs:5500,
      pose:sampleDotAssemblyPoses(assembly,initial.motion,5500),
    });
    expect(fill).toHaveBeenCalled();
    expect(arc).not.toHaveBeenCalled();
    expect(assembly.scene.particleCount).toBe(0);
    expect(assembly.scene.providerRequests).toBe(0);
  });

  it("keeps the G3 interface offline and prior G2 previews intact",()=>{
    const home=read("components/DotAlivePreview.tsx");
    const view=read("components/DotMeshG3Session.tsx");
    const ik=read("lib/dotMeshInverseKinematics.ts");
    const collisions=read("lib/dotMeshCollision.ts");
    expect(home).toContain("G3 target-driven robot · Offline mesh IK");
    expect(home).toContain("G2 articulated robot · Offline mesh engine");
    expect(view).toContain('mode:"mesh"');
    expect(view).toContain("planDotMeshG3DemoTarget(");
    expect(view).toContain("The current safe animation was preserved.");
    expect(ik).toContain("solveDotMeshTwoJointIK(");
    expect(collisions).toContain("trianglesTouch(");
    for(const text of [ik,collisions,view]){
      expect(text).not.toContain("fetch(");
      expect(text).not.toContain("Math.random(");
    }
  });

  it("supports target-driven deterministic movement independent of API models",()=>{
    const {assembly,initial}=fixture();
    const generated=dotMeshTargetMotion(
      initial.solution,"upper-arm","forearm",
    );
    for(const time of [0,2200,5500,7000,9500]){
      const poses=sampleDotAssemblyPoses(assembly,generated,time);
      const p=poses("gripper",time);
      expect(Number.isFinite(p.dx)).toBe(true);
      expect(Number.isFinite(p.dy)).toBe(true);
      expect(Number.isFinite(p.rotation)).toBe(true);
    }
    expect(()=>planDotMeshTarget(assembly,{
      shoulderId:"upper-arm",elbowId:"forearm",
      toolId:"gripper",tipOffset:{x:39,y:0},
      target:{x:330,y:175},
      forbidden:[{movingId:"does-not-exist",obstacleId:"safety-guard"}],
    })).toThrow("unknown object");
    expect(()=>detectDotMeshCollisions(assembly.scene,
      ()=>({dx:0,dy:0,rotation:0}),0,
      [{movingId:"gripper",obstacleId:"gripper"}]))
      .toThrow("two distinct objects");
  });
});
