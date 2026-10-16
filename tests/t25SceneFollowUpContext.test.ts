import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject } from "@/lib/visualObjects";
import {
  createStudentSceneFollowUpContext,
  answerStudentSceneFollowUp,
  isStudentSceneFollowUpCurrent,
} from "@/lib/studentSceneFollowUp";
import type { PreviewObjectProperties } from "@/lib/objectProperties";

const objects = () => createSolarSystemPreview(800,600).scene.objects;
const earthLive: PreviewObjectProperties = {
  id: "earth", label: "Earth", x: 0.56, y: 0.3,
  scale: 0.30, rotationDegrees: 24,
};
const context = () => createStudentSceneFollowUpContext(objects(), "earth", earthLive);
const ask = (question: string) => answerStudentSceneFollowUp(context(), question);

describe("T25-B1 RED — validated real scene and selection context", () => {
  it("uses the real scene's ID order and selected Earth identity", () => {
    const c = context();
    expect(c.sceneObjectIds).toEqual(["sun","earth"]);
    expect(c.selected).toMatchObject({id:"earth",label:"Earth",selected:true});
  });

  it("uses the actual selected object's authored role and explanation", () => {
    const c=context();
    expect(c.selected?.role).toContain("Planet");
    expect(c.selected?.explanation).toContain("Earth");
    expect(c.selected?.question).toContain("Earth");
  });

  it("copies current live properties rather than an invented default", () => {
    const c=context();
    expect(c.properties).toEqual(earthLive);
    expect(c.properties).not.toBe(earthLive);
  });

  it("does not show coordinates before live canvas properties arrive", () => {
    const c=createStudentSceneFollowUpContext(objects(),"earth",null);
    expect(c.selected?.id).toBe("earth");
    expect(c.properties).toBeNull();
  });

  it("has empty selection if student has not selected an object", () => {
    const c=createStudentSceneFollowUpContext(objects(),null,null);
    expect(c.sceneObjectIds).toEqual(["sun","earth"]);
    expect(c.selected).toBeNull();
    expect(c.properties).toBeNull();
  });

  it("uses real Sun role after selection changes", () => {
    const c=createStudentSceneFollowUpContext(objects(),"sun",null);
    expect(c.selected?.id).toBe("sun");
    expect(c.selected?.role).toMatch(/star/i);
  });

  it("clears a now-missing selection instead of attributing another object", () => {
    const c=createStudentSceneFollowUpContext(objects(),"not-in-scene",null);
    expect(c.selected).toBeNull();
  });

  it("creates deterministic, nonempty scene identity from live data", () => {
    const first=context(), second=context();
    expect(first.contextKey.length).toBeGreaterThan(15);
    expect(first.contextKey).toBe(second.contextKey);
  });

  it("changes context identity when selection switches", () => {
    const a=context();
    const b=createStudentSceneFollowUpContext(objects(),"sun",null);
    expect(a.contextKey).not.toBe(b.contextKey);
  });

  it("changes context identity after an actual selected object drag", () => {
    const before=context();
    const after=createStudentSceneFollowUpContext(objects(),"earth",{
      ...earthLive,x:0.65,
    });
    expect(before.contextKey).not.toBe(after.contextKey);
  });

  it("changes context identity when scene geometry changes even if not selected", () => {
    const original=objects();
    const changed=original.map(o=>o.id==="sun"
      ? createVisualObject({...o,position:{x:0.30,y:0.42}}) : o);
    expect(createStudentSceneFollowUpContext(original,"earth",earthLive).contextKey)
      .not.toBe(createStudentSceneFollowUpContext(changed,"earth",earthLive).contextKey);
  });

  it("changes context identity when an object is added or removed", () => {
    const extra=createVisualObject({id:"extra",label:"Sketch",shape:"triangle"});
    expect(context().contextKey)
      .not.toBe(createStudentSceneFollowUpContext([...objects(),extra],"earth",earthLive).contextKey);
  });

  it("uses non-curated custom objects without inventing science", () => {
    const sketch=createVisualObject({id:"sketch",label:"My sketch",shape:"square"});
    const c=createStudentSceneFollowUpContext([sketch],"sketch",null);
    expect(c.selected?.label).toBe("My sketch");
    expect(c.selected?.role).toContain("square");
    expect(c.selected?.explanation).not.toMatch(/planet|star/i);
  });

  it("rejects duplicate, malformed and absent scenes", () => {
    const a=objects();
    expect(()=>createStudentSceneFollowUpContext([...a,a[0]],"earth",earthLive)).toThrow(RangeError);
    expect(()=>createStudentSceneFollowUpContext(null as never,"earth",earthLive)).toThrow(RangeError);
    expect(()=>createStudentSceneFollowUpContext([{id:""}] as never,null,null)).toThrow(RangeError);
  });

  it("rejects mismatched or invalid live selected properties", () => {
    expect(()=>createStudentSceneFollowUpContext(objects(),"sun",earthLive)).toThrow(RangeError);
    expect(()=>createStudentSceneFollowUpContext(objects(),"earth",{...earthLive,x:NaN})).toThrow(RangeError);
    expect(()=>createStudentSceneFollowUpContext(objects(),null,earthLive)).toThrow(RangeError);
  });

  it("preserves source objects and input snapshots without mutation", () => {
    const original=objects(), snapshot=JSON.stringify({original,earthLive});
    const first=createStudentSceneFollowUpContext(original,"earth",earthLive);
    const second=createStudentSceneFollowUpContext(original,"earth",earthLive);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(JSON.stringify({original,earthLive})).toBe(snapshot);
  });
});

describe("T25-B1 RED — honest offline contextual question answers", () => {
  it("answers the selected object's identity from authored scene metadata", () => {
    const r=ask("What is this object?");
    expect(r.status).toBe("answered");
    expect(r.selectedObjectId).toBe("earth");
    expect(r.answer).toMatch(/Earth|planet/i);
  });

  it("answers where Earth is using actual normalized x/y, not astronomy", () => {
    const r=ask("Where is it?");
    expect(r.status).toBe("answered");
    expect(r.answer).toContain("0.560");
    expect(r.answer).toContain("0.300");
    expect(r.answer).toMatch(/canvas|normalized/i);
    expect(r.answer).not.toMatch(/kilometer|orbit radius/i);
  });

  it("waits for live properties rather than making up an object location", () => {
    const c=createStudentSceneFollowUpContext(objects(),"earth",null);
    const r=answerStudentSceneFollowUp(c,"Where is it?");
    expect(r.status).toBe("properties-unavailable");
    expect(r.answer).not.toContain("0.560");
  });

  it("returns the actual author's observation question without presenting it as a fact", () => {
    const c=context();
    const r=answerStudentSceneFollowUp(c,"What should I notice?");
    expect(r.status).toBe("answered");
    expect(r.answer).toContain(c.selected?.question ?? "\u{10ffff}");
    expect(r.answer).toMatch(/notice|observe|look/i);
  });

  it("recognizes a few documented trim, case and punctuation aliases only", () => {
    expect(ask("  WHAT IS THIS OBJECT  ").status).toBe("answered");
    expect(ask("what is selected?").status).toBe("answered");
    expect(ask("where is this object").status).toBe("answered");
    expect(ask("what should i look at?").status).toBe("answered");
  });

  it("declines unrelated science questions rather than claiming model intelligence", () => {
    const r=ask("Why do black holes evaporate?");
    expect(r.status).toBe("unsupported");
    expect(r.answer).toMatch(/offline|supported|cannot/i);
    expect(r.answer).not.toMatch(/Hawking|temperature/i);
  });

  it("does not interpret harmful HTML or unrelated prompt content as a known question", () => {
    const r=ask("<img src=x onerror=alert(1)>");
    expect(r.status).toBe("unsupported");
    expect(r.answer).not.toContain("<img");
  });

  it("requires a real object selection for object-grounded answers", () => {
    const c=createStudentSceneFollowUpContext(objects(),null,null);
    const r=answerStudentSceneFollowUp(c,"What is this object?");
    expect(r.status).toBe("selection-required");
    expect(r.selectedObjectId).toBeNull();
    expect(r.answer).toMatch(/select/i);
  });

  it("preserves exact question and scene context identity in a submitted response", () => {
    const c=context(), r=answerStudentSceneFollowUp(c,"Where is it?");
    expect(r.question).toBe("Where is it?");
    expect(r.contextKey).toBe(c.contextKey);
    expect(r.selectedObjectId).toBe(c.selected?.id);
  });

  it("rejects blank, control characters and more than 200 characters", () => {
    for(const q of ["","   ","Hello\nthere", "x".repeat(201)]){
      expect(()=>ask(q)).toThrow(RangeError);
    }
  });

  it("rejects malformed follow-up contexts rather than guessing", () => {
    expect(()=>answerStudentSceneFollowUp(null as never,"Where is it?")).toThrow(RangeError);
    expect(()=>answerStudentSceneFollowUp({
      ...context(),contextKey:"",
    },"Where is it?")).toThrow(RangeError);
  });

  it("keeps a currently grounded result fresh only for its actual context", () => {
    const c=context();
    const r=answerStudentSceneFollowUp(c,"What is this object?");
    expect(isStudentSceneFollowUpCurrent(r,c)).toBe(true);
    const elsewhere=createStudentSceneFollowUpContext(objects(),"sun",null);
    expect(isStudentSceneFollowUpCurrent(r,elsewhere)).toBe(false);
  });

  it("invalidates a displayed answer after a real coordinate change", () => {
    const r=ask("Where is it?");
    const after=createStudentSceneFollowUpContext(objects(),"earth",{...earthLive,y:0.45});
    expect(isStudentSceneFollowUpCurrent(r,after)).toBe(false);
  });

  it("rejects inconsistent or forged result object identifiers", () => {
    const c=context(), r=answerStudentSceneFollowUp(c,"What is this object?");
    expect(isStudentSceneFollowUpCurrent({...r,selectedObjectId:"sun"},c)).toBe(false);
    expect(isStudentSceneFollowUpCurrent({...r,contextKey:"forged"},c)).toBe(false);
  });

  it("never modifies object geometry, calls a provider or writes to storage", () => {
    const scene=objects(), before=JSON.stringify(scene);
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const c=createStudentSceneFollowUpContext(scene,"earth",earthLive);
      const result=answerStudentSceneFollowUp(c,"Where is it?");
      isStudentSceneFollowUpCurrent(result,c);
      expect(JSON.stringify(scene)).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
