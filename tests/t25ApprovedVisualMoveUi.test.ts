import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentVisualMoveApproval from "@/components/StudentVisualMoveApproval";
import StudentVisualFollowUpProposal from "@/components/StudentVisualFollowUpProposal";
import StudentExplore from "@/components/StudentExplore";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import { createStudentVisualFollowUpProposal } from "@/lib/studentVisualFollowUpProposal";

const path = (name:string) => readFileSync(resolve(process.cwd(),name),"utf8");
const approvalSource=path("components/StudentVisualMoveApproval.tsx");
const exploreSource=path("components/StudentExplore.tsx");
const previewSource=path("components/StudentVisualFollowUpProposal.tsx");
const canvasSource=path("components/SolarSystemCanvas.tsx");
const context=()=>createStudentSceneFollowUpContext(
  createSolarSystemPreview(800,600).scene.objects,"earth",
  {id:"earth",label:"Earth",x:0.56,y:0.3,scale:0.3,rotationDegrees:24}
);
const approvedProps=()=>{
  const c=context();
  return {
    context:c,
    proposal:createStudentVisualFollowUpProposal(c,"Center selected"),
    onApply:vi.fn(),
    onDiscard:vi.fn(),
    feedback:"",
  };
};
const approvalMarkup=()=>renderToStaticMarkup(
  createElement(StudentVisualMoveApproval,approvedProps())
);

describe("T25-B3 RED — separate explicit apply UI and protected canvas integration",()=>{
  it("shows a separately labeled visual-change approval region",()=>{
    expect(approvalMarkup()).toContain('aria-label="Approve a visual change"');
  });

  it("has an explicit Apply button for a currently validated proposal",()=>{
    const html=approvalMarkup();
    expect(html).toContain('aria-label="Apply previewed change"');
    expect(html).toContain('type="button"');
    expect(html).toContain("Apply previewed change");
  });

  it("offers an equally explicit Discard proposal control",()=>{
    const html=approvalMarkup();
    expect(html).toContain('aria-label="Discard visual change proposal"');
    expect(html).toContain("Discard proposal");
  });

  it("shows the verified source and proposed positions before approval",()=>{
    const html=approvalMarkup();
    expect(html).toContain("0.560");
    expect(html).toContain("0.300");
    expect(html).toContain("0.500");
    expect(html).toContain("Earth");
  });

  it("provides polite feedback without claiming success during initial render",()=>{
    const html=approvalMarkup();
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toMatch(/successfully applied|applied to canvas/i);
  });

  it("never allows Apply if no valid preview exists",()=>{
    const p=approvedProps();
    const html=renderToStaticMarkup(createElement(StudentVisualMoveApproval,{
      ...p,proposal:null,
    }));
    expect(html).not.toContain('aria-label="Apply previewed change"');
  });

  it("does not offer Apply on a stale selected object preview",()=>{
    const p=approvedProps();
    const stale=createStudentSceneFollowUpContext(
      createSolarSystemPreview(800,600).scene.objects,
      "earth",{id:"earth",label:"Earth",x:0.7,y:0.3,scale:0.3,rotationDegrees:24}
    );
    const html=renderToStaticMarkup(createElement(StudentVisualMoveApproval,{
      ...p,context:stale,
    }));
    expect(html).not.toContain('aria-label="Apply previewed change"');
    expect(html).toMatch(/preview again|scene changed/i);
  });

  it("only a real user click may invoke the approval gate and parent handler",()=>{
    expect(approvalSource).toContain("approveStudentVisualMoveProposal(");
    expect(approvalSource).toContain("onApply(");
    expect(approvalSource).toContain("onClick=");
  });

  it("preserves original B2 preview-only component without embedding an Apply control",()=>{
    const p=context();
    const html=renderToStaticMarkup(createElement(StudentVisualFollowUpProposal,{
      context:p,
    }));
    expect(html).toMatch(/preview only/i);
    expect(html).not.toContain('aria-label="Apply previewed change"');
    expect(previewSource).not.toContain("setSceneCommand(");
    expect(previewSource).not.toContain("fetch(");
  });

  it("lets B2 optionally report a valid preview to the parent without editing",()=>{
    expect(previewSource).toContain("onProposalChange");
    expect(previewSource).not.toContain("<StudentVisualMoveApproval");
  });

  it("wires B3 approval after B2 preview using the real Explore context",()=>{
    expect(exploreSource).toContain("<StudentVisualMoveApproval");
    expect(exploreSource).toContain("followUpContext");
    expect(exploreSource.indexOf("<StudentVisualFollowUpProposal")).toBeLessThan(
      exploreSource.indexOf("<StudentVisualMoveApproval")
    );
    expect(exploreSource).toContain("approvedVisualMoveCommand=");
  });

  it("canvas rebuilds the context from live internal refs, not published parent UI",()=>{
    expect(canvasSource).toContain("approvedVisualMoveCommand");
    expect(canvasSource).toContain("previewRef.current");
    expect(canvasSource).toContain("selectedObjectRef.current");
    expect(canvasSource).toContain("createStudentSceneFollowUpContext(");
    expect(canvasSource).toContain("validateStudentApprovedVisualMove(");
  });

  it("canvas applies through the old T14 property mutation and publishes actual result",()=>{
    expect(canvasSource).toContain("setPreviewObjectProperties(");
    expect(canvasSource).toContain("retainEditorCounters(");
    expect(canvasSource).toContain("beginDotTransition(");
    expect(canvasSource).toContain("onSceneChange?.(");
    expect(canvasSource).toContain("onPropertiesChange?.(");
    expect(canvasSource).toContain("onApprovedVisualMoveStatus");
  });

  it("canvas protects the same approval revision from duplicate React effects",()=>{
    expect(canvasSource).toContain("lastApprovedVisualMoveRevisionRef");
    expect(canvasSource).toContain("approvedVisualMoveCommand.revision");
  });

  it("retains a single real Explore canvas plus B1, B2, Infographic and Studio",()=>{
    const explore=renderToStaticMarkup(createElement(ExplorePage));
    const infographic=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect(explore.match(/<canvas\b/g)).toHaveLength(1);
    expect(explore).toContain('aria-label="Ask about selected object"');
    expect(explore).toContain('aria-label="Preview a visual change"');
    expect(infographic).not.toContain('aria-label="Approve a visual change"');
    expect(studio).toContain("Shape Morph Demo");
    expect(studio).not.toContain('aria-label="Approve a visual change"');
  });

  it("does not issue any model request on SSR or introduce a second canvas/RAF",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const html=renderToStaticMarkup(createElement(StudentExplore));
      expect(html).toContain('aria-label="Object inspector"');
      expect(approvalMarkup()).toBe(approvalMarkup());
      expect(spy).not.toHaveBeenCalled();
      expect((canvasSource.match(/<canvas\b/g)||[])).toHaveLength(1);
    }finally{spy.mockRestore();}
  });
});
