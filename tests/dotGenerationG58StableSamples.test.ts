import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect,vi} from "vitest";
import DotMeshHome from "../components/DotMeshHome";
import {
  DOT_HOME_SAMPLE_QUESTIONS,resolveDotGenerationRoute,
  type DotGenerationMode,
} from "../lib/dotGenerationMode";
import {DOT_MESH_HOME_EXAMPLES} from "../lib/dotMeshHomeRouting";
import {DOT_GENERAL_OFFLINE_FAMILIES} from "../lib/dotMeshGeneralOffline";
import {DOT_PARTICLE_EXAMPLES} from "../lib/dotGenerationMode";

const source=(file:string)=>
  readFileSync(resolve(process.cwd(),file),"utf8");

describe("DOT G5.8 — search box does not jump when switching generation modes",()=>{
  it("shows ONE deduplicated list with every particle and mesh sample",()=>{
    const questions=DOT_HOME_SAMPLE_QUESTIONS.map(item=>item.question);
    expect(questions.length).toBe(8);
    expect(new Set(questions).size).toBe(questions.length);
    for(const item of DOT_PARTICLE_EXAMPLES){
      expect(questions).toContain(item.question);
    }
    for(const item of DOT_MESH_HOME_EXAMPLES){
      expect(questions).toContain(item.question);
    }
    for(const item of DOT_GENERAL_OFFLINE_FAMILIES){
      expect(questions).toContain(item.prompt);
    }
    expect(questions.filter(item=>item==="How does photosynthesis work?"))
      .toHaveLength(1);
  });

  it("the same sample always routes through the selected engine",()=>{
    for(const item of DOT_HOME_SAMPLE_QUESTIONS){
      for(const mode of ["particles","mesh"] as DotGenerationMode[]){
        const route=resolveDotGenerationRoute(item.question,mode);
        if(mode==="particles"){
          expect(route).toEqual({kind:"particles",question:item.question});
        }else{
          expect(["mesh-mechanism","mesh-general"]).toContain(route.kind);
        }
      }
    }
    expect(resolveDotGenerationRoute(
      "How does pulling a cable lift a weight?","mesh",
    )).toEqual({kind:"mesh-mechanism",topic:"pulley"});
    expect(resolveDotGenerationRoute(
      "How does pulling a cable lift a weight?","particles",
    )).toEqual({
      kind:"particles",question:"How does pulling a cable lift a weight?",
    });
  });

  it("SSR sample row is one fixed-height horizontal series, not wrapping lines",()=>{
    const html=renderToStaticMarkup(createElement(DotMeshHome));
    expect(html).toContain('data-dot-generation-selection="mesh"');
    const start=html.indexOf('data-dot-samples-rail="single-row"');
    expect(start).toBeGreaterThan(0);
    const rail=html.slice(start);
    expect(rail).toContain("h-12");
    expect(rail).toContain("overflow-x-auto");
    expect(rail).toContain("overflow-y-hidden");
    expect(rail).toContain("flex-nowrap");
    expect(rail).toContain("shrink-0 whitespace-nowrap");
    expect(rail).not.toContain("flex-wrap justify-center");
    expect((rail.match(/<button /g)||[]).toHaveLength(8);
    for(const item of DOT_HOME_SAMPLE_QUESTIONS){
      expect(rail).toContain(item.label.replace(/&/g,"&amp;"));
    }
  });

  it("both the Options menu and the row use the same mode-aware action",()=>{
    const home=source("components/DotMeshHome.tsx");
    const railStart=home.indexOf('data-dot-samples-rail="single-row"');
    const rail=home.slice(railStart,home.indexOf("</main>",railStart));
    expect(home).toContain("launchQuestion(prompt)");
    expect(home).toContain("resolveDotGenerationRoute(input,generationMode)");
    expect(home).toContain("Sample questions ·");
    expect(home.match(/DOT_HOME_SAMPLE_QUESTIONS\.map\(item=>\(/g))
      .toHaveLength(2);
    expect(home.match(/onClick=\{\(\)=>launchQuestion\(item\.question\)\}/g))
      .toHaveLength(2);
    expect(rail).toContain("DOT_HOME_SAMPLE_QUESTIONS.map");
    expect(rail).not.toContain('generationMode==="particles"');
    expect(rail).not.toContain('generationMode==="mesh"');
  });

  it("the text inside the search box stays the same height in both modes",()=>{
    const home=source("components/DotMeshHome.tsx");
    expect(home).toContain(
      "Sample questions use the selected engine · Gemini only runs with your approval",
    );
    expect(home).not.toContain("Seven authored topics · Open-topic mesh planner");
    expect(home).not.toContain("Original particle answers · Explicit consent");
    expect(home).toContain('name="generation-engine"');
    // Only the radio state and optional placeholder text depend on mode;
    // the footer below the form never changes its number of rows.
    expect(home).toContain('h-12 w-full max-w-[760px] overflow-x-auto');
    expect(home).toContain("flex-nowrap items-center gap-2");
  });

  it("switching engines, rendering homepage or listing sample prompts never costs tokens",()=>{
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    try{
      renderToStaticMarkup(createElement(DotMeshHome));
      for(const item of DOT_HOME_SAMPLE_QUESTIONS){
        resolveDotGenerationRoute(item.question,"particles");
        resolveDotGenerationRoute(item.question,"mesh");
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    }finally{
      fetchSpy.mockRestore();
    }
  });
});
