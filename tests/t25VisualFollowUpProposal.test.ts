import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import {
  createStudentSceneFollowUpContext,
} from "@/lib/studentSceneFollowUp";
import {
  createStudentVisualFollowUpProposal,
  isStudentVisualFollowUpProposalCurrent,
} from "@/lib/studentVisualFollowUpProposal";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { VisualObject } from "@/lib/visualObjects";

const objects = () => createSolarSystemPreview(800, 600).scene.objects;
const earth: PreviewObjectProperties = {
  id: "earth", label: "Earth", x: 0.56, y: 0.3,
  scale: 0.3, rotationDegrees: 24,
};
const context = (
  chosen: string | null = "earth",
  properties: PreviewObjectProperties | null = earth,
  scene: readonly VisualObject[] = objects()
) => createStudentSceneFollowUpContext(scene, chosen, properties);
const propose = (instruction: string) => createStudentVisualFollowUpProposal(context(), instruction);

describe("T25-B2 RED — real-source, read-only visual change proposal", () => {
  it("constructs a preview-only center move for the genuinely selected Earth", () => {
    const result = propose("Center selected");
    expect(result.status).toBe("proposed");
    expect(result.selectedObjectId).toBe("earth");
    expect(result.plan).toMatchObject({
      objectId: "earth", from: { x: 0.56, y: 0.3 }, to: { x: 0.5, y: 0.5 },
    });
  });

  it("records the exact source context key for later stale checks", () => {
    const c = context();
    const result = createStudentVisualFollowUpProposal(c, "Center selected");
    expect(result.sourceContextKey).toBe(c.contextKey);
    expect(result.plan?.sourceContextKey).toBe(c.contextKey);
  });

  it("provides a truthful proposal summary without claiming edits applied", () => {
    const r = propose("Center selected");
    expect(r.message).toMatch(/preview|proposed|would/i);
    expect(r.message.toLowerCase()).not.toMatch(/has moved|successfully moved|applied/);
    expect(r.instruction).toBe("Center selected");
  });

  it("plans relative right as +0.100 in normalized canvas X", () => {
    const r = propose("Move selected right");
    expect(r.status).toBe("proposed");
    expect(r.plan?.to).toEqual({ x: 0.66, y: 0.3 });
  });

  it("plans left as -0.100 in normalized canvas X", () => {
    const r = propose("Move selected left");
    expect(r.plan?.to).toEqual({ x: 0.46, y: 0.3 });
  });

  it("plans up as -0.100 in positive-down Canvas2D Y", () => {
    const r = propose("Move selected up");
    expect(r.plan?.to).toEqual({ x: 0.56, y: 0.2 });
  });

  it("plans down as +0.100 in normalized Canvas2D Y", () => {
    const r = propose("Move selected down");
    expect(r.plan?.to).toEqual({ x: 0.56, y: 0.4 });
  });

  it("supports explicit finite bounded numeric target coordinates", () => {
    const r = propose("Move selected to 0.40 0.60");
    expect(r.status).toBe("proposed");
    expect(r.plan?.to).toEqual({ x: 0.4, y: 0.6 });
  });

  it("allows real normalized coordinate limits 0 and 1", () => {
    const r = propose("move selected to 0 1");
    expect(r.status).toBe("proposed");
    expect(r.plan?.to).toEqual({ x: 0, y: 1 });
  });

  it("handles surrounding whitespace and case without expanding grammar", () => {
    const r = propose("  MOVE SELECTED RIGHT  ");
    expect(r.status).toBe("proposed");
    expect(r.instruction).toBe("MOVE SELECTED RIGHT");
  });

  it("rejects out-of-bounds explicit positions without a plan", () => {
    const r = propose("Move selected to 2 0.2");
    expect(r.status).toBe("out-of-bounds");
    expect(r.plan).toBeNull();
  });

  it("rejects out-of-bounds relative movement without clamping", () => {
    const c=context("earth",{...earth,x:0.96});
    const r=createStudentVisualFollowUpProposal(c,"Move selected right");
    expect(r.status).toBe("out-of-bounds");
    expect(r.plan).toBeNull();
  });

  it("rejects unchanged target as a harmless no-op rather than a fake edit", () => {
    const r=propose("Move selected to 0.56 0.30");
    expect(r.status).toBe("unchanged");
    expect(r.plan).toBeNull();
  });

  it("refuses unsupported editing or unbounded questions", () => {
    for(const text of ["Delete Earth","Add a moon", "Why is Earth round?", "Scale selected to 2"]){
      const r=propose(text);
      expect(r.status).toBe("unsupported");
      expect(r.plan).toBeNull();
    }
  });

  it("does not guess selected object when none exists", () => {
    const r=createStudentVisualFollowUpProposal(context(null,null),"Center selected");
    expect(r.status).toBe("selection-required");
    expect(r.plan).toBeNull();
    expect(r.selectedObjectId).toBeNull();
  });

  it("requires real canvas property publication, even for center preset", () => {
    const r=createStudentVisualFollowUpProposal(context("earth",null),"Center selected");
    expect(r.status).toBe("properties-unavailable");
    expect(r.plan).toBeNull();
  });

  it("rejects blank, control-character and overlong instruction input", () => {
    for(const text of ["", "   ", "move\nselected", "x".repeat(201)]){
      expect(()=>propose(text)).toThrow(RangeError);
    }
  });

  it("rejects forged or internally inconsistent source context", () => {
    const c=context();
    expect(()=>createStudentVisualFollowUpProposal({
      ...c,contextKey:"fake",
    },"Center selected")).toThrow(RangeError);
    expect(()=>createStudentVisualFollowUpProposal(null as never,"Center selected"))
      .toThrow(RangeError);
  });

  it("is fresh only under the exact original selected object and scene", () => {
    const c=context(), r=createStudentVisualFollowUpProposal(c,"Center selected");
    expect(isStudentVisualFollowUpProposalCurrent(r,c)).toBe(true);
    expect(isStudentVisualFollowUpProposalCurrent(r,context("sun",null))).toBe(false);
    expect(isStudentVisualFollowUpProposalCurrent(r,context("earth",{...earth,y:0.4}))).toBe(false);
  });

  it("invalidates the plan when another object changes, not just selected Earth", () => {
    const c=context(), r=createStudentVisualFollowUpProposal(c,"Center selected");
    const edited=objects().map(o=>o.id==="sun"
      ? {...o,position:{x:0.41,y:0.47}}:o);
    expect(isStudentVisualFollowUpProposalCurrent(r,context("earth",earth,edited)))
      .toBe(false);
  });

  it("rejects a tampered position, object ID or source key", () => {
    const c=context(), r=createStudentVisualFollowUpProposal(c,"Center selected");
    expect(r.plan).not.toBeNull();
    expect(isStudentVisualFollowUpProposalCurrent({
      ...r,plan:{...r.plan!,to:{x:0.7,y:0.5}},
    },c)).toBe(false);
    expect(isStudentVisualFollowUpProposalCurrent({...r,selectedObjectId:"sun"},c)).toBe(false);
    expect(isStudentVisualFollowUpProposalCurrent({...r,sourceContextKey:"other"},c)).toBe(false);
  });

  it("is deterministic and detached without modifying scene objects or live properties", () => {
    const c=context(), before=JSON.stringify(c);
    const one=createStudentVisualFollowUpProposal(c,"Center selected");
    const two=createStudentVisualFollowUpProposal(c,"Center selected");
    expect(one).toEqual(two);
    expect(one).not.toBe(two);
    expect(one.plan?.from).not.toBe(c.properties);
    expect(JSON.stringify(c)).toBe(before);
  });

  it("uses no browser API, network, random, clock or persistent scene edits", () => {
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    const c=context(), before=JSON.stringify(c);
    try {
      const r=createStudentVisualFollowUpProposal(c,"Move selected right");
      isStudentVisualFollowUpProposalCurrent(r,c);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(JSON.stringify(c)).toBe(before);
    }finally{fetchSpy.mockRestore();}
  });
});
