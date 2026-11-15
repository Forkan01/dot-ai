import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect,vi} from "vitest";
import RootPage from "../app/page";
import DotMeshHome from "../components/DotMeshHome";
import {
  DOT_MESH_HOME_EXAMPLES,resolveDotMeshHomeTopic,
} from "../lib/dotMeshHomeRouting";
import {buildDotMeshAliveScene} from "../lib/dotMeshAliveScene";
import {sampleDotMeshG51Frame,buildDotMeshG51Demo} from "../lib/dotMeshG51Animation";

const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("DOT G5.4 — main page runs mesh engine, legacy particle answers OFF",()=>{
  it("routes only the three explicitly verified mesh families",()=>{
    expect(DOT_MESH_HOME_EXAMPLES.map(x=>x.topic))
      .toEqual(["gearbox","pulley","pipe-network"]);
    const cases=[
      ["How do connected gears transmit rotation?","gearbox"],
      ["Why does a small gear turn faster?","gearbox"],
      ["How does a gearbox work?","gearbox"],
      ["How does pulling a pulley lift a weight?","pulley"],
      ["How does a block-and-tackle work?","pulley"],
      ["How does flow split through a branching pipe network?","pipe-network"],
      ["Can a pipe branch into two outlets?","pipe-network"],
    ] as const;
    for(const [question,expected] of cases){
      expect(resolveDotMeshHomeTopic(question)).toBe(expected);
    }
  });
  it("refuses unknown, ambiguous and unsafe topics instead of returning DOT particle answers",()=>{
    for(const text of [
      "Photosynthesis","How does Earth orbit the Sun?",
      "How does a bicycle rim brake work?",
      "How do a gear and pulley work together?",
      "Why does a pipe and a gear mesh?",
      "<script>pulley</script>","{gear}",
      "pulley\u0000","", " ".repeat(8),"gear".repeat(100),
    ]){
      expect(resolveDotMeshHomeTopic(text)).toBeNull();
    }
    expect(resolveDotMeshHomeTopic(" pulleys ")).toBe("pulley");
  });
  it("server-rendered main page has accessible engine choices and mesh default",()=>{
    const html=renderToStaticMarkup(createElement(DotMeshHome));
    expect(html).toContain('aria-label="DOT AI dual-engine generation homepage"');
    expect(html).toContain('data-dot-mesh-home="enabled"');
    expect(html).toContain('data-dot-legacy-fallback="disabled"');
    expect(html).toContain("What would you like to understand?");
    expect(html).toContain("Connected gears");
    expect(html).toContain("Lifting pulley");
    expect(html).toContain("Branching pipes");
    expect(html).toContain('name="learning-prompt"');
    expect(html).toContain('type="submit"');
    expect(html).toContain('data-dot-home-mesh-only="true"');
    expect(html).not.toContain("Watch the answer unfold in DOT particles");
    expect(html).not.toContain("Offline photosynthesis demo");
    expect(html).toContain("DOT Particles");
    expect(html).toContain("DOT Mesh");
    expect(html).toContain('name="generation-engine"');
    expect(html).toContain('data-dot-generation-selection="mesh"');
    expect(html).not.toContain('href="/explore');
  });
  it("the default root uses mesh-only home, preserving an explicit emergency fallback",()=>{
    const source=read("app/page.tsx");
    expect(source).toContain('process.env.DOT_MESH_HOME_ENABLED!=="false"');
    expect(source).toContain("<DotMeshHome/>");
    expect(source).toContain('DOT_MESH_HOME_ENABLED=false');
    expect(source).toContain("<DotAlivePreview mode=\"home\"/>");
    const root=renderToStaticMarkup(createElement(RootPage));
    // The test runner should use the mesh route, not historical StudentHome.
    expect(root).toContain("What would you like to understand?");
    expect(source.indexOf("<DotMeshHome/>"))
      .toBeLessThan(source.indexOf("<DotAlivePreview mode="));
  });
  it("retains the mesh-only G5.3 viewer for mesh mode without mixing particle clients",()=>{
    const home=read("components/DotMeshHome.tsx");
    expect(home).toContain("resolveDotGenerationRoute(input,generationMode)");
    expect(home).toContain('<DotMeshG51Session variant="main" initialTopic={topic}');
    expect(home).not.toContain("DotAnimatedAnswerSession");
    expect(home).not.toContain("DotAliveLearningSession");
    expect(home).not.toContain("DotAliveAnimationClient");
    expect(home).not.toContain("resolveOfflineDotAnimatedAnswer");
    expect(home).not.toContain("requestDotAliveAnimatedAnswer");
    expect(home).not.toContain("dotEngine");
    expect(home).not.toContain("fetch(");
    expect(home).toContain("openGeneral(route.question)");
    expect(home).toContain("openParticle(route.question)");
    expect(home).toContain("DotMeshGeneralSession");
    expect(home).not.toContain("requestDotAliveAnimatedAnswer");
  });
  it("the idle homepage uses true indexed mesh animation with zero DOT particles",()=>{
    const backdrop=read("components/DotMeshHomeBackdrop.tsx");
    expect(backdrop).toContain("buildDotMeshAliveScene");
    expect(backdrop).toContain('mode:"mesh"');
    expect(backdrop).toContain("const pose=mesh.pose");
    expect(backdrop).toContain('data-dot-home-mesh-only="true"');
    expect(backdrop).not.toContain("dotEngine");
    expect(backdrop).not.toContain("DotAliveCanvas");
    expect(backdrop).not.toContain("Math.random(");
    expect(backdrop).not.toContain("fetch(");
    const demo=buildDotMeshAliveScene();
    expect(demo.scene.particleCount).toBe(0);
    expect(demo.scene.providerRequests).toBe(0);
    expect(demo.scene.triangleCount).toBeGreaterThan(100);
  });
  it("the main viewer stays in mesh mode and inherits safe animation invariants",()=>{
    const viewer=read("components/DotMeshG51Session.tsx");
    expect(viewer).toContain('variant==="main"');
    expect(viewer).toContain('readonly variant?:"offline"|"gemini-pilot"|"unified-pilot"|"main";');
    expect(viewer).toContain('mode:"mesh"');
    expect(viewer).toContain("buildDotMeshG51Demo(initialTopic)");
    expect(viewer).toContain("dotMeshG53Readiness()");
    expect(viewer).toContain("requestDotMeshG53Experience(demo.plan.topic)");
    expect(viewer).not.toContain("DotAnimatedAnswerSession");
    const moving=sampleDotMeshG51Frame(buildDotMeshG51Demo("pulley"),6200);
    expect(moving.scene.particleCount).toBe(0);
    expect(moving.metrics.handleDy).toBeGreaterThan(0);
    expect(moving.metrics.loadDy).toBeLessThan(0);
    expect(moving.metrics.leftCableLength!+moving.metrics.rightCableLength!)
      .toBeCloseTo(moving.metrics.totalCableLength!,8);
  });
  it("disables legacy particle-generation API gates even if mesh API is configured",()=>{
    const staticRoute=read("app/api/ai/alive/route.ts");
    const animateRoute=read("app/api/ai/alive/animate/route.ts");
    const meshRoute=read("app/api/ai/mesh/experience/route.ts");
    expect(staticRoute).toContain('DOT_LEGACY_PARTICLE_API_ENABLED === "true"');
    expect(animateRoute).toContain('DOT_LEGACY_PARTICLE_API_ENABLED === "true"');
    expect(meshRoute).toContain('DOT_MESH_G53_LOCAL_ENABLED==="true"');
    expect(meshRoute).not.toContain("DOT_LEGACY_PARTICLE_API_ENABLED");
  });
  it("no API request happens while rendering the main page",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      renderToStaticMarkup(createElement(DotMeshHome));
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
