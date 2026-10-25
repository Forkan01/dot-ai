import { describe, it, expect } from "vitest";
import { diagnoseVisualPlan } from "../lib/visualQualityDiagnostics";
import { rimBrakeReference, sampleReferenceDots } from "../lib/rimBrakeReference";

describe("E4-B3C-AM-C3 offline rim-brake reference",()=>{
  it("has uniquely identifiable components",()=>{
    expect(new Set(rimBrakeReference.parts.map(p=>p.id)).size).toBe(6);
  });
  it("has no reference geometry diagnostics",()=>{
    expect(diagnoseVisualPlan(rimBrakeReference)).toEqual([]);
  });
  it("samples deterministic semantic DOT points",()=>{
    expect(sampleReferenceDots(rimBrakeReference)).toEqual(sampleReferenceDots(rimBrakeReference));
  });
  it("preserves ownership across independent contours",()=>{
    const dots=sampleReferenceDots(rimBrakeReference);
    expect(dots.length).toBeGreaterThan(150);
    expect(dots.every(d=>rimBrakeReference.parts.some(p=>p.id===d.partId&&p.paths.some(s=>s.id===d.pathId)))).toBe(true);
  });
  it("keeps dot coordinates in bounded canvas",()=>{
    expect(sampleReferenceDots(rimBrakeReference).every(p=>p.x>=0&&p.x<=480&&p.y>=0&&p.y<=340)).toBe(true);
  });
  it("rejects invalid spacing",()=>expect(()=>sampleReferenceDots(rimBrakeReference,0)).toThrow());
  it("detects deliberately severed cable relation",()=>{
    const bad={...rimBrakeReference,relations:rimBrakeReference.relations.map((r,i)=>i===0?{...r,toAnchor:{x:400,y:300}}:r)};
    expect(diagnoseVisualPlan(bad).some(d=>d.code==="Q04"&&d.severity==="warning")).toBe(true);
  });
  it("detects hidden pad teaching target",()=>{
    const bad={...rimBrakeReference,parts:rimBrakeReference.parts.map(p=>p.id==="left-pad"?{...p,visible:false}:p)};
    expect(diagnoseVisualPlan(bad).some(d=>d.code==="Q07")).toBe(true);
  });
  it("detects deliberately invalid wheel geometry",()=>{
    const bad={...rimBrakeReference,parts:rimBrakeReference.parts.map(p=>p.id==="wheel-rim"?{...p,paths:[{id:"invalid",points:[{x:1000,y:500},{x:1001,y:500}]}]}:p)};
    expect(diagnoseVisualPlan(bad).some(d=>d.code==="Q02")).toBe(true);
  });
});
