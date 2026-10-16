import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentVisualFollowUpProposal from "@/components/StudentVisualFollowUpProposal";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import StudentExplore from "@/components/StudentExplore";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";

const previewSource=readFileSync(
  resolve(process.cwd(),"components/StudentVisualFollowUpProposal.tsx"),"utf8"
);
const exploreSource=readFileSync(resolve(process.cwd(),"components/StudentExplore.tsx"),"utf8");

const live={
  id:"earth",label:"Earth",x:0.56,y:0.3,scale:0.3,rotationDegrees:24,
};
const context=()=>createStudentSceneFollowUpContext(
  createSolarSystemPreview(800,600).scene.objects,"earth",live
);
const markup=()=>renderToStaticMarkup(createElement(StudentVisualFollowUpProposal,{
  context:context(),
}));

describe("T25-B2 RED — read-only visible before/after proposal in Explore",()=>{
  it("renders a labeled preview region instead of an opaque hidden command",()=>{
    expect(markup()).toContain('aria-label="Preview a visual change"');
  });

  it("offers a native labeled text field and a user-initiated submit action",()=>{
    const html=markup();
    expect(html).toContain("<form");
    expect(html).toContain('aria-label="Visual change instruction"');
    expect(html).toContain('type="submit"');
    expect(html).toContain("Preview change");
  });

  it("limits submitted instructions to 200 characters",()=>{
    expect(markup()).toContain('maxLength="200"');
  });

  it("shows simple suggested commands rather than arbitrary-edit promise",()=>{
    const html=markup();
    expect(html).toContain("Center selected");
    expect(html).toContain("Move selected right");
    expect(html).toContain('type="button"');
  });

  it("warns clearly that the preview does not apply changes",()=>{
    const html=markup();
    expect(html).toMatch(/preview only/i);
    expect(html).toMatch(/no scene changes applied/i);
  });

  it("provides an accessible live result without asserting immediate changes",()=>{
    const html=markup();
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="status"');
  });

  it("never displays an Apply or scene mutation control",()=>{
    const html=markup();
    expect(html).not.toContain('aria-label="Apply scene change"');
    expect(html).not.toContain('type="file"');
    expect(previewSource).not.toContain("setSceneCommand(");
    expect(previewSource).not.toContain("fetch(");
  });

  it("calls only pure proposal and canonical stale-detection logic",()=>{
    expect(previewSource).toContain("createStudentVisualFollowUpProposal(");
    expect(previewSource).toContain("isStudentVisualFollowUpProposalCurrent(");
  });

  it("renders accessible before/after current proposed positions as definitions",()=>{
    expect(previewSource).toContain("<dl");
    expect(previewSource).toContain("<dt");
    expect(previewSource).toContain("<dd");
    expect(previewSource).toContain("plan.from");
    expect(previewSource).toContain("plan.to");
  });

  it("preserves keyboard focus on native controls",()=>{
    expect(markup()).toContain("focus-visible:");
  });

  it("is wired once to real Explore follow-up context, after existing question panel",()=>{
    expect(exploreSource).toContain("<StudentVisualFollowUpProposal");
    expect(exploreSource).toContain("context={followUpContext}");
    expect(exploreSource.indexOf("<StudentSceneFollowUp")).toBeLessThan(
      exploreSource.indexOf("<StudentVisualFollowUpProposal")
    );
  });

  it("keeps one original real Explore canvas and the original selection/camera UI",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(html).toContain('aria-label="Pan mode"');
    expect(html).toContain('aria-label="Object inspector"');
    expect(html).toContain('aria-label="Ask about selected object"');
  });

  it("does not change the student Infographic or existing Engine Lab routes",()=>{
    const studio=renderToStaticMarkup(createElement(StudioPage));
    const infographic=renderToStaticMarkup(createElement(InfographicPage));
    expect(infographic).not.toContain('aria-label="Preview a visual change"');
    expect(studio).not.toContain('aria-label="Preview a visual change"');
    expect(studio).toContain("Shape Morph Demo");
  });

  it("never makes network calls during source scene render",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(markup()).toBe(markup());
      renderToStaticMarkup(createElement(StudentExplore));
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
