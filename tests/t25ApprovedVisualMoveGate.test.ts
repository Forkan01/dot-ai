import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  createStudentVisualFollowUpProposal,
} from "@/lib/studentVisualFollowUpProposal";
import {
  approveStudentVisualMoveProposal,
  validateStudentApprovedVisualMove,
} from "@/lib/studentVisualMoveApproval";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { VisualObject } from "@/lib/visualObjects";

const objects = () => createSolarSystemPreview(800,600).scene.objects;
const earth: PreviewObjectProperties = {
  id: "earth", label: "Earth", x: 0.56, y: 0.3,
  scale: 0.3, rotationDegrees: 24,
};
const context = (
  id: string | null = "earth",
  live: PreviewObjectProperties | null = earth,
  scene: readonly VisualObject[] = objects()
) => createStudentSceneFollowUpContext(scene, id, live);
const start = (command = "Center selected") => {
  const c = context();
  return { c, proposal: createStudentVisualFollowUpProposal(c,command) };
};
const approve = (command = "Center selected") => {
  const {c,proposal}=start(command);
  return {c,proposal,approval:approveStudentVisualMoveProposal(proposal,c,true)};
};

describe("T25-B3 RED — explicit local approval boundary and canvas revalidation", () => {
  it("grants selected Earth's exact approved original and target positions", () => {
    const {approval}=approve();
    expect(approval).toMatchObject({
      objectId:"earth",
      from:{x:0.56,y:0.3}, to:{x:0.5,y:0.5},
    });
  });

  it("binds the approval to the real canonical source fingerprint", () => {
    const {c,approval}=approve();
    expect(approval.sourceContextKey).toBe(c.contextKey);
  });

  it("records the specific reviewed command, not a new instruction", () => {
    const {proposal,approval}=approve("Move selected right");
    expect(approval.instruction).toBe(proposal.instruction);
    expect(approval.to).toEqual({x:0.66,y:0.3});
  });

  it("does not authorize a preview without explicit true user action", () => {
    const {c,proposal}=start();
    expect(()=>approveStudentVisualMoveProposal(proposal,c,false)).toThrow(RangeError);
    expect(()=>approveStudentVisualMoveProposal(proposal,c,undefined as never))
      .toThrow(RangeError);
    expect(()=>approveStudentVisualMoveProposal(proposal,c,1 as never)).toThrow(RangeError);
  });

  it("rejects a missing proposal or a made-up candidate plan", () => {
    const {c,proposal}=start();
    expect(()=>approveStudentVisualMoveProposal(null as never,c,true)).toThrow(RangeError);
    expect(()=>approveStudentVisualMoveProposal({
      ...proposal,status:"unsupported",plan:null,
    },c,true)).toThrow(RangeError);
  });

  it("rejects stale selection after Earth is replaced by Sun", () => {
    const {proposal}=start();
    expect(()=>approveStudentVisualMoveProposal(
      proposal,context("sun",null),true
    )).toThrow(RangeError);
  });

  it("rejects proposals after an Earth drag changed real published coordinates", () => {
    const {proposal}=start();
    expect(()=>approveStudentVisualMoveProposal(
      proposal,context("earth",{...earth,x:0.68}),true
    )).toThrow(RangeError);
  });

  it("rejects proposal if an unrelated object was moved", () => {
    const {proposal}=start();
    const shifted=objects().map(o=>o.id==="sun" ? {
      ...o, position:{x:0.4,y:0.47},
    } : o);
    expect(()=>approveStudentVisualMoveProposal(
      proposal,context("earth",earth,shifted),true
    )).toThrow(RangeError);
  });

  it("rejects a tampered target even when the scene itself is unchanged", () => {
    const {c,proposal}=start();
    expect(()=>approveStudentVisualMoveProposal({
      ...proposal,plan:{...proposal.plan!,to:{x:0.7,y:0.5}},
    },c,true)).toThrow(RangeError);
  });

  it("rejects a tampered object ID or forged source key", () => {
    const {c,proposal}=start();
    expect(()=>approveStudentVisualMoveProposal({
      ...proposal,selectedObjectId:"sun",
    },c,true)).toThrow(RangeError);
    expect(()=>approveStudentVisualMoveProposal({
      ...proposal,sourceContextKey:"invalid",
    },c,true)).toThrow(RangeError);
  });

  it("rejects out-of-range and unchanged B2 outcomes without an executable move", () => {
    const c=context();
    for(const command of ["Move selected to 2 0.2","Move selected to 0.56 0.30"]){
      const p=createStudentVisualFollowUpProposal(c,command);
      expect(()=>approveStudentVisualMoveProposal(p,c,true)).toThrow(RangeError);
    }
  });

  it("requires real live properties and selection, rather than guessed defaults", () => {
    const missing=context("earth",null);
    const p=createStudentVisualFollowUpProposal(missing,"Center selected");
    expect(()=>approveStudentVisualMoveProposal(p,missing,true)).toThrow(RangeError);
    const noSelection=context(null,null);
    const p2=createStudentVisualFollowUpProposal(noSelection,"Center selected");
    expect(()=>approveStudentVisualMoveProposal(p2,noSelection,true)).toThrow(RangeError);
  });

  it("revalidates a legitimate approval against the actual original scene", () => {
    const {c,approval}=approve();
    expect(validateStudentApprovedVisualMove(approval,c)).toEqual(approval);
  });

  it("returns detached revalidated geometry, not original nested references", () => {
    const {c,approval}=approve();
    const verified=validateStudentApprovedVisualMove(approval,c);
    expect(verified).not.toBe(approval);
    expect(verified.from).not.toBe(approval.from);
    expect(verified.to).not.toBe(approval.to);
  });

  it("rejects stale approval if the selected object changed before canvas effect", () => {
    const {approval}=approve();
    expect(()=>validateStudentApprovedVisualMove(approval,context("sun",null)))
      .toThrow(RangeError);
  });

  it("rejects stale approval if live selected coordinates changed before commit", () => {
    const {approval}=approve();
    expect(()=>validateStudentApprovedVisualMove(
      approval,context("earth",{...earth,y:0.42})
    )).toThrow(RangeError);
  });

  it("rejects stale approval if another scene object changed before commit", () => {
    const {approval}=approve();
    const shifted=objects().map(o=>o.id==="sun" ? {
      ...o, position:{x:0.4,y:0.47},
    } : o);
    expect(()=>validateStudentApprovedVisualMove(
      approval,context("earth",earth,shifted)
    )).toThrow(RangeError);
  });

  it("rejects altered destination coordinates at the canvas boundary", () => {
    const {c,approval}=approve();
    expect(()=>validateStudentApprovedVisualMove({
      ...approval,to:{x:0.8,y:0.3},
    },c)).toThrow(RangeError);
  });

  it("rejects altered object ID or source fingerprint at the canvas boundary", () => {
    const {c,approval}=approve();
    expect(()=>validateStudentApprovedVisualMove({
      ...approval,objectId:"sun",
    },c)).toThrow(RangeError);
    expect(()=>validateStudentApprovedVisualMove({
      ...approval,sourceContextKey:"forged",
    },c)).toThrow(RangeError);
  });

  it("rejects altered original coordinates, instruction or malformed approval", () => {
    const {c,approval}=approve();
    expect(()=>validateStudentApprovedVisualMove({
      ...approval,from:{x:0.51,y:0.3},
    },c)).toThrow(RangeError);
    expect(()=>validateStudentApprovedVisualMove({
      ...approval,instruction:"Move selected right",
    },c)).toThrow(RangeError);
    expect(()=>validateStudentApprovedVisualMove(null as never,c)).toThrow(RangeError);
  });

  it("preserves DOT input and approval data with no side effects or provider calls", () => {
    const {c,proposal}=start();
    const original=JSON.stringify({c,proposal});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const approval=approveStudentVisualMoveProposal(proposal,c,true);
      validateStudentApprovedVisualMove(approval,c);
      expect(JSON.stringify({c,proposal})).toBe(original);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
