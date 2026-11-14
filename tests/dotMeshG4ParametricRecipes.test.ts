import {describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  dotCreateMesh2D,dotGearRingMesh2D,dotArcRibbonMesh2D,
  dotMeshArea,dotValidateMesh2D,
  type DotIndexedMesh2D,type DotVec2,
} from "../lib/dotMeshGeometry";
import {
  compileDotMeshRecipe,dotMeshRecipePose,
  dotMeshRecipePoseProvider,type DotMeshRecipeV1,
} from "../lib/dotMeshG4Recipes";
import {
  buildDotMeshG4Demo,dotMeshG4Caption,dotMeshG4GearboxVariant,
  DOT_MESH_G4_DURATION_MS,DOT_MESH_G4_GEARBOX,
  DOT_MESH_G4_PULLEY,DOT_MESH_G4_PIPE,DOT_MESH_G4_SAMPLES,
} from "../lib/dotMeshG4Examples";
import {layoutDotMeshSafeStage} from "../lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "../lib/dotHybridMeshRenderer";
const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const triContains=(p:DotVec2,a:DotVec2,b:DotVec2,c:DotVec2)=>{
  const cross=(x:DotVec2,y:DotVec2,z:DotVec2)=>
    (y.x-x.x)*(z.y-x.y)-(y.y-x.y)*(z.x-x.x);
  const x=cross(a,b,p),y=cross(b,c,p),z=cross(c,a,p);
  return (x>=-1e-7&&y>=-1e-7&&z>=-1e-7)||
    (x<=1e-7&&y<=1e-7&&z<=1e-7);
};
const contains=(mesh:DotIndexedMesh2D,p:DotVec2)=>{
  for(let i=0;i<mesh.indices.length;i+=3){
    if(triContains(p,
      mesh.vertices[mesh.indices[i]],
      mesh.vertices[mesh.indices[i+1]],
      mesh.vertices[mesh.indices[i+2]]))return true;
  }
  return false;
};

describe("DOT Mesh G4 — general parametric construction recipes",()=>{
  it("constructs exact-count toothed triangle meshes with genuine center bores",()=>{
    const center={x:205,y:170};
    const m=dotGearRingMesh2D(center,16,4,8);
    dotValidateMesh2D(m);
    expect(m.vertices).toHaveLength(16*6*2);
    expect(m.indices).toHaveLength(16*6*6);
    expect(m.contours).toHaveLength(2);
    expect(contains(m,center)).toBe(false);
    expect(contains(m,{x:222,y:170})).toBe(true);
    expect(contains(m,{x:210,y:170})).toBe(false);
    const radii=m.contours[0].map(p=>Math.hypot(p.x-center.x,p.y-center.y));
    expect(Math.min(...radii)).toBeCloseTo(27,7);
    expect(Math.max(...radii)).toBeCloseTo(36,7);
    const holes=m.contours[1].map(p=>Math.hypot(p.x-center.x,p.y-center.y));
    expect(Math.max(...holes)).toBeCloseTo(8,7);
    expect(dotMeshArea(m)).toBeGreaterThan(Math.PI*(27**2-8**2)*.90);
    expect(dotMeshArea(m)).toBeLessThan(Math.PI*(36**2-8**2)*1.01);
    expect(()=>dotGearRingMesh2D(center,7,4,8)).toThrow();
    expect(()=>dotGearRingMesh2D(center,16,4,30)).toThrow();
    expect(()=>dotGearRingMesh2D({x:475,y:170},16,4,8)).toThrow();
  });

  it("accepts a full-width gear housing while enforcing rectangle and stage limits",()=>{
    const shape={
      type:"rectangle" as const,
      center:{x:218,y:190},
      width:257,height:145,
    };
    const mesh=dotCreateMesh2D(shape);
    dotValidateMesh2D(mesh);
    expect(dotMeshArea(mesh)).toBeCloseTo(257*145,7);
    expect(()=>dotCreateMesh2D({...shape,width:281}))
      .toThrow("rectangle width");
    expect(()=>dotValidateMesh2D(dotCreateMesh2D({
      ...shape,center:{x:465,y:190},
    }))).toThrow("leave the design space");
  });

  it("constructs a real annular cable arc with dimensioned radial thickness",()=>{
    const center={x:241,y:151};
    const m=dotArcRibbonMesh2D(center,38,3.4,Math.PI,Math.PI,48);
    dotValidateMesh2D(m);
    expect(m.vertices).toHaveLength(98);
    expect(m.indices).toHaveLength(48*6);
    expect(m.contours).toHaveLength(1);
    expect(contains(m,center)).toBe(false);
    expect(Math.abs(dotMeshArea(m)-Math.PI*38*3.4)/
      (Math.PI*38*3.4)).toBeLessThan(.01);
    expect(()=>dotArcRibbonMesh2D(center,3,8,0,Math.PI)).toThrow();
    expect(()=>dotArcRibbonMesh2D(center,30,3,0,Math.PI*2)).toThrow();
  });

  it("uses the SAME compiler for three distinct object categories",()=>{
    expect(DOT_MESH_G4_SAMPLES.map(s=>s.id))
      .toEqual(["gearbox","pulley","pipe-network"]);
    for(const id of DOT_MESH_G4_SAMPLES.map(s=>s.id)){
      const first=buildDotMeshG4Demo(id);
      const second=buildDotMeshG4Demo(id);
      expect(first).toEqual(second);
      expect(first.readOnly).toBe(true);
      expect(first.providerRequests).toBe(0);
      expect(first.scene.particleCount).toBe(0);
      expect(first.scene.triangleCount).toBeGreaterThan(100);
      expect(first.scene.triangleCount).toBeLessThanOrEqual(7000);
      expect(first.scene.parts.every(p=>p.mesh.indices.length%3===0)).toBe(true);
      expect(first.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(first.envelope.maxX).toBeLessThanOrEqual(480);
      expect(first.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(first.envelope.maxY).toBeLessThanOrEqual(360);
      expect(dotMeshG4Caption(id).length).toBeGreaterThan(20);
    }
  });

  it("enforces gear center pitch distances AND tooth-count speed ratios",()=>{
    const result=compileDotMeshRecipe(DOT_MESH_G4_GEARBOX);
    expect(result.constraintCount).toBe(2);
    expect(result.scene.parts.filter(p=>p.id.endsWith("-gear"))).toHaveLength(3);
    const [a,b,c]=[
      dotMeshRecipePose(DOT_MESH_G4_GEARBOX,"drive",2500,10000).rotation,
      dotMeshRecipePose(DOT_MESH_G4_GEARBOX,"idler",2500,10000).rotation,
      dotMeshRecipePose(DOT_MESH_G4_GEARBOX,"output",2500,10000).rotation,
    ];
    expect(a).toBeGreaterThan(0);
    expect(b).toBeLessThan(0);
    expect(c).toBeGreaterThan(0);
    expect(a*16+b*24).toBeCloseTo(0,8);
    expect(b*24+c*12).toBeCloseTo(0,8);
    // Schematic gear profiles are not manufactured involutes.
    expect(DOT_MESH_G4_GEARBOX.description).toContain("not manufacturing involutes");
  });

  it("respects changed dimensions and regenerates a NEW valid mesh assembly",()=>{
    const variant:DotMeshRecipeV1={
      ...DOT_MESH_G4_GEARBOX,
      objects:DOT_MESH_G4_GEARBOX.objects.map(o=>
        o.id==="drive"?{...o,pivot:{x:134,y:190}}:o),
      parts:DOT_MESH_G4_GEARBOX.parts.map(p=>
        p.id==="drive-gear"&&p.shape.kind==="gear"
          ?{...p,shape:{...p.shape,teeth:18}}:p),
      rotations:DOT_MESH_G4_GEARBOX.rotations.map(r=>
        r.objectId==="drive"?{...r,turnsPerCycle:4/3}:r),
    };
    const assembled=compileDotMeshRecipe(variant);
    expect(assembled.constraintCount).toBe(2);
    const gear=assembled.scene.parts.find(p=>p.id==="drive-gear")!;
    expect(gear.mesh.vertices).toHaveLength(18*6*2);
    expect(gear.mesh.indices).toHaveLength(18*6*6);
    expect(assembled.scene.providerRequests).toBe(0);
  });

  it("regenerates multiple tooth-count variants from ONE parametric source",()=>{
    for(const count of [16,18,20] as const){
      const recipe=dotMeshG4GearboxVariant(count);
      const result=buildDotMeshG4Demo("gearbox",count);
      expect(result.scene).toEqual(compileDotMeshRecipe(recipe).scene);
      const drive=result.scene.objects.find(o=>o.id==="drive")!;
      expect(drive.pivot.x).toBe(218-(count+24)*2);
      expect(result.scene.parts.find(p=>p.id==="drive-gear")
        ?.mesh.vertices.length).toBe(count*6*2);
      const angular=dotMeshRecipePose(recipe,"drive",2500,10000).rotation;
      const other=dotMeshRecipePose(recipe,"idler",2500,10000).rotation;
      expect(angular*count+other*24).toBeCloseTo(0,7);
      expect(result.envelope.minX).toBeGreaterThanOrEqual(0);
    }
    expect(()=>dotMeshG4GearboxVariant(30 as 16)).toThrow();
  });

  it("rejects incorrect gear spacing and mismatched angular speeds",()=>{
    const spaced:DotMeshRecipeV1={
      ...DOT_MESH_G4_GEARBOX,
      objects:DOT_MESH_G4_GEARBOX.objects.map(o=>
        o.id==="output"?{...o,pivot:{x:295,y:190}}:o),
    };
    expect(()=>compileDotMeshRecipe(spaced)).toThrow("pitch centers");
    const wrongSpeed:DotMeshRecipeV1={
      ...DOT_MESH_G4_GEARBOX,
      rotations:DOT_MESH_G4_GEARBOX.rotations.map(r=>
        r.objectId==="output"?{...r,turnsPerCycle:1.5}:r),
    };
    expect(()=>compileDotMeshRecipe(wrongSpeed)).toThrow("speed ratios");
    const invalidModule:DotMeshRecipeV1={
      ...DOT_MESH_G4_GEARBOX,
      parts:DOT_MESH_G4_GEARBOX.parts.map(p=>
        p.id==="idler-gear"&&p.shape.kind==="gear"
          ?{...p,shape:{...p.shape,module:3}}:p),
    };
    expect(()=>compileDotMeshRecipe(invalidModule)).toThrow();
  });

  it("assembles pulley using named endpoints, real hollow rim and cable arc",()=>{
    const assembly=compileDotMeshRecipe(DOT_MESH_G4_PULLEY);
    expect(assembly.constraintCount).toBe(4);
    expect(assembly.ports["frame-pin"]).toEqual({x:241,y:88});
    expect(assembly.ports["handle-top"]).toEqual({x:188,y:250});
    expect(assembly.ports["wheel-center"]).toEqual({x:241,y:151});
    expect(assembly.ports["weight-top"]).toEqual({x:294,y:250});
    expect(assembly.ports["wheel-right"]).toEqual({x:279,y:151});
    expect(assembly.scene.parts.find(p=>p.id==="pulley-rim")
      ?.mesh.contours).toHaveLength(2);
    expect(assembly.scene.parts.find(p=>p.id==="cable-arc")
      ?.mesh.indices.length).toBe(48*6);
    expect(assembly.scene.parts.some(p=>p.id==="left-cable")).toBe(true);
    expect(assembly.scene.parts.some(p=>p.id==="right-cable")).toBe(true);
    expect(DOT_MESH_G4_PULLEY.rotations).toHaveLength(0);
  });

  it("builds separated pipe walls and rejects disconnected or invalid ports",()=>{
    const assembled=compileDotMeshRecipe(DOT_MESH_G4_PIPE);
    expect(assembled.constraintCount).toBe(4);
    expect(assembled.ports["support-top"]).toEqual({x:229,y:293});
    expect(assembled.scene.parts.filter(p=>p.id.endsWith("-outer"))).toHaveLength(3);
    expect(assembled.scene.parts.filter(p=>p.id.endsWith("-inner"))).toHaveLength(3);
    expect(assembled.scene.parts.find(p=>p.id==="junction-collar")
      ?.mesh.contours.length).toBe(2);
    const unknown:DotMeshRecipeV1={
      ...DOT_MESH_G4_PIPE,
      parts:DOT_MESH_G4_PIPE.parts.map(p=>
        p.id==="upper-walls"&&p.shape.kind==="tube-walls"
          ?{...p,shape:{...p.shape,toPort:"ghost"}}:p),
    };
    expect(()=>compileDotMeshRecipe(unknown)).toThrow("unknown named connector");
    const closed:DotMeshRecipeV1={
      ...DOT_MESH_G4_PIPE,
      parts:DOT_MESH_G4_PIPE.parts.map(p=>
        p.id==="lower-walls"&&p.shape.kind==="tube-walls"
          ?{...p,shape:{...p.shape,wall:14}}:p),
    };
    // Out-of-budget wall thickness must reject by the absolute limit.
    expect(()=>compileDotMeshRecipe(closed))
      .toThrow("pipe wall thickness outside finite bounds");
    // An IN-RANGE wall can still violate the more specific channel
    // requirement. Both failure modes remain explicitly covered.
    const channelBlocked:DotMeshRecipeV1={
      ...DOT_MESH_G4_PIPE,
      parts:DOT_MESH_G4_PIPE.parts.map(p=>
        p.id==="lower-walls"&&p.shape.kind==="tube-walls"
          ?{...p,shape:{...p.shape,diameter:12,wall:6}}:p),
    };
    expect(()=>compileDotMeshRecipe(channelBlocked))
      .toThrow("visible inner channel");
  });

  it("rejects disconnected visual attachments rather than trusting nearby parts",()=>{
    const looseGrip:DotMeshRecipeV1={
      ...DOT_MESH_G4_PULLEY,
      ports:DOT_MESH_G4_PULLEY.ports.map(p=>
        p.id==="handle-top"?{...p,local:{x:0,y:-22}}:p),
    };
    expect(()=>compileDotMeshRecipe(looseGrip))
      .toThrow("connector does not meet box mesh");
    const hangerGap:DotMeshRecipeV1={
      ...DOT_MESH_G4_PULLEY,
      ports:DOT_MESH_G4_PULLEY.ports.map(p=>
        p.id==="frame-pin"?{...p,local:{x:0,y:20}}:p),
      constraints:DOT_MESH_G4_PULLEY.constraints.map(c=>
        c.kind==="port-distance"&&c.firstPort==="frame-pin"
          ?{...c,distance:48}:c),
    };
    expect(()=>compileDotMeshRecipe(hangerGap))
      .toThrow("connector does not meet box mesh");
    const floatingSupport:DotMeshRecipeV1={
      ...DOT_MESH_G4_PIPE,
      ports:DOT_MESH_G4_PIPE.ports.map(p=>
        p.id==="support-top"?{...p,local:{x:0,y:-43}}:p),
    };
    expect(()=>compileDotMeshRecipe(floatingSupport))
      .toThrow("connector does not meet box mesh");
    const missingBox:DotMeshRecipeV1={
      ...DOT_MESH_G4_PIPE,
      constraints:DOT_MESH_G4_PIPE.constraints.map(c=>
        c.kind==="port-in-box"
          ?{...c,boxPartId:"not-a-real-part"}:c),
    };
    expect(()=>compileDotMeshRecipe(missingBox))
      .toThrow("contact needs an existing box part");
  });

  it("rejects arbitrary operations, invalid shapes, and out-of-bounds geometry",()=>{
    const unknown=JSON.parse(JSON.stringify(DOT_MESH_G4_PULLEY)) as
      {parts:{shape:{kind:string}}[]};
    unknown.parts[0].shape.kind="execute-code";
    expect(()=>compileDotMeshRecipe(unknown as unknown as DotMeshRecipeV1))
      .toThrow("unknown parametric");
    const noOwner:DotMeshRecipeV1={
      ...DOT_MESH_G4_PULLEY,
      parts:DOT_MESH_G4_PULLEY.parts.map(p=>
        p.id==="hanger"?{...p,ownerId:"ghost"}:p),
    };
    expect(()=>compileDotMeshRecipe(noOwner)).toThrow("unknown owner");
    const offstage:DotMeshRecipeV1={
      ...DOT_MESH_G4_GEARBOX,
      objects:DOT_MESH_G4_GEARBOX.objects.map(o=>
        o.id==="housing"?{...o,pivot:{x:465,y:190}}:o),
    };
    expect(()=>compileDotMeshRecipe(offstage)).toThrow();
  });

  it("keeps the entire rotating geometry inside the footer-safe region",()=>{
    for(const id of DOT_MESH_G4_SAMPLES.map(s=>s.id)){
      const {envelope}=buildDotMeshG4Demo(id);
      for(const [width,height,footerTop] of [
        [1440,900,640],[390,800,530],[375,667,452],
      ]){
        const layout=layoutDotMeshSafeStage(width,height,envelope,footerTop);
        expect(layout.x+envelope.minX*layout.scale).toBeGreaterThanOrEqual(10);
        expect(layout.x+envelope.maxX*layout.scale).toBeLessThan(width-10);
        expect(layout.y+envelope.minY*layout.scale)
          .toBeGreaterThanOrEqual(layout.topClearance-1e-5);
        expect(layout.y+envelope.maxY*layout.scale)
          .toBeLessThanOrEqual(footerTop-22+1e-5);
      }
    }
  });

  it("renders actual mesh triangles with NO particles or provider calls",()=>{
    const demo=buildDotMeshG4Demo("gearbox");
    const fill=vi.fn(),arc=vi.fn(),rotate=vi.fn();
    const ctx={
      save:vi.fn(),restore:vi.fn(),translate:vi.fn(),rotate,
      beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),closePath:vi.fn(),
      fill,stroke:vi.fn(),arc,
      fillStyle:"",strokeStyle:"",globalAlpha:1,lineWidth:1,
    } as unknown as CanvasRenderingContext2D;
    renderDotHybridMeshScene(ctx,demo.scene,{
      mode:"mesh",elapsedMs:2500,
      pose:dotMeshRecipePoseProvider(demo.recipe,DOT_MESH_G4_DURATION_MS),
    });
    expect(fill).toHaveBeenCalled();
    expect(arc).not.toHaveBeenCalled();
    expect(rotate).toHaveBeenCalled();
    expect(demo.scene.particleCount).toBe(0);
  });

  it("preserves G1-G3 demos and keeps G4 strictly offline",()=>{
    const home=read("components/DotAlivePreview.tsx");
    const ui=read("components/DotMeshG4Session.tsx");
    const geometry=read("lib/dotMeshGeometry.ts");
    const compiler=read("lib/dotMeshG4Recipes.ts");
    const fixtures=read("lib/dotMeshG4Examples.ts");
    expect(home).toContain("G4 parametric construction · Offline mesh engine");
    expect(home).toContain("G3 target-driven robot · Offline mesh IK");
    expect(home).toContain("G2 articulated robot · Offline mesh engine");
    expect(ui).toContain('mode:"mesh"');
    expect(ui).toContain("buildDotMeshG4Demo(");
    expect(ui).toContain("layoutDotMeshSafeStage(");
    expect(geometry).toContain('case "gear-ring"');
    expect(geometry).toContain('case "arc-ribbon"');
    expect(compiler).toContain("compileDotHybridMeshScene(");
    expect(compiler).toContain("DOT G4 gear pitch centers do not match");
    for(const code of [ui,geometry,compiler,fixtures]){
      expect(code).not.toContain("fetch(");
      expect(code).not.toContain("Math.random(");
    }
  });
});
