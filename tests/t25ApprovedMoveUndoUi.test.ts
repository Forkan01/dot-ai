import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentApprovedMoveUndo from "@/components/StudentApprovedMoveUndo";
import StudentExplore from "@/components/StudentExplore";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject } from "@/lib/visualObjects";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import { createStudentVisualFollowUpProposal } from "@/lib/studentVisualFollowUpProposal";
import { approveStudentVisualMoveProposal } from "@/lib/studentVisualMoveApproval";
import { createStudentApprovedMoveUndoReceipt } from "@/lib/studentApprovedMoveUndo";

const read = (p:string) => readFileSync(resolve(process.cwd(),p),"utf8");
const undoUi = read("components/StudentApprovedMoveUndo.tsx");
const exploreSource = read("components/StudentExplore.tsx");
const canvasSource = read("components/SolarSystemCanvas.tsx");
const b2Source = read("components/StudentVisualFollowUpProposal.tsx");
const b3Source = read("components/StudentVisualMoveApproval.tsx");
const prepare = () => {
  const objects=createSolarSystemPreview(800,600).scene.objects;
  const selected=objects.find(o=>o.id==="earth")!;
  const before=createStudentSceneFollowUpContext(objects,"earth",{
    id:"earth",label:"Earth",x:selected.position.x,
    y:selected.position.y,scale:selected.scale,
    rotationDegrees:selected.rotation*(180/Math.PI),
  });
  const proposal=createStudentVisualFollowUpProposal(before,"Center selected");
  const approval=approveStudentVisualMoveProposal(proposal,before,true);
  const updated=objects.map(o=>o.id==="earth"
    ? createVisualObject({...o,position:{x:0.5,y:0.5}}):o);
  const after=createStudentSceneFollowUpContext(updated,"earth",{
    id:"earth",label:"Earth",x:0.5,y:0.5,scale:selected.scale,
    rotationDegrees:selected.rotation*(180/Math.PI),
  });
  const receipt=createStudentApprovedMoveUndoReceipt(approval,before,after);
  return {before,after,receipt};
};
const props=()=> {
  const {after,receipt}=prepare();
  return {context:after,receipt,onUndo:vi.fn(),feedback:"",pending:false};
};
const html=()=>renderToStaticMarkup(createElement(StudentApprovedMoveUndo,props()));

describe("T25-B4 RED — one-step Undo UI and authoritative DOT canvas",()=>{
  it("provides one independently labeled Undo control region",()=>{
    expect(html()).toContain('aria-label="Undo last approved move"');
  });

  it("shows one native Undo last approved move button for a valid receipt",()=>{
    const output=html();
    expect(output).toContain('aria-label="Undo last approved move action"');
    expect(output).toContain("Undo last approved move");
    expect(output).toContain('type="button"');
  });

  it("shows the selected object and the actual original coordinates",()=>{
    const output=html();
    expect(output).toContain("Earth");
    expect(output).toContain("0.720");
    expect(output).toContain("0.530");
  });

  it("does not offer Undo before any successful Apply has created a receipt",()=>{
    const p=props();
    const output=renderToStaticMarkup(createElement(StudentApprovedMoveUndo,{
      ...p,receipt:null,
    }));
    expect(output).not.toContain('aria-label="Undo last approved move action"');
  });

  it("withdraws Undo if the scene changed after a successful Apply",()=>{
    const p=props();
    const {before}=prepare();
    const output=renderToStaticMarkup(createElement(StudentApprovedMoveUndo,{
      ...p,context:before,
    }));
    expect(output).not.toContain('aria-label="Undo last approved move action"');
    expect(output).toMatch(/undo unavailable|scene changed/i);
  });

  it("has live status and keyboard-visible focus rather than a timed toast",()=>{
    const output=html();
    expect(output).toContain('role="status"');
    expect(output).toContain('aria-live="polite"');
    expect(output).toContain("focus-visible:");
  });

  it("invokes the parent Undo only through a real user click",()=>{
    expect(undoUi).toContain("onClick=");
    expect(undoUi).toContain("onUndo(");
    expect(undoUi).toContain("isStudentApprovedMoveUndoAvailable(");
  });

  it("does not apply scene changes, call fetch, or persist from the Undo component",()=>{
    expect(undoUi).not.toContain("setPreviewObjectProperties(");
    expect(undoUi).not.toContain("fetch(");
    expect(undoUi).not.toContain("localStorage");
    expect(undoUi).not.toContain("setSceneCommand(");
  });

  it("preserves the B2 preview-only UI and separate explicit B3 approval",()=>{
    expect(b2Source).not.toContain("setSceneCommand(");
    expect(b2Source).not.toContain('aria-label="Apply previewed change"');
    expect(b3Source).toContain('aria-label="Apply previewed change"');
    expect(b3Source).toContain('aria-label="Discard visual change proposal"');
  });

  it("wires Undo after B3 approval in the original Explore inspector",()=>{
    // Match a JSX tag followed by a context prop, not the earlier
    // TypeScript generic useState<StudentApprovedMoveUndoReceipt | null>.
    // Use whitespace-safe regex so LF, CRLF and format changes all work.
    expect(exploreSource).toMatch(/<StudentApprovedMoveUndo\s+context=\{followUpContext\}/);
    expect(exploreSource).toContain("followUpContext");
    expect(exploreSource.search(/<StudentApprovedMoveUndo\s+context=/))
      .toBeGreaterThan(exploreSource.search(/<StudentVisualMoveApproval\s+context=/));
    expect(exploreSource).toContain("undoApprovedMoveCommand=");
  });

  it("captures an undo receipt only after successful live B3 canvas apply",()=>{
    expect(canvasSource).toContain("createStudentApprovedMoveUndoReceipt(");
    expect(canvasSource).toContain("onApprovedMoveUndoReceipt?.(");
    expect(canvasSource).toContain("createStudentSceneFollowUpContext(");
    expect(canvasSource).toContain("getPreviewObjectProperties(");
  });

  it("revalidates Undo using internal live refs and actual canvas scene",()=>{
    expect(canvasSource).toContain("undoApprovedMoveCommand");
    expect(canvasSource).toContain("previewRef.current");
    expect(canvasSource).toContain("selectedObjectRef.current");
    expect(canvasSource).toContain("validateStudentApprovedMoveUndoReceipt(");
  });

  it("uses a dedicated monotonic revision to prevent duplicate Undo",()=>{
    expect(canvasSource).toContain("lastUndoApprovedMoveRevisionRef");
    expect(canvasSource).toContain("undoApprovedMoveCommand.revision");
  });

  it("uses the existing T14 particle edit path and publishes real completed status",()=>{
    expect(canvasSource).toContain("setPreviewObjectProperties(");
    expect(canvasSource).toContain("beginDotTransition(");
    expect(canvasSource).toContain("retainEditorCounters(");
    expect(canvasSource).toContain("onSceneChange?.(");
    expect(canvasSource).toContain("onPropertiesChange?.(");
    expect(canvasSource).toContain("onApprovedMoveUndoStatus");
  });

  it("preserves exactly one Explore canvas, B1/B2/B3 and original student navigation",()=>{
    const rendered=renderToStaticMarkup(createElement(ExplorePage));
    expect((rendered.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(rendered).toContain('aria-label="Object inspector"');
    expect(rendered).toContain('aria-label="Ask about selected object"');
    expect(rendered).toContain('aria-label="Preview a visual change"');
    expect(rendered).toContain('aria-label="Pan mode"');
  });

  it("never adds an Undo panel to Infographic or Studio engineering editor",()=>{
    const a=renderToStaticMarkup(createElement(InfographicPage));
    const b=renderToStaticMarkup(createElement(StudioPage));
    expect(a).not.toContain('aria-label="Undo last approved move"');
    expect(b).not.toContain('aria-label="Undo last approved move"');
    expect(b).toContain("Shape Morph Demo");
  });

  it("does not start a provider request or mutate anything during SSR",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(html()).toBe(html());
      renderToStaticMarkup(createElement(StudentExplore));
      expect(spy).not.toHaveBeenCalled();
      expect((canvasSource.match(/<canvas\b/g)||[])).toHaveLength(1);
    }finally{spy.mockRestore();}
  });
});
