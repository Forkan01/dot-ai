import { describe, expect, it, vi } from "vitest";
import { renderDotHybridMeshScene } from "../lib/dotHybridMeshRenderer";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  dotCreateMesh2D, dotMeshArea, dotMeshBuffers2D,
  dotPolygonSignedArea, dotSampleMeshParticles, dotTriangulatePolygon,
  dotValidateMesh2D, type DotVec2,
} from "../lib/dotMeshGeometry";
import {
  compileDotHybridMeshScene, dotHybridSceneBuffers,
} from "../lib/dotHybridMeshScene";
import {
  buildDotMeshBrakeScene, dotMeshBrakePose,
  sampleDotMeshBrakeFrame, DOT_MESH_BRAKE_DURATION_MS,
  DOT_MESH_BRAKE_SCENE,
} from "../lib/dotMeshBrakeDemo";
const read = (path:string) => readFileSync(resolve(process.cwd(),path),"utf8");

function insideTriangle(
  pt:DotVec2,a:DotVec2,b:DotVec2,c:DotVec2,
):boolean {
  const cross=(v:DotVec2,w:DotVec2,x:DotVec2)=>
    (w.x-v.x)*(x.y-v.y)-(w.y-v.y)*(x.x-v.x);
  const one=cross(a,b,pt),two=cross(b,c,pt),three=cross(c,a,pt);
  return (one>=-1e-6&&two>=-1e-6&&three>=-1e-6)||
    (one<=1e-6&&two<=1e-6&&three<=1e-6);
}
function containsPoint(mesh:ReturnType<typeof dotCreateMesh2D>,pt:DotVec2):boolean {
  for(let i=0;i<mesh.indices.length;i+=3){
    if(insideTriangle(
      pt,mesh.vertices[mesh.indices[i]],
      mesh.vertices[mesh.indices[i+1]],
      mesh.vertices[mesh.indices[i+2]],
    )) return true;
  }
  return false;
}

describe("DOT Engine G1 — genuine geometry mesh and particle duality",()=>{
  it("constructs a genuine hollow triangle-mesh tire with accurate surface area",()=>{
    const center={x:230,y:170};
    const mesh=dotCreateMesh2D({
      type:"annulus",center,outerRadius:80,innerRadius:67,segments:96,
    });
    dotValidateMesh2D(mesh);
    expect(mesh.contours).toHaveLength(2);
    expect(mesh.vertices).toHaveLength(192);
    expect(mesh.indices).toHaveLength(96*6);
    expect(containsPoint(mesh,center)).toBe(false);
    expect(containsPoint(mesh,{x:305,y:170})).toBe(true);
    const expected=Math.PI*(80**2-67**2);
    expect(Math.abs(dotMeshArea(mesh)-expected)/expected).toBeLessThan(.003);
    expect(dotMeshBuffers2D(mesh).positions).toBeInstanceOf(Float32Array);
    expect(dotMeshBuffers2D(mesh).indices).toBeInstanceOf(Uint32Array);
  });

  it("triangulates a concave polygon preserving geometric area (not a fan)",()=>{
    const l:DotVec2[]=[
      {x:20,y:20},{x:100,y:20},{x:100,y:50},
      {x:60,y:50},{x:60,y:100},{x:20,y:100},
    ];
    expect(dotPolygonSignedArea(l)).toBe(4400);
    const mesh=dotTriangulatePolygon(l);
    expect(mesh.indices).toHaveLength((l.length-2)*3);
    expect(dotMeshArea(mesh)).toBeCloseTo(4400,6);
    expect(containsPoint(mesh,{x:38,y:78})).toBe(true);
    expect(containsPoint(mesh,{x:89,y:78})).toBe(false);
    expect(dotMeshArea(dotTriangulatePolygon([...l].reverse())))
      .toBeCloseTo(4400,6);
  });

  it("constructs exact-dimension disks, rigid rectangles and rounded capsules",()=>{
    const disk=dotCreateMesh2D({
      type:"disk",center:{x:200,y:160},radius:35,segments:96,
    });
    expect(Math.abs(dotMeshArea(disk)-Math.PI*35**2)/
      (Math.PI*35**2)).toBeLessThan(.003);
    const rect=dotCreateMesh2D({
      type:"rectangle",center:{x:200,y:160},width:45,height:28,angle:30,
    });
    expect(dotMeshArea(rect)).toBeCloseTo(45*28,7);
    const capsule=dotCreateMesh2D({
      type:"capsule",from:{x:120,y:160},to:{x:240,y:160},
      thickness:10,segments:64,
    });
    const trueArea=120*10+Math.PI*25;
    expect(Math.abs(dotMeshArea(capsule)-trueArea)/trueArea)
      .toBeLessThan(.01);
    expect(containsPoint(capsule,{x:180,y:160})).toBe(true);
    expect(containsPoint(capsule,{x:180,y:170})).toBe(false);
  });

  it("rejects self intersections, zero areas, bad rings and nonfinite inputs",()=>{
    expect(()=>dotTriangulatePolygon([
      {x:25,y:25},{x:95,y:95},{x:25,y:95},{x:95,y:25},
    ])).toThrow();
    expect(()=>dotTriangulatePolygon([
      {x:10,y:10},{x:20,y:20},{x:30,y:30},
    ])).toThrow();
    expect(()=>dotCreateMesh2D({
      type:"annulus",center:{x:140,y:140},innerRadius:45,
      outerRadius:38,
    })).toThrow();
    expect(()=>dotCreateMesh2D({
      type:"disk",center:{x:NaN,y:140},radius:25,
    })).toThrow();
    expect(()=>dotCreateMesh2D({
      type:"capsule",from:{x:80,y:80},to:{x:80,y:80},thickness:5,
    })).toThrow();
    expect(()=>dotValidateMesh2D(dotCreateMesh2D({
      type:"disk",center:{x:472,y:100},radius:25,
    }))).toThrow();
  });

  it("samples deterministic DOT particles FROM actual mesh surfaces",()=>{
    const annulus=dotCreateMesh2D({
      type:"annulus",center:{x:190,y:150},outerRadius:59,
      innerRadius:47,segments:64,
    });
    const particles=dotSampleMeshParticles(annulus,120);
    expect(particles).toHaveLength(120);
    expect(particles).toEqual(dotSampleMeshParticles(annulus,120));
    for(const pt of particles){
      expect(containsPoint(annulus,pt)).toBe(true);
      expect(Math.hypot(pt.x-190,pt.y-150)).toBeGreaterThan(46.999);
    }
    expect(()=>dotSampleMeshParticles(annulus,5000)).toThrow();
  });

  it("compiles a recognizable assembly containing both solid and DOT layers",()=>{
    const scene=buildDotMeshBrakeScene();
    const repeat=compileDotHybridMeshScene(DOT_MESH_BRAKE_SCENE);
    expect(scene).toEqual(repeat);
    expect(scene.readOnly).toBe(true);
    expect(scene.providerRequests).toBe(0);
    expect(scene.objects.map(o=>o.id)).toContain("wheel");
    expect(scene.objects.map(o=>o.id)).toContain("left-pad");
    expect(scene.objects.map(o=>o.id)).toContain("right-pad");
    expect(scene.particleCount).toBeGreaterThan(1100);
    expect(scene.particleCount).toBeLessThanOrEqual(2600);
    expect(scene.triangleCount).toBeGreaterThan(100);
    expect(scene.triangleCount).toBeLessThanOrEqual(7000);
    const tire=scene.parts.find(p=>p.id==="tire");
    expect(tire?.mesh.contours).toHaveLength(2);
    expect(tire?.dots.length).toBe(220);
    expect(scene.parts.find(p=>p.id==="wheel-spoke-7")).toBeDefined();
    const gpu=dotHybridSceneBuffers(scene);
    expect(gpu).toHaveLength(scene.parts.length);
    expect(gpu.every(p=>p.positions instanceof Float32Array &&
      p.indices instanceof Uint32Array)).toBe(true);
  });

  it("brake pads touch the circular tire and the wheel decelerates to a stop",()=>{
    const initialLeft=dotMeshBrakePose("left-pad",0);
    const contactLeft=dotMeshBrakePose("left-pad",6150);
    const initialRight=dotMeshBrakePose("right-pad",0);
    const contactRight=dotMeshBrakePose("right-pad",6150);
    expect(initialLeft.dx).toBe(0);
    expect(initialRight.dx).toBe(0);
    // Strict equality must distinguish a canonical resting +0 from -0.
    expect(Object.is(initialRight.dx,-0)).toBe(false);
    expect(dotMeshBrakePose("right-pad",11000).dx).toBe(0);
    expect(contactLeft.dx).toBeCloseTo(15,7);
    expect(contactRight.dx).toBeCloseTo(-15,7);
    // Actual CAD-like contact check: left pad's right edge is ~1 unit
    // from the left outer tire; right pad is ~1 unit from the right tire.
    const wheelLeft=310-72,wheelRight=310+72;
    expect(Math.abs((214+contactLeft.dx+8)-wheelLeft)).toBeLessThanOrEqual(2);
    expect(Math.abs((406+contactRight.dx-8)-wheelRight)).toBeLessThanOrEqual(2);
    const angleEarly=dotMeshBrakePose("wheel",1000).rotation;
    const angleMid=dotMeshBrakePose("wheel",4500).rotation;
    const angleStopped=dotMeshBrakePose("wheel",7000).rotation;
    expect(angleMid).toBeGreaterThan(angleEarly);
    expect(angleStopped).toBeCloseTo(6*Math.PI,7);
    expect(dotMeshBrakePose("wheel",9000).rotation).toBe(angleStopped);
    expect(dotMeshBrakePose("left-pad",11000).dx).toBe(0);
    expect(sampleDotMeshBrakeFrame(5500).caption).toContain("friction");
    expect(sampleDotMeshBrakeFrame(DOT_MESH_BRAKE_DURATION_MS).phase)
      .toBe("wheel");
  });

  it("rejects invalid material, unknown references, and excessive budgets",()=>{
    const spec=DOT_MESH_BRAKE_SCENE;
    expect(()=>compileDotHybridMeshScene({
      ...spec,parts:[{...spec.parts[0],objectId:"ghost"},...spec.parts.slice(1)],
    })).toThrow();
    expect(()=>compileDotHybridMeshScene({
      ...spec,parts:[{...spec.parts[0],color:"javascript:alert(1)"},...spec.parts.slice(1)],
    })).toThrow();
    expect(()=>compileDotHybridMeshScene({
      ...spec,parts:[{...spec.parts[0],particles:99999},...spec.parts.slice(1)],
    })).toThrow();
    expect(()=>compileDotHybridMeshScene({
      ...spec,parts:[spec.parts[0],spec.parts[0],...spec.parts.slice(1)],
    })).toThrow();
  });

  it("renders true mesh triangles, DOT particles, or BOTH with identical object poses",()=>{
    const scene=buildDotMeshBrakeScene();
    const fill=vi.fn(),arc=vi.fn(),rotate=vi.fn();
    const ctx={
      save:vi.fn(),restore:vi.fn(),
      translate:vi.fn(),rotate,beginPath:vi.fn(),
      moveTo:vi.fn(),lineTo:vi.fn(),closePath:vi.fn(),
      fill,stroke:vi.fn(),arc,
      fillStyle:"",strokeStyle:"",globalAlpha:1,lineWidth:1,
    } as unknown as CanvasRenderingContext2D;
    const doRender=(mode:"mesh"|"particles"|"hybrid")=>{
      fill.mockClear();
      arc.mockClear();
      rotate.mockClear();
      renderDotHybridMeshScene(ctx,scene,{
        mode,elapsedMs:5700,pose:dotMeshBrakePose,
      });
      return {
        fill:fill.mock.calls.length,
        dots:arc.mock.calls.length,
        rotations:rotate.mock.calls.length,
      };
    };
    const meshOnly=doRender("mesh");
    const dotOnly=doRender("particles");
    const hybrid=doRender("hybrid");
    expect(meshOnly.fill).toBeGreaterThan(0);
    expect(meshOnly.dots).toBe(0);
    expect(dotOnly.fill).toBeGreaterThan(0);
    expect(dotOnly.dots).toBeGreaterThan(0);
    expect(hybrid.fill).toBeGreaterThan(meshOnly.fill);
    expect(hybrid.dots).toBeGreaterThan(0);
    expect(meshOnly.rotations).toBe(scene.parts.length);
    expect(dotOnly.rotations).toBe(scene.parts.length);
    expect(hybrid.rotations).toBe(scene.parts.length);
  });

  it("keeps the separate 2D mesh and particle layers optional and API-independent",()=>{
    const geometry=read("lib/dotMeshGeometry.ts");
    const compositor=read("lib/dotHybridMeshRenderer.ts");
    const UI=read("components/DotHybridMeshSession.tsx");
    const homepage=read("components/DotAlivePreview.tsx");
    expect(geometry).toContain("readonly indices: readonly number[]");
    expect(geometry).toContain("dotTriangulatePolygon(");
    expect(compositor).toContain('if(mode!=="particles")drawPartSurface(ctx,part)');
    expect(compositor).toContain('if(mode!=="mesh")drawPartDots(ctx,part,mode)');
    expect(compositor).toContain("ctx.rotate(pose.rotation)");
    expect(UI).toContain('aria-label="DOT renderer layers"');
    expect(UI).toContain('"Mesh only"');
    expect(UI).toContain('"DOT only"');
    expect(homepage).toContain("Real mesh + DOT particles · Offline engine demo");
    expect(homepage).toContain("setMeshDemo(buildDotMeshBrakeScene())");
    expect(homepage).toContain("Bicycle rim brakes · Offline DOT reference");
    expect(homepage).not.toContain("dotHybridPulleyDemo");
    for(const src of [geometry,compositor,UI]){
      expect(src).not.toContain("fetch(");
    }
  });
});
