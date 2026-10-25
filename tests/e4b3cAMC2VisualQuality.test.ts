import { describe, expect, it } from "vitest";
import { diagnoseVisualPlan, type Plan } from "../lib/visualQualityDiagnostics";

const base: Plan = {
  bounds: { width: 200, height: 200 }, dotBudget: 1100,
  parts: [
    { id: "lever", dots: 100, paths: [{ id: "lever-shape", points: [{x:10,y:10},{x:30,y:15}] }] },
    { id: "cable", dots: 100, paths: [{ id: "cable-run", points: [{x:30,y:15},{x:90,y:70}] }] },
    { id: "caliper", dots: 200, paths: [{ id: "caliper-arm", points: [{x:90,y:70},{x:110,y:100}] }] },
    { id: "rim", dots: 200, paths: [{ id: "rim-arc", points: [{x:100,y:110},{x:130,y:150}] }] }
  ],
  relations: [
    { from:"lever",to:"cable",kind:"connected_to",fromAnchor:{x:30,y:15},toAnchor:{x:30,y:15},maxGap:2 },
    { from:"cable",to:"caliper",kind:"transmits_force_to",fromAnchor:{x:90,y:70},toAnchor:{x:90,y:70},maxGap:2 },
  ],
  steps: [{ partId:"lever" },{partId:"cable" },{partId:"caliper" },{partId:"rim" }]
};
const copy = (patch: Partial<Plan>): Plan => ({ ...base, ...patch });
const codes = (p: Plan) => diagnoseVisualPlan(p).map(d=>d.code);

describe("E4-B3C-AM-C2 offline quality prototype", () => {
  it("keeps synthetic rim-brake assembly free of diagnostics", () => expect(codes(base)).toEqual([]));
  it("is deterministic and never mutates input", () => {
    const before = JSON.stringify(base);
    expect(diagnoseVisualPlan(base)).toEqual(diagnoseVisualPlan(base));
    expect(JSON.stringify(base)).toBe(before);
  });
  it("rejects duplicate semantic IDs", () => expect(codes(copy({parts:[...base.parts,base.parts[0]]}))).toContain("Q01"));
  it("rejects missing relationship targets", () => expect(codes(copy({relations:[{from:"lever",to:"ghost",kind:"connected_to"}]}))).toContain("Q01"));
  it("rejects invalid scene bounds", () => expect(codes(copy({bounds:{width:NaN,height:200}}))).toContain("Q02"));
  it("rejects out-of-bounds critical geometry", () => expect(codes(copy({parts:[{id:"bad",paths:[{id:"a",points:[{x:-1,y:0},{x:1,y:1}]}]}]}))).toContain("Q02"));
  it("rejects zero-length critical geometry", () => expect(codes(copy({parts:[{id:"bad",paths:[{id:"a",points:[{x:1,y:1},{x:1,y:1}]}]}]}))).toContain("Q03"));
  it("warns on decorative degenerate geometry", () => {
    const result=diagnoseVisualPlan(copy({parts:[{id:"decoration",paths:[{id:"a",critical:false,points:[{x:1,y:1},{x:1,y:1}]}]}]}));
    expect(result).toContainEqual(expect.objectContaining({code:"Q03",severity:"warning"}));
  });
  it("warns on disconnected cable relation", () => expect(codes(copy({relations:[{from:"lever",to:"cable",kind:"connected_to",fromAnchor:{x:10,y:10},toAnchor:{x:90,y:90},maxGap:2}]}))).toContain("Q04"));
  it("rejects hidden teaching target", () => expect(codes(copy({parts:base.parts.map(p=>p.id==="lever"?{...p,visible:false}:p)}))).toContain("Q07"));
  it("rejects dot budget violation", () => expect(codes(copy({dotBudget:200}))).toContain("Q08"));
  it("warns on visible part with no geometry", () => expect(codes(copy({parts:[{id:"blank",paths:[]}]}))).toContain("Q06"));
  it("does not confuse point count with recognizability", () => {
    expect(codes(copy({dotBudget:1000}))).toEqual([]);
    // Human recognizability / physical accuracy are intentionally not auto-certified.
  });
});
