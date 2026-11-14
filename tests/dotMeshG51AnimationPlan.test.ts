import {describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {
  buildDotMeshG51Demo,compileDotMeshG51Animation,
  sampleDotMeshG51Frame,DOT_MESH_G51_PLANS,
  DOT_MESH_G51_DURATION_MS,type DotMeshG51Plan,
} from "../lib/dotMeshG51Animation";
import {dotMeshG4Recipe} from "../lib/dotMeshG4Examples";
import {dotMeshRecipePose} from "../lib/dotMeshG4Recipes";
import {layoutDotMeshSafeStage} from "../lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "../lib/dotHybridMeshRenderer";
const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const topics=["gearbox","pulley","pipe-network"] as const;

describe("DOT Mesh G5.1 — offline animation planning & kinematics",()=>{
  it("compiles three distinct timed explanations without any provider request",()=>{
    for(const topic of topics){
      const demo=buildDotMeshG51Demo(topic);
      expect(demo.plan.topic).toBe(topic);
      expect(demo.plan.durationMs).toBe(DOT_MESH_G51_DURATION_MS);
      expect(demo.plan.beats.map(b=>b.id))
        .toEqual(["identify","actuate","explain","review"]);
      expect(demo.checkedFrames).toBeGreaterThan(55);
      expect(demo.geometry.scene.particleCount).toBe(0);
      expect(demo.geometry.scene.providerRequests).toBe(0);
      expect(demo.envelope.minX).toBeGreaterThanOrEqual(0);
      expect(demo.envelope.maxX).toBeLessThanOrEqual(480);
      expect(demo.envelope.minY).toBeGreaterThanOrEqual(0);
      expect(demo.envelope.maxY).toBeLessThanOrEqual(360);
      for(const time of [0,1500,5200,7700,9999]){
        const current=sampleDotMeshG51Frame(demo,time);
        expect(current.beat.caption.length).toBeGreaterThan(20);
        expect(current.scene.providerRequests).toBe(0);
        expect(current.scene.particleCount).toBe(0);
      }
    }
  });

  it("keeps gear angular velocity ratios consistent with actual tooth counts",()=>{
    const demo=buildDotMeshG51Demo("gearbox");
    const f=sampleDotMeshG51Frame(demo,3200);
    const rotations=["drive","idler","output"].map(id=>f.pose(id,3200).rotation);
    expect(rotations[0]).toBeGreaterThan(0);
    expect(rotations[1]).toBeLessThan(0);
    expect(rotations[2]).toBeGreaterThan(0);
    expect(rotations[0]*16+rotations[1]*24).toBeCloseTo(0,8);
    expect(rotations[1]*24+rotations[2]*12).toBeCloseTo(0,8);
    expect(rotations[0]).toBeCloseTo(
      dotMeshRecipePose(demo.recipe,"drive",3200,10_000).rotation,8,
    );
    expect(sampleDotMeshG51Frame(demo,0).scene.parts).toEqual(f.scene.parts);
  });

  it("animates a pulley with a genuinely remeshed cable and connected ends",()=>{
    const demo=buildDotMeshG51Demo("pulley");
    const rest=sampleDotMeshG51Frame(demo,0);
    const lifted=sampleDotMeshG51Frame(demo,6200);
    expect(lifted.metrics.handleDy).toBeCloseTo(24,8);
    expect(lifted.metrics.loadDy!).toBeLessThan(-20);
    expect(rest.metrics.handleDy).toBe(0);
    expect(rest.metrics.loadDy).toBeCloseTo(0,8);
    expect(lifted.pose("handle",6200).dy).toBeCloseTo(24,8);
    expect(lifted.pose("load",6200).dy).toBeCloseTo(lifted.metrics.loadDy!,8);
    const leftRest=rest.scene.parts.find(p=>p.id==="left-cable")!;
    const leftMoved=lifted.scene.parts.find(p=>p.id==="left-cable")!;
    const rightRest=rest.scene.parts.find(p=>p.id==="right-cable")!;
    const rightMoved=lifted.scene.parts.find(p=>p.id==="right-cable")!;
    expect(leftMoved.mesh).not.toEqual(leftRest.mesh);
    expect(rightMoved.mesh).not.toEqual(rightRest.mesh);
    expect(lifted.scene.parts.find(p=>p.id==="cable-arc")?.mesh)
      .toEqual(rest.scene.parts.find(p=>p.id==="cable-arc")?.mesh);
    expect(leftMoved.mesh.indices.length%3).toBe(0);
    expect(rightMoved.mesh.indices.length%3).toBe(0);
  });

  it("preserves total rope length at every sampled instant",()=>{
    const demo=buildDotMeshG51Demo("pulley");
    const initial=sampleDotMeshG51Frame(demo,0).metrics.totalCableLength!;
    for(let time=0;time<=10_000;time+=125){
      const f=sampleDotMeshG51Frame(demo,time);
      const m=f.metrics;
      expect(m.leftCableLength!+m.rightCableLength!).toBeCloseTo(initial,7);
      expect(m.totalCableLength).toBeCloseTo(initial,7);
      expect(m.handleDy!).toBeGreaterThanOrEqual(-1e-7);
      expect(m.handleDy!).toBeLessThanOrEqual(24+1e-7);
      expect(m.loadDy!).toBeLessThanOrEqual(1e-7);
      expect(m.loadDy!).toBeGreaterThan(-45);
    }
    const back=sampleDotMeshG51Frame(demo,9800);
    expect(back.metrics.handleDy).toBe(0);
    expect(back.metrics.loadDy).toBeCloseTo(0,7);
  });

  it("creates genuine traveling mesh arrows through pipe branches",()=>{
    const demo=buildDotMeshG51Demo("pipe-network");
    const idle=sampleDotMeshG51Frame(demo,500);
    const incoming=sampleDotMeshG51Frame(demo,3300);
    const split=sampleDotMeshG51Frame(demo,6400);
    expect(idle.metrics.arrowCenters).toEqual([]);
    expect(incoming.metrics.arrowCenters).toHaveLength(1);
    expect(split.metrics.arrowCenters).toHaveLength(2);
    expect(incoming.scene.parts.some(p=>p.id==="incoming-direction")).toBe(true);
    expect(split.scene.parts.some(p=>p.id==="upper-direction")).toBe(true);
    expect(split.scene.parts.some(p=>p.id==="lower-direction")).toBe(true);
    expect(split.scene.parts.filter(p=>p.id.endsWith("-direction"))
      .every(p=>p.mesh.indices.length>=3&&p.dots.length===0)).toBe(true);
    const a=incoming.metrics.arrowCenters![0];
    expect(a.y).toBeCloseTo(192,7);
    expect(a.x).toBeGreaterThan(91);
    expect(a.x).toBeLessThan(230);
    const [upper,lower]=split.metrics.arrowCenters!;
    expect(upper.y).toBeLessThan(192);
    expect(lower.y).toBeGreaterThan(192);
  });

  it("rejects unsafe plans and invented operations",()=>{
    const recipe=dotMeshG4Recipe("pulley");
    const plan=DOT_MESH_G51_PLANS.pulley;
    const tooMuch:DotMeshG51Plan={
      ...plan,operation:{...plan.operation,kind:"pulley-lift",distance:50},
    } as DotMeshG51Plan;
    expect(()=>compileDotMeshG51Animation(recipe,tooMuch))
      .toThrow("pulley operation");
    const missingPort={
      ...plan,operation:{...plan.operation,leftPort:"ghost"},
    } as unknown as DotMeshG51Plan;
    expect(()=>compileDotMeshG51Animation(recipe,missingPort))
      .toThrow("pulley operation");
    const unknown={
      ...plan,operation:{kind:"execute-javascript"},
    } as unknown as DotMeshG51Plan;
    expect(()=>compileDotMeshG51Animation(recipe,unknown))
      .toThrow("unexpected or missing");
    const injected={...plan,onRender:"eval('x')"};
    expect(()=>compileDotMeshG51Animation(recipe,injected))
      .toThrow("unexpected or missing");
    const badCaption:DotMeshG51Plan={
      ...plan,beats:plan.beats.map((b,i)=>i===1
        ?{...b,caption:"<script>new code</script>"}:b),
    };
    expect(()=>compileDotMeshG51Animation(recipe,badCaption))
      .toThrow("invalid timed explanation");
    expect(()=>compileDotMeshG51Animation(
      dotMeshG4Recipe("gearbox"),plan,
    )).toThrow("topic/version");
  });

  it("rejects nonfinite time and corrupted timing without rendering",()=>{
    const demo=buildDotMeshG51Demo("gearbox");
    for(const time of [-1,NaN,Infinity,10001]){
      expect(()=>sampleDotMeshG51Frame(demo,time))
        .toThrow("outside animation loop");
    }
    const corrupt:DotMeshG51Plan={
      ...demo.plan,beats:demo.plan.beats.map((beat,i)=>
        i===1?{...beat,startMs:1400}:beat),
    };
    expect(()=>compileDotMeshG51Animation(demo.recipe,corrupt))
      .toThrow("invalid timed explanation");
  });

  it("fits the complete moving geometry above the footer on desktop and mobile",()=>{
    for(const topic of topics){
      const {envelope}=buildDotMeshG51Demo(topic);
      for(const [width,height,footerTop] of [
        [1440,900,605],[390,800,510],[375,667,439],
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

  it("uses existing mesh-only indexed triangle renderer without particles",()=>{
    const demo=buildDotMeshG51Demo("pulley");
    const f=sampleDotMeshG51Frame(demo,6200);
    const fill=vi.fn(),arc=vi.fn();
    const ctx={
      save:vi.fn(),restore:vi.fn(),
      translate:vi.fn(),rotate:vi.fn(),
      beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),
      closePath:vi.fn(),fill,stroke:vi.fn(),arc,
      fillStyle:"",strokeStyle:"",globalAlpha:1,lineWidth:1,
    } as unknown as CanvasRenderingContext2D;
    renderDotHybridMeshScene(ctx,f.scene,{
      mode:"mesh",elapsedMs:6200,pose:f.pose,
    });
    expect(fill).toHaveBeenCalled();
    expect(arc).not.toHaveBeenCalled();
    expect(f.scene.particleCount).toBe(0);
  });

  it("keeps the paid G5 provider separate and labels G5.1 as offline",()=>{
    const home=read("components/DotAlivePreview.tsx");
    const ui=read("components/DotMeshG51Session.tsx");
    const runtime=read("lib/dotMeshG51Animation.ts");
    const g5=read("components/DotMeshG5Session.tsx");
    expect(home).toContain("G5.1 animated mechanisms · Offline mesh planner");
    expect(home).toContain("G5 Gemini mesh pilot · Opt-in local testing");
    expect(ui).toContain('mode:"mesh"');
    expect(ui).toContain("No Gemini calls");
    expect(ui).toContain("Explanation stages");
    expect(g5).toContain("Generate with Gemini (1 request)");
    expect(runtime).toContain("compileDotMeshG51Animation(");
    expect(runtime).toContain("rope length conservation");
    for(const code of [runtime,ui]){
      expect(code).not.toContain("fetch(");
      expect(code).not.toContain("Math.random(");
      expect(code).not.toContain("GEMINI_API_KEY");
    }
  });
});
