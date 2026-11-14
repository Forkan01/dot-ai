import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  dotCreateMesh2D,dotBezierRibbonMesh2D,dotMeshArea,
  dotValidateMesh2D,
} from "../lib/dotMeshGeometry";
import {
  compileDotMeshAssembly,dotAssemblyMotionBounds,
  sampleDotAssemblyPoses,
} from "../lib/dotMeshAssembly";
import {
  DOT_MESH_G2_ROBOT_SPEC,DOT_MESH_G2_DURATION_MS,
  buildDotMeshG2RobotDemo,dotMeshG2RobotMotion,dotMeshG2RobotCaption,
} from "../lib/dotMeshG2RobotDemo";
import { layoutDotMeshSafeStage } from "../lib/dotMeshSafeLayout";
import { renderDotHybridMeshScene } from "../lib/dotHybridMeshRenderer";

const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const demo=()=>buildDotMeshG2RobotDemo();

describe("DOT Mesh Engine G2 — accurate curves and articulated assemblies",()=>{
  it("constructs an accurate true triangle-mesh Bezier ribbon with exact straight width",()=>{
    const mesh=dotBezierRibbonMesh2D([
      {x:60,y:180},{x:100,y:180},{x:160,y:180},{x:200,y:180},
    ],8,48);
    dotValidateMesh2D(mesh);
    expect(mesh.vertices).toHaveLength(98);
    expect(mesh.indices).toHaveLength(48*6);
    expect(mesh.contours).toHaveLength(1);
    expect(dotMeshArea(mesh)).toBeCloseTo(140*8,5);
    expect(Math.min(...mesh.vertices.map(v=>v.y))).toBeCloseTo(176,8);
    expect(Math.max(...mesh.vertices.map(v=>v.y))).toBeCloseTo(184,8);
  });

  it("creates a smoothly curved hose with finite, properly bounded triangles",()=>{
    const mesh=dotCreateMesh2D({
      type:"bezier-ribbon",
      points:[
        {x:75,y:215},{x:112,y:158},
        {x:195,y:155},{x:236,y:200},
      ],thickness:4.5,segments:64,
    });
    dotValidateMesh2D(mesh);
    expect(dotMeshArea(mesh)).toBeGreaterThan(600);
    expect(dotMeshArea(mesh)).toBeLessThan(1400);
    expect(mesh.contours[0]).toHaveLength(130);
    expect(mesh.vertices.every(v=>
      v.x>=0&&v.x<=480&&v.y>=0&&v.y<=360)).toBe(true);
    expect(()=>dotCreateMesh2D({
      type:"bezier-ribbon",
      points:[
        {x:10,y:10},{x:40,y:50},
        {x:80,y:50},{x:10,y:10},
      ],thickness:5,
    })).toThrow();
    expect(()=>dotCreateMesh2D({
      type:"bezier-ribbon",
      points:[
        {x:10,y:10},{x:10,y:10},
        {x:10,y:10},{x:10,y:10},
      ],thickness:5,
    })).toThrow();
  });

  it("compiles a mesh-only robot from connected parent-local objects",()=>{
    const {assembly,envelope}=demo();
    const nodes=assembly.nodes;
    expect(nodes.map(n=>n.id)).toEqual([
      "base","upper-arm","forearm","wrist","gripper","workpiece",
    ]);
    expect(assembly.scene.parts).toHaveLength(21);
    expect(assembly.scene.particleCount).toBe(0);
    expect(assembly.scene.providerRequests).toBe(0);
    expect(assembly.scene.triangleCount).toBeGreaterThan(100);
    expect(assembly.scene.triangleCount).toBeLessThan(7000);
    const upper=nodes.find(n=>n.id==="upper-arm")!;
    const elbow=nodes.find(n=>n.id==="forearm")!;
    const wrist=nodes.find(n=>n.id==="wrist")!;
    const gripper=nodes.find(n=>n.id==="gripper")!;
    expect(upper.restPivot).toEqual({x:112,y:237});
    expect(elbow.restPivot).toEqual({x:207,y:187});
    expect(wrist.restPivot).toEqual({x:300,y:146});
    expect(gripper.restPivot).toEqual({x:334,y:146});
    expect(assembly.scene.parts.find(p=>p.id==="shoulder-hose")
      ?.mesh.indices.length).toBe(40*6);
    expect(envelope.minX).toBeGreaterThanOrEqual(0);
    expect(envelope.maxX).toBeLessThanOrEqual(480);
    expect(envelope.maxY).toBeLessThanOrEqual(360);
    expect(envelope.minY).toBeGreaterThanOrEqual(0);
  });

  it("propagates shoulder movement through every connected child pivot",()=>{
    const {assembly}=demo();
    const rest=sampleDotAssemblyPoses(assembly,dotMeshG2RobotMotion,0);
    const moving=sampleDotAssemblyPoses(assembly,dotMeshG2RobotMotion,2800);
    expect(rest("base",0)).toEqual({dx:0,dy:0,rotation:0});
    expect(rest("wrist",0)).toEqual({dx:0,dy:0,rotation:0});
    const upper=moving("upper-arm",2800);
    const elbow=moving("forearm",2800);
    const wrist=moving("wrist",2800);
    const gripper=moving("gripper",2800);
    expect(upper.rotation).toBeLessThan(-.20);
    expect(elbow.rotation).toBeLessThan(-.20);
    expect(wrist.rotation).toBeLessThan(-.20);
    expect(gripper.rotation).toBeLessThan(-.20);
    expect(Math.hypot(elbow.dx,elbow.dy)).toBeGreaterThan(10);
    expect(Math.hypot(wrist.dx,wrist.dy)).toBeGreaterThan(18);
    expect(Math.hypot(gripper.dx,gripper.dy)).toBeGreaterThan(20);
    // Child gripper origin is rigidly attached to moving wrist origin.
    const wristNode=assembly.nodes.find(n=>n.id==="wrist")!;
    const gripperNode=assembly.nodes.find(n=>n.id==="gripper")!;
    const wristPosition={
      x:wristNode.restPivot.x+wrist.dx,
      y:wristNode.restPivot.y+wrist.dy,
    };
    const actualGripper={
      x:gripperNode.restPivot.x+gripper.dx,
      y:gripperNode.restPivot.y+gripper.dy,
    };
    const angle=wrist.rotation+wristNode.restAngle;
    expect(actualGripper.x).toBeCloseTo(wristPosition.x+
      34*Math.cos(angle),6);
    expect(actualGripper.y).toBeCloseTo(wristPosition.y+
      34*Math.sin(angle),6);
  });

  it("rejects missing/cyclic parents, invalid motion and joint-limit violations",()=>{
    const original=DOT_MESH_G2_ROBOT_SPEC;
    const noParent={
      ...original,nodes:original.nodes.map(n=>n.id==="forearm"
        ?{...n,parentId:"missing"}:n),
    };
    expect(()=>compileDotMeshAssembly(noParent)).toThrow("unknown parent");
    const cycle={
      ...original,nodes:original.nodes.map(n=>n.id==="base"
        ?{...n,parentId:"gripper"}:n),
    };
    expect(()=>compileDotMeshAssembly(cycle)).toThrow("cyclic");
    const assembly=compileDotMeshAssembly(original);
    expect(()=>sampleDotAssemblyPoses(assembly,()=>({
      dx:0,dy:0,rotation:NaN,
    }),2800)).toThrow();
    expect(()=>sampleDotAssemblyPoses(assembly,id=>({
      dx:0,dy:0,rotation:id==="upper-arm"?1.5:0,
    }),2800)).toThrow();
    const limit={
      ...original,nodes:original.nodes.map(n=>n.id==="forearm"
        ?{...n,joint:{min:-.1,max:.1}}:n),
    };
    const limited=compileDotMeshAssembly(limit);
    expect(()=>sampleDotAssemblyPoses(limited,dotMeshG2RobotMotion,6000))
      .toThrow("joint constraints");
    expect(()=>dotAssemblyMotionBounds(assembly,()=>({
      dx:80,dy:0,rotation:0,
    }),[0])).toThrow("leaves stage");
  });

  it("guarantees swept mesh bounds fit ABOVE the measured footer",()=>{
    const {envelope}=demo();
    for(const [width,height,footerTop] of [
      [1649,900,640],[1280,720,520],[390,800,535],[375,667,453],
    ]){
      const layout=layoutDotMeshSafeStage(width,height,envelope,footerTop);
      const left=layout.x+envelope.minX*layout.scale;
      const right=layout.x+envelope.maxX*layout.scale;
      const top=layout.y+envelope.minY*layout.scale;
      const bottom=layout.y+envelope.maxY*layout.scale;
      expect(left).toBeGreaterThanOrEqual(10);
      expect(right).toBeLessThan(width-10);
      expect(top).toBeGreaterThanOrEqual(layout.topClearance-1e-5);
      expect(bottom).toBeLessThanOrEqual(footerTop-22+1e-5);
      expect(layout.scale).toBeGreaterThan(0);
    }
    expect(()=>layoutDotMeshSafeStage(390,800,envelope,100)).toThrow();
  });

  it("renders the same compiled mesh surface using dynamically inherited poses",()=>{
    const {assembly}=demo();
    const fill=vi.fn();
    const ctx={
      save:vi.fn(),restore:vi.fn(),
      translate:vi.fn(),rotate:vi.fn(),beginPath:vi.fn(),
      moveTo:vi.fn(),lineTo:vi.fn(),closePath:vi.fn(),
      fill,stroke:vi.fn(),arc:vi.fn(),
      fillStyle:"",strokeStyle:"",globalAlpha:1,lineWidth:1,
    } as unknown as CanvasRenderingContext2D;
    const render=(t:number)=>renderDotHybridMeshScene(ctx,assembly.scene,{
      mode:"mesh",elapsedMs:t,
      pose:sampleDotAssemblyPoses(assembly,dotMeshG2RobotMotion,t),
    });
    render(0);
    const initialCalls=vi.mocked(ctx.translate).mock.calls.length;
    render(6000);
    expect(fill).toHaveBeenCalled();
    expect(vi.mocked(ctx.translate).mock.calls.length).toBe(initialCalls*2);
    expect(vi.mocked(ctx.arc)).not.toHaveBeenCalled();
  });

  it("preserves G1 and Gemini routes, with mesh-only G2 UI and no API calls",()=>{
    const geometry=read("lib/dotMeshGeometry.ts");
    const assembly=read("lib/dotMeshAssembly.ts");
    const ui=read("components/DotMeshG2Session.tsx");
    const home=read("components/DotAlivePreview.tsx");
    expect(geometry).toContain('"bezier-ribbon"');
    expect(assembly).toContain("sampleDotAssemblyPoses(");
    expect(ui).toContain('mode:"mesh"');
    expect(ui).toContain("layoutDotMeshSafeStage(");
    expect(ui).toContain("ResizeObserver(");
    expect(home).toContain("G2 articulated robot · Offline mesh engine");
    expect(home).toContain("buildDotMeshG2RobotDemo()");
    expect(home).toContain("Real mesh + DOT particles · Offline engine demo");
    expect(home).toContain("requestDotAliveAnimatedAnswer(topic)");
    expect(ui).not.toContain("fetch(");
    expect(assembly).not.toContain("fetch(");
    expect(DOT_MESH_G2_DURATION_MS).toBe(10000);
    expect(dotMeshG2RobotCaption(3000)).toContain("elbow");
  });
});
