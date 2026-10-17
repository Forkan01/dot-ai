import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject, type VisualObject } from "@/lib/visualObjects";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import { createStudentVisualFollowUpProposal } from "@/lib/studentVisualFollowUpProposal";
import {
  approveStudentVisualMoveProposal,
} from "@/lib/studentVisualMoveApproval";
import {
  createStudentApprovedMoveUndoReceipt,
  validateStudentApprovedMoveUndoReceipt,
  isStudentApprovedMoveUndoAvailable,
} from "@/lib/studentApprovedMoveUndo";

const scene = () => createSolarSystemPreview(800,600).scene.objects;
const position = (objects: readonly VisualObject[], id: string) => {
  const object=objects.find(o=>o.id===id)!;
  return {
    id, label:object.label ?? id, x:object.position.x,
    y:object.position.y,scale:object.scale,
    rotationDegrees:object.rotation * (180 / Math.PI),
  };
};
const snapshot = (objects: readonly VisualObject[], id: string | null = "earth") =>
  createStudentSceneFollowUpContext(
    objects, id, id===null ? null : position(objects,id)
  );
const setup = (command="Center selected") => {
  const original=scene();
  const before=snapshot(original);
  const proposal=createStudentVisualFollowUpProposal(before,command);
  const approved=approveStudentVisualMoveProposal(proposal,before,true);
  const moved=original.map(o=>o.id==="earth"
    ? createVisualObject({...o,position:{...approved.to}}):o);
  const after=snapshot(moved);
  return {original,before,proposal,approved,moved,after};
};
const receipt = () => {
  const {approved,before,after}=setup();
  return createStudentApprovedMoveUndoReceipt(approved,before,after);
};

describe("T25-B4 RED — one-step live-scene undo receipt",()=>{
  it("records selected real Earth ID and before/after normalized position",()=>{
    const r=receipt();
    expect(r.objectId).toBe("earth");
    expect(r.from).toEqual({x:0.72,y:0.53});
    expect(r.to).toEqual({x:0.5,y:0.5});
  });

  it("records exact canonical post-apply scene identity and original command",()=>{
    const {approved,before,after}=setup();
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(r.afterContextKey).toBe(after.contextKey);
    expect(r.instruction).toBe("Center selected");
  });

  it("is deterministic and detached, without borrowing source references",()=>{
    const {approved,before,after}=setup();
    const first=createStudentApprovedMoveUndoReceipt(approved,before,after);
    const second=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.from).not.toBe(approved.from);
    expect(first.to).not.toBe(approved.to);
  });

  it("reverses exact approved coordinates from genuine after-context",()=>{
    const {approved,before,after}=setup();
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(validateStudentApprovedMoveUndoReceipt(r,after))
      .toEqual({objectId:"earth",to:{x:0.72,y:0.53}});
  });

  it("returns a fresh detached reverse command every time",()=>{
    const {approved,before,after}=setup();
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    const a=validateStudentApprovedMoveUndoReceipt(r,after);
    const b=validateStudentApprovedMoveUndoReceipt(r,after);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.to).not.toBe(r.from);
  });

  it("enables Undo only for the exact current applied context",()=>{
    const {approved,before,after}=setup();
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(isStudentApprovedMoveUndoAvailable(r,after)).toBe(true);
    expect(isStudentApprovedMoveUndoAvailable(null,after)).toBe(false);
  });

  it("refuses to fabricate undo when no selected object exists",()=>{
    const {approved,before,after}=setup();
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,createStudentSceneFollowUpContext(
        scene(),null,null
      )
    )).toThrow(RangeError);
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(isStudentApprovedMoveUndoAvailable(r,snapshot(scene(),null))).toBe(false);
  });

  it("refuses a forged after-scene without applied target geometry",()=>{
    const {approved,before}=setup();
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,before
    )).toThrow(RangeError);
  });

  it("rejects when post-apply properties and canonical scene position disagree",()=>{
    const {approved,before,moved}=setup();
    const forged=createStudentSceneFollowUpContext(
      moved,"earth",{...position(moved,"earth"),x:0.7}
    );
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,forged
    )).toThrow(RangeError);
  });

  it("rejects if an unrelated Sun object was modified in the approved transition",()=>{
    const {approved,before,moved}=setup();
    const tampered=moved.map(o=>o.id==="sun"
      ? createVisualObject({...o,position:{x:0.32,y:0.47}}):o);
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,snapshot(tampered)
    )).toThrow(RangeError);
  });

  it("rejects an unexpected extra or removed object in after-scene",()=>{
    const {approved,before,moved}=setup();
    const extra=createVisualObject({id:"extra",label:"Sketch",shape:"square"});
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,snapshot([...moved,extra])
    )).toThrow(RangeError);
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,before,snapshot(moved.filter(x=>x.id!=="sun"))
    )).toThrow(RangeError);
  });

  it("rejects changes in selected shape, rotation, scale or label",()=>{
    const {approved,before,moved}=setup();
    for(const delta of [
      {scale:0.8},
      {rotation:0.4},
      {label:"Other Earth"},
      {shape:"square" as const},
    ]){
      const changed=moved.map(o=>o.id==="earth"
        ? createVisualObject({...o,...delta}):o);
      expect(()=>createStudentApprovedMoveUndoReceipt(
        approved,before,snapshot(changed)
      )).toThrow(RangeError);
    }
  });

  it("rejects a tampered B3 approval before constructing receipt",()=>{
    const {approved,before,after}=setup();
    expect(()=>createStudentApprovedMoveUndoReceipt(
      {...approved,to:{x:0.6,y:0.6}},before,after
    )).toThrow(RangeError);
  });

  it("rejects a malformed B3 approval or invalid context",()=>{
    const {approved,before,after}=setup();
    expect(()=>createStudentApprovedMoveUndoReceipt(
      null as never,before,after
    )).toThrow(RangeError);
    expect(()=>createStudentApprovedMoveUndoReceipt(
      approved,{...before,contextKey:"fake"},after
    )).toThrow(RangeError);
  });

  it("is unavailable after actual Earth drag or Move Earth property change",()=>{
    const r=receipt();
    const {moved}=setup();
    const dragged=moved.map(o=>o.id==="earth"
      ? createVisualObject({...o,position:{x:0.6,y:0.4}}):o);
    expect(isStudentApprovedMoveUndoAvailable(r,snapshot(dragged))).toBe(false);
    expect(()=>validateStudentApprovedMoveUndoReceipt(r,snapshot(dragged)))
      .toThrow(RangeError);
  });

  it("is unavailable when Sun moves, even if Earth stays in place",()=>{
    const r=receipt();
    const {moved}=setup();
    const sunMove=moved.map(o=>o.id==="sun"
      ? createVisualObject({...o,position:{x:0.4,y:0.47}}):o);
    expect(isStudentApprovedMoveUndoAvailable(r,snapshot(sunMove))).toBe(false);
  });

  it("is unavailable after selected object switches",()=>{
    const r=receipt();
    const {moved}=setup();
    expect(isStudentApprovedMoveUndoAvailable(r,snapshot(moved,"sun"))).toBe(false);
    expect(()=>validateStudentApprovedMoveUndoReceipt(r,snapshot(moved,"sun")))
      .toThrow(RangeError);
  });

  it("is unavailable after successful Undo changed Earth back to original",()=>{
    const r=receipt();
    expect(isStudentApprovedMoveUndoAvailable(r,snapshot(scene()))).toBe(false);
  });

  it("rejects tampering with from, to, ID, post-scene key, or instruction",()=>{
    const r=receipt();
    const {after}=setup();
    const altered=[
      {...r,from:{x:0.71,y:0.53}},
      {...r,to:{x:0.61,y:0.5}},
      {...r,objectId:"sun"},
      {...r,afterContextKey:"forged"},
      {...r,instruction:"Move selected down"},
    ];
    for(const invalid of altered){
      expect(isStudentApprovedMoveUndoAvailable(invalid,after)).toBe(false);
      expect(()=>validateStudentApprovedMoveUndoReceipt(invalid,after)).toThrow(RangeError);
    }
  });

  it("rejects malformed receipt or invalid bounded normalized positions",()=>{
    const {after}=setup();
    for(const bad of [null,{}, { ...receipt(), from:{x:NaN,y:0.53} },
      {...receipt(),to:{x:1.4,y:0.5}},
    ]){
      expect(()=>validateStudentApprovedMoveUndoReceipt(bad as never,after))
        .toThrow(RangeError);
    }
  });

  it("rejects forged context even if receipt's source key matches a literal string",()=>{
    const r=receipt();
    const {after}=setup();
    expect(()=>validateStudentApprovedMoveUndoReceipt(r,{
      ...after,sceneObjectIds:["earth"],
    })).toThrow(RangeError);
  });

  it("creates receipt for a different approved Earth position, not just center",()=>{
    const {approved,before,after}=setup("Move selected right");
    const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
    expect(r.from).toEqual({x:0.72,y:0.53});
    expect(r.to).toEqual({x:0.82,y:0.53});
    expect(validateStudentApprovedMoveUndoReceipt(r,after).to).toEqual({x:0.72,y:0.53});
  });

  it("never mutates inputs or uses fetch/storage when preparing or checking undo",()=>{
    const {approved,before,after}=setup();
    const dataBefore=JSON.stringify({approved,before,after});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const r=createStudentApprovedMoveUndoReceipt(approved,before,after);
      validateStudentApprovedMoveUndoReceipt(r,after);
      isStudentApprovedMoveUndoAvailable(r,after);
      expect(JSON.stringify({approved,before,after})).toBe(dataBefore);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
