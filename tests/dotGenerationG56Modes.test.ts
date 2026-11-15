import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,expect,it,vi} from "vitest";
import DotMeshHome from "../components/DotMeshHome";
import DotParticleGenerationSession from "../components/DotParticleGenerationSession";
import {
  DOT_GENERATION_OPTIONS,DOT_PARTICLE_EXAMPLES,
  resolveDotGenerationRoute,type DotGenerationMode,
} from "../lib/dotGenerationMode";
import {
  dotAliveAnimationAiReady,requestDotAliveAnimatedAnswer,
} from "../lib/dotAliveAnimationClient";
import {resolveOfflineDotAnimatedAnswer} from "../lib/dotAnimatedAnswerFixtures";
import {BICYCLE_RIM_BRAKES_OFFLINE_DEMO} from "../lib/dotBicycleBrakesOfflineDemo";
const read=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("DOT G5.6 — explicit DOT Particles / Mesh generation selection",()=>{
  it("presents two and only two engine choices, with mesh as the default",()=>{
    expect(DOT_GENERATION_OPTIONS.map(x=>x.mode))
      .toEqual(["particles","mesh"]);
    expect(DOT_PARTICLE_EXAMPLES).toHaveLength(2);
    const html=renderToStaticMarkup(createElement(DotMeshHome));
    expect(html).toContain('aria-label="Choose a generation engine"');
    expect(html).toContain('name="generation-engine"');
    expect(html).toContain('value="particles"');
    expect(html).toContain('value="mesh"');
    expect(html).toContain("DOT Particles");
    expect(html).toContain("DOT Mesh");
    expect(html).toContain('data-dot-generation-selection="mesh"');
    expect(html).toContain('data-dot-home-mesh-only="true"');
    expect((html.match(/name="generation-engine"/g)??[])).toHaveLength(2);
    expect(html).toContain('data-dot-legacy-fallback="disabled"');
  });

  it("keeps sample chips in one horizontally scrollable row without mode layout shift",()=>{
    const home=read("components/DotMeshHome.tsx");
    const html=renderToStaticMarkup(createElement(DotMeshHome));
    expect(html).toContain('aria-label="Available mesh topics"');
    expect(html).toContain("overflow-x-auto");
    expect(html).toContain("flex w-max min-w-full flex-nowrap");
    expect(home).not.toContain("flex-wrap justify-center gap-2");
    expect(home).toContain('aria-hidden={generationMode!=="particles"}');
    expect(home).toContain('aria-hidden={generationMode!=="mesh"}');
    expect(html).toContain("Connected gears");
    expect(html).toContain("Lifting pulley");
  });

  it("routes the SAME query to the explicitly selected engine, never a fallback",()=>{
    const q="How does photosynthesis work?";
    expect(resolveDotGenerationRoute(q,"particles"))
      .toEqual({kind:"particles",question:q});
    expect(resolveDotGenerationRoute(q,"mesh"))
      .toEqual({kind:"mesh-general",question:q});
    expect(resolveDotGenerationRoute(
      "How does a pulley lift a weight?","particles",
    )).toEqual({
      kind:"particles",question:"How does a pulley lift a weight?",
    });
    expect(resolveDotGenerationRoute(
      "How does a pulley lift a weight?","mesh",
    )).toEqual({kind:"mesh-mechanism",topic:"pulley"});
    expect(resolveDotGenerationRoute(
      "How do neural networks learn?","particles",
    )).toEqual({
      kind:"particles",question:"How do neural networks learn?",
    });
    expect(resolveDotGenerationRoute(
      "How do neural networks learn?","mesh",
    )).toEqual({
      kind:"mesh-general",question:"How do neural networks learn?",
    });
  });

  it("rejects unsupported engine identifiers or dangerous/empty queries",()=>{
    expect(()=>resolveDotGenerationRoute(
      "How do gears work?","particle" as DotGenerationMode,
    )).toThrow("Unknown DOT generation engine");
    for(const q of [
      ""," ","a"," <script>alert(1)</script> ",
      "How do gears work?\u0000","a".repeat(121),
    ]){
      expect(()=>resolveDotGenerationRoute(q,"particles")).toThrow();
      expect(()=>resolveDotGenerationRoute(q,"mesh")).toThrow();
    }
  });

  it("restores the REAL historical particle renderer for authored offline content",()=>{
    const html=renderToStaticMarkup(createElement(
      DotParticleGenerationSession,{
        question:"How does photosynthesis work?",onClose:()=>{},
      },
    ));
    expect(html).toContain('data-dot-generation-mode="particles"');
    expect(html).toContain('data-dot-particle-renderer="original"');
    expect(html).toContain("DOT particle animation of How does photosynthesis work?");
    expect(html).toContain('data-dot-animated-answer=');
    expect(html).toContain("Generate a new DOT particle answer with Gemini");
    expect(html).not.toContain('data-dot-general-mesh="true"');
    expect(resolveOfflineDotAnimatedAnswer("How does photosynthesis work?"))
      .not.toBeNull();
    expect(BICYCLE_RIM_BRAKES_OFFLINE_DEMO.objects.length)
      .toBeGreaterThan(3);
  });

  it("does not fabricate particle art for unrecognized questions",()=>{
    const q="How do neural networks learn?";
    const html=renderToStaticMarkup(createElement(
      DotParticleGenerationSession,{question:q,onClose:()=>{}},
    ));
    expect(html).toContain('aria-label="DOT particle generation workspace"');
    expect(html).toContain(q);
    expect(html).toContain("This question needs a DOT particle-animation proposal.");
    expect(html).toContain("Generate using DOT Particles");
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('data-dot-animated-answer=');
  });

  it("uses entirely distinct client API paths and plan validators",()=>{
    const particle=read("components/DotParticleGenerationSession.tsx");
    const particleClient=read("lib/dotAliveAnimationClient.ts");
    const particleRenderer=read("components/DotAnimatedAnswerSession.tsx");
    const mesh=read("components/DotMeshGeneralSession.tsx");
    const meshClient=read("lib/dotMeshGeneralClient.ts");
    const main=read("components/DotMeshHome.tsx");
    expect(main).toContain("resolveDotGenerationRoute(input,generationMode)");
    expect(main).toContain("openParticle(route.question)");
    expect(main).toContain("openGeneral(route.question)");
    expect(main).toContain("open(route.topic)");
    expect(main).toContain("<DotParticleGenerationSession");
    expect(main).toContain("<DotMeshGeneralSession");
    expect(main).toContain('<DotMeshG51Session variant="main"');
    expect(particle).toContain("requestDotAliveAnimatedAnswer(question)");
    expect(particle).toContain("dotAliveAnimationAiReady()");
    expect(particle).not.toContain("requestDotMeshGeneral");
    expect(particleClient).toContain('const ENDPOINT = "/api/ai/alive/animate"');
    expect(particleRenderer).toContain('from "@/lib/dotEngine"');
    expect(particleRenderer).toContain("createDots(");
    expect(mesh).toContain("requestDotMeshGeneral(question)");
    expect(mesh).not.toContain("requestDotAliveAnimatedAnswer");
    expect(meshClient).toContain('const ENDPOINT="/api/ai/mesh/general"');
    expect(mesh).toContain('mode:"mesh"');
    expect(particle).not.toContain("renderDotHybridMeshScene");
    expect(main).not.toContain("fetch(");
  });

  it("requires a real click AND single-request cost consent for particle generation",()=>{
    const particle=read("components/DotParticleGenerationSession.tsx");
    expect(particle).toContain('readiness!=="ready"||!consented||requestRef.current');
    expect(particle).toContain("setConsented(false)");
    expect(particle).toContain("disabled={readiness!==");
    expect(particle).toContain("Generate DOT particle animation (1 request)");
    expect(particle).toContain("onClick={()=>{void generate();}}");
    expect(particle).not.toContain("useEffect(()=>{void generate()");
    const env=read("app/api/ai/alive/animate/route.ts");
    expect(env).toContain('DOT_PARTICLE_AI_LOCAL_ENABLED === "true"');
    expect(env).toContain('DOT_LEGACY_PARTICLE_API_ENABLED === "true"');
    expect(env).toContain('DOT_PARTICLE_GEMINI_MODEL');
    expect(env).toContain('DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED === "true"');
    expect(env).toContain('process.env.NODE_ENV === "development"');
    const meshEnv=read("app/api/ai/mesh/general/route.ts");
    expect(meshEnv).toContain('DOT_MESH_GENERAL_LOCAL_ENABLED==="true"');
  });

  it("particle readiness GET is free and POST stays on particle endpoint",async()=>{
    const calls:string[]=[];
    const readiness=await dotAliveAnimationAiReady(
      (async(url:RequestInfo|URL,init?:RequestInit)=>{
        calls.push(String(url)+" "+init?.method);
        return Response.json({enabled:true,mode:"dot-animated-answer"});
      }) as typeof fetch,
    );
    expect(readiness).toBe(true);
    expect(calls).toEqual(["/api/ai/alive/animate GET"]);
    const q="How do neural networks learn?";
    const pending:typeof fetch=(async(url:RequestInfo|URL,init?:RequestInit)=>{
      calls.push(String(url)+" "+init?.method);
      expect(JSON.parse(String(init?.body))).toEqual({topic:q});
      return Response.json({error:"cooldown"},{status:429});
    }) as typeof fetch;
    await expect(requestDotAliveAnimatedAnswer(q,pending))
      .rejects.toThrow("cooldown");
    expect(calls).toEqual([
      "/api/ai/alive/animate GET",
      "/api/ai/alive/animate POST",
    ]);
  });

  it("server-rendering the homepage/particle demo does not cause API charges",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      renderToStaticMarkup(createElement(DotMeshHome));
      renderToStaticMarkup(createElement(DotParticleGenerationSession,{
        question:"How does photosynthesis work?",onClose:()=>{},
      }));
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
