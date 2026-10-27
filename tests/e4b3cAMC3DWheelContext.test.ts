import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { c3dWheelContext } from "../lib/rimBrakeC3DWheelContext";
import { rimBrakeC3CEngaged, rimBrakeC3CReleased, inspectC3CPadRimContacts } from "../lib/rimBrakeC3CReference";
import { sampleReferenceDots } from "../lib/rimBrakeReference";
import { diagnoseVisualPlan } from "../lib/visualQualityDiagnostics";
import AmC3DWheelContextReview from "../components/AmC3DWheelContextReview";

const source=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");
const component="components/AmC3DWheelContextReview.tsx";
const page="app/am-c3d-preview/page.tsx";

describe("E4-B3C-AM-C3D read-only wheel context and separate contact teaching view",()=>{
  it("has recognizable named structure without committing to a single false viewpoint",()=>{
    const ids=c3dWheelContext.parts.map(p=>p.id);
    expect(ids).toEqual(["wheel-tire","wheel-rim","spokes","hub","fork","caliper","cable","lever"]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("contains independently owned full circular wheel/tire/rim contours",()=>{
    const tire=c3dWheelContext.parts.find(p=>p.id==="wheel-tire")!;
    const rim=c3dWheelContext.parts.find(p=>p.id==="wheel-rim")!;
    expect(tire.paths.find(p=>p.id==="tire-outer")?.points.length).toBeGreaterThan(100);
    expect(rim.paths).toHaveLength(2);
    expect(rim.paths.every(p=>p.points.length>100)).toBe(true);
  });
  it("contains hub-connected spokes, visible fork and mechanically separate caliper",()=>{
    expect(c3dWheelContext.parts.find(p=>p.id==="spokes")?.paths).toHaveLength(20);
    expect(c3dWheelContext.parts.find(p=>p.id==="hub")?.paths.length).toBeGreaterThan(1);
    expect(c3dWheelContext.parts.find(p=>p.id==="fork")?.paths.length).toBeGreaterThan(2);
    expect(c3dWheelContext.parts.find(p=>p.id==="caliper")?.paths.length).toBeGreaterThan(5);
  });
  it("passes existing C2 validity diagnostics without changing C2",()=>{
    expect(diagnoseVisualPlan(c3dWheelContext)).toEqual([]);
  });
  it("emits bounded, deterministic, owned DOT points at the mobile/overview spacing",()=>{
    const dots=sampleReferenceDots(c3dWheelContext,5.1);
    expect(dots).toEqual(sampleReferenceDots(c3dWheelContext,5.1));
    expect(dots.length).toBeGreaterThan(600);
    expect(dots.length).toBeLessThanOrEqual(c3dWheelContext.dotBudget!);
    expect(dots.every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)&&
      d.x>=0&&d.x<=720&&d.y>=0&&d.y<=480)).toBe(true);
    expect(new Set(dots.map(d=>d.partId)))
      .toEqual(new Set(c3dWheelContext.parts.map(p=>p.id)));
  });
  it("never samples a fabricated cross-part polyline",()=>{
    const dots=sampleReferenceDots(c3dWheelContext,5.1);
    const paths=new Set(c3dWheelContext.parts.flatMap(part=>part.paths.map(s=>part.id+"/"+s.id)));
    expect(dots.every(d=>paths.has(d.partId+"/"+d.pathId))).toBe(true);
  });
  it("keeps C3C released and engaged paths separately validated",()=>{
    expect(inspectC3CPadRimContacts(rimBrakeC3CEngaged).map(c=>c.horizontalGap)).toEqual([0,0]);
    expect(inspectC3CPadRimContacts(rimBrakeC3CReleased).map(c=>c.horizontalGap)).toEqual([12,12]);
  });
  it("renders two independent DOT diagrams, not remote images",()=>{
    const markup=renderToStaticMarkup(createElement(AmC3DWheelContextReview));
    expect((markup.match(/<svg\b/g)??[]).length).toBe(2);
    expect(markup).toContain("<circle");
    expect(markup).toContain("<polyline");
    expect(markup).not.toContain("<img");
  });
  it("begins without labels and explicitly avoids conflating the viewpoints",()=>{
    const markup=renderToStaticMarkup(createElement(AmC3DWheelContextReview));
    expect(markup).toContain("Reveal labeled parts");
    expect(markup).toContain("independently labeled perspectives");
    expect(markup).toContain("human visual approval");
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).not.toContain('aria-label="Select a named DOT part"');
  });
  it("provides keyboard-operable native buttons and responsive stacked comparison",()=>{
    const text=source(component);
    expect(text).toContain("xl:grid-cols-");
    expect(text).toContain("<button");
    expect(text).toContain('aria-label="Select a named DOT part"');
    expect(text).toContain("Pads released");
    expect(text).toContain("Pads engaged");
  });
  it("never invokes Gemini, network or persisted scene changes during rendering",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      renderToStaticMarkup(createElement(AmC3DWheelContextReview));
      expect(spy).not.toHaveBeenCalled();
    } finally {spy.mockRestore();}
    for(const file of [component,page,"lib/rimBrakeC3DWheelContext.ts"]) {
      const t=source(file);
      expect(t).not.toContain("fetch(");
      expect(t).not.toContain("localStorage");
      expect(t).not.toContain("LiveOnce");
      expect(t).not.toContain("process.env");
      expect(t).not.toContain("dangerouslySetInnerHTML");
    }
  });
  it("mounts only at dedicated offline C3D route",()=>{
    expect(source(page)).toContain("AmC3DWheelContextReview");
    expect(source(page)).toContain("Human visual QA pending");
    expect(source(page)).toContain("/am-c3c-preview");
  });
});
