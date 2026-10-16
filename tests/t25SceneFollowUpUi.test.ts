import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentSceneFollowUp from "@/components/StudentSceneFollowUp";
import StudentExplore from "@/components/StudentExplore";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";

const source = readFileSync(resolve(process.cwd(),"components/StudentExplore.tsx"),"utf8");
const componentSource = readFileSync(resolve(process.cwd(),"components/StudentSceneFollowUp.tsx"),"utf8");
const objects = () => createSolarSystemPreview(800,600).scene.objects;
const props = {
  id:"earth",label:"Earth",x:0.56,y:0.30,scale:0.30,rotationDegrees:24,
};
const markup = () => renderToStaticMarkup(createElement(StudentSceneFollowUp,{
  context:createStudentSceneFollowUpContext(objects(),"earth",props),
}));

describe("T25-B1 RED — student-only accessible local follow-up controls",()=>{
  it("creates an accessible context-labeled follow-up region",()=>{
    expect(markup()).toContain('aria-label="Ask about selected object"');
  });

  it("provides an explicitly labeled native question input and form",()=>{
    const html=markup();
    expect(html).toContain("<form");
    expect(html).toContain('<input');
    expect(html).toContain('aria-label="Question about the selected object"');
  });

  it("provides a real, native explicit Ask button",()=>{
    const html=markup();
    expect(html).toContain('type="submit"');
    expect(html).toContain("Ask");
  });

  it("shows three supported scene-grounded suggested question buttons",()=>{
    const html=markup();
    expect(html).toContain("What is this object?");
    expect(html).toContain("Where is it?");
    expect(html).toContain("What should I notice?");
  });

  it("describes the limited offline capabilities instead of pretending to be arbitrary AI",()=>{
    const html=markup();
    expect(html).toMatch(/offline|local/i);
    expect(html).toMatch(/supported|scene|selected/i);
    expect(html).not.toContain("Ask anything");
  });

  it("offers a polite accessible status for returned information",()=>{
    const html=markup();
    expect(html).toContain('aria-live="polite"');
  });

  it("accepts no more than the configured 200-character bounded question",()=>{
    const html=markup();
    expect(html).toContain('maxLength="200"');
  });

  it("uses keyboard-native form/input/buttons with visible focus style",()=>{
    const html=markup();
    expect(html).toContain('type="button"');
    expect(html).toContain('type="submit"');
    expect(html).toContain("focus-visible:");
  });

  it("uses the actual context and supported answer resolver, with freshness check",()=>{
    expect(componentSource).toContain("answerStudentSceneFollowUp(");
    expect(componentSource).toContain("isStudentSceneFollowUpCurrent(");
    expect(componentSource).toContain("context");
  });

  it("keeps the output read-only and does not dispatch scene-edit commands",()=>{
    const html=markup();
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('aria-label="Approve AI plan"');
    expect(componentSource).not.toContain("setSceneCommand(");
    expect(componentSource).not.toContain("fetch(");
  });

  it("wires follow-up context to the existing real Explore inspector only",()=>{
    expect(source).toContain("createStudentSceneFollowUpContext");
    expect(source).toContain("<StudentSceneFollowUp");
    expect(source).toContain("selectedObjectId");
    expect(source).toContain("liveProperties");
  });

  it("preserves exactly one real DOT canvas on Explore route",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)??[])).toHaveLength(1);
    expect(html).toContain('aria-label="Object inspector"');
  });

  it("does not remove zoom/pan/move Earth/Understand/Properties from Explore",()=>{
    const html=renderToStaticMarkup(createElement(StudentExplore));
    for(const s of [
      'aria-label="Pan mode"','aria-label="Zoom in"',
      'aria-label="Move Earth"',"Understand","Properties",
    ]) expect(html).toContain(s);
  });

  it("does not show follow-ups in Infographic or engineering Studio",()=>{
    const infographic=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect(infographic).not.toContain('aria-label="Ask about selected object"');
    expect(studio).not.toContain('aria-label="Ask about selected object"');
    expect(studio).toContain("Shape Morph Demo");
  });

  it("does not make network calls or leak API keys during initial SSR",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(markup()).toBe(markup());
      expect(spy).not.toHaveBeenCalled();
      expect(markup()).not.toContain("OPENAI_API_KEY");
    }finally{spy.mockRestore();}
  });
});
