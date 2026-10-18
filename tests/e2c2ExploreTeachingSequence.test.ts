import { describe, expect, it, vi } from "vitest";
import { createVisualObject } from "@/lib/visualObjects";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { createExploreViewpointPreview } from "@/lib/exploreViewpointContract";
import {
  createExploreTeachingSequence,
  createExploreTeachingStepPreview,
  type ExploreTeachingSequenceV1,
  type ExploreTeachingStepV1,
} from "@/lib/exploreTeachingSequence";
import {
  getCircuitExploreTeachingSequence,
  getExploreTeachingSequenceFixture,
} from "@/lib/exploreTeachingSequenceFixtures";

const fixture = () => getCircuitExploreTeachingSequence();
const lesson = () => getExploreLessonFixture("circuit-components")!;
const views = () => getCircuitExploreViewpoints();
const objects = () => lesson().scene.objects;
const validate = (sequence: ExploreTeachingSequenceV1 = fixture()) =>
  createExploreTeachingSequence(sequence, lesson(), views());
const preview = (index: number, live = objects()) =>
  createExploreTeachingStepPreview(fixture(), lesson(), views(), live, index, 800, 600);
const unsafe = (value: unknown) => value as ExploreTeachingSequenceV1;
const patch = (extra: Record<string, unknown>) => unsafe({...fixture(), ...extra});
const patchStep = (i: number, extra: Record<string, unknown>): ExploreTeachingSequenceV1 => {
  const source = fixture();
  return {...source, steps: source.steps.map((step, index) =>
    index === i ? ({...step,...extra} as ExploreTeachingStepV1) : step)};
};

describe("E2-C2 RED — separately authored, validated teaching choreography", () => {
  it("authors four real and ordered circuit steps without altering the E1 lesson", () => {
    const s = fixture(), l = lesson();
    expect(s.format).toBe("dot-explore-teaching-sequence");
    expect(s.version).toBe(1);
    expect(s.lessonId).toBe(l.id);
    expect(s.steps.map(step => step.objectId)).toEqual([null,"battery","switch","bulb"]);
    expect(s.steps.map(step => step.viewpointId)).toEqual([
      "circuit-overview","circuit-overview","switch-focus","circuit-overview"
    ]);
    expect(Object.keys(l).sort()).toEqual([
      "dotCounts","format","id","relations","scene","teaching","title","version"
    ]);
  });
  it("does not provide unrelated Sun/Earth with a guide", () => {
    expect(getExploreTeachingSequenceFixture("sun-earth-motion")).toBeNull();
    expect(getExploreTeachingSequenceFixture("invalid-topic")).toBeNull();
  });
  it("returns detached authored fixture copies for successive requests", () => {
    const a = fixture(), b = fixture();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.steps).not.toBe(b.steps);
    expect(a.steps[1]).not.toBe(b.steps[1]);
  });
  it("accepts the exact separately versioned sequence, preserving authored order", () => {
    expect(validate()).toEqual(fixture());
  });
  it("detaches validated sequence, step array and individual steps", () => {
    const input = fixture(), result = validate(input);
    expect(result).not.toBe(input);
    expect(result.steps).not.toBe(input.steps);
    expect(result.steps[2]).not.toBe(input.steps[2]);
  });
  it("accepts frozen inputs without mutating E1, viewpoints or choreography", () => {
    const s=fixture(), l=lesson(), v=views();
    const before=JSON.stringify({s,l,v});
    Object.freeze(s.steps[0]);
    Object.freeze(s.steps);
    Object.freeze(s);
    expect(validate(s)).toEqual(fixture());
    expect(JSON.stringify({s,l,v})).toBe(before);
  });
  it("allows reuse of the existing overview viewpoint without new camera targets", () => {
    expect(validate().steps.map(s=>s.viewpointId)).toEqual(
      ["circuit-overview","circuit-overview","switch-focus","circuit-overview"]
    );
  });
  it("accepts safe title length 120 and summary length 300", () => {
    const s=patchStep(1,{title:"T".repeat(120), summary:"S".repeat(300)});
    expect(validate(s).steps[1].title).toHaveLength(120);
    expect(validate(s).steps[1].summary).toHaveLength(300);
  });
  it("rejects malformed sequence types and unsupported root keys", () => {
    for (const bad of [null,[],false,{}, {...fixture(), extra:"unsupported"}]) {
      expect(() => validate(unsafe(bad))).toThrow(RangeError);
    }
  });
  it("rejects missing root keys", () => {
    const {steps: _steps, ...bad}=fixture();
    void _steps;
    expect(() => validate(unsafe(bad))).toThrow(RangeError);
  });
  it("rejects unsupported format, version and mismatched lesson ID", () => {
    for (const bad of [
      {format:"dot-infographic-lesson"},
      {version:2},{version:0},
      {lessonId:"sun-earth-motion"},
      {lessonId:"../unsafe"}
    ]) expect(() => validate(patch(bad))).toThrow(RangeError);
  });
  it("rejects an unrelated set of E2 camera viewpoints", () => {
    const wrong = {...views(), lessonId:"sun-earth-motion"};
    expect(() => createExploreTeachingSequence(fixture(),lesson(),wrong))
      .toThrow(RangeError);
  });
  it("requires 2–8 finite ordered steps, no empty or oversized arrays", () => {
    for (const steps of [[], fixture().steps.slice(0,1),
      Array.from({length:9},(_,i)=>({...fixture().steps[1],id:"step"+i}))]) {
      expect(() => validate(patch({steps}))).toThrow(RangeError);
    }
  });
  it("rejects non-array steps and malformed step entries", () => {
    for (const steps of [null,{},[null,...fixture().steps.slice(1)]]) {
      expect(() => validate(patch({steps}))).toThrow(RangeError);
    }
  });
  it("rejects duplicate, unsafe, missing or excessively long step IDs", () => {
    for (const id of [
      fixture().steps[0].id, "../escape", "bad space", "", "a".repeat(65), 22
    ]) expect(() => validate(patchStep(1,{id}))).toThrow(RangeError);
  });
  it("rejects unsupported and missing step fields", () => {
    expect(() => validate(patchStep(1,{camera:{zoom:2}, extras:"bad"})))
      .toThrow(RangeError);
    const s=fixture();
    const {viewpointId: _viewpoint, ...missing}=s.steps[1];
    void _viewpoint;
    expect(() => validate({...s,steps:s.steps.map((x,i)=>i===1
      ? (missing as ExploreTeachingStepV1) : x)})).toThrow(RangeError);
  });
  it("rejects blank, long, markup and control-character titles", () => {
    for (const title of ["", " ", "a".repeat(121),
      "<img src=x>", "line\nbreak", "\u0000unsafe", 12]) {
      expect(() => validate(patchStep(1,{title}))).toThrow(RangeError);
    }
  });
  it("rejects blank, long, markup and control-character summaries", () => {
    for (const summary of ["", "\t", "a".repeat(301),
      "<script>alert(1)</script>", "line\nbreak", "\u007f", null]) {
      expect(() => validate(patchStep(1,{summary}))).toThrow(RangeError);
    }
  });
  it("requires first step to be the overview and not an object focus", () => {
    for (const bad of [
      {viewpointId:"switch-focus"}, {objectId:"battery"},
      {viewpointId:"switch-focus",objectId:"switch"}
    ]) expect(() => validate(patchStep(0,bad))).toThrow(RangeError);
  });
  it("requires every subsequent step to reference a real authored object", () => {
    for (const objectId of [null,"stranger","../switch",14]) {
      expect(() => validate(patchStep(2,{objectId}))).toThrow(RangeError);
    }
  });
  it("rejects unknown, unsafe or malformed camera viewpoint references", () => {
    for (const viewpointId of ["missing","../bad","",null]) {
      expect(() => validate(patchStep(2,{viewpointId}))).toThrow(RangeError);
    }
  });
  it("supports the exact current E2 viewpoint preview for each guide step", () => {
    for (const i of [0,1,2,3]) {
      const step=fixture().steps[i];
      const expected=createExploreViewpointPreview(
        views(),lesson(),objects(),step.viewpointId,800,600
      ).camera;
      expect(preview(i).camera).toEqual(expected);
    }
  });
  it("returns the correct step ordering and no extra scene/editor fields", () => {
    for (let i=0;i<4;i++) {
      const p=preview(i), s=fixture().steps[i];
      expect(p.stepIndex).toBe(i);
      expect(p.stepCount).toBe(4);
      expect(p.id).toBe(s.id);
      expect(p.title).toBe(s.title);
      expect(p.summary).toBe(s.summary);
      expect(p.objectId).toBe(s.objectId);
      expect(Object.keys(p).sort()).toEqual([
        "camera","explanation","id","objectId","question","role",
        "stepCount","stepIndex","summary","title","viewpointId"
      ]);
    }
  });
  it("shows no fabricated teaching record in the overview", () => {
    const p=preview(0);
    expect(p.role).toBeNull();
    expect(p.explanation).toBeNull();
    expect(p.question).toBeNull();
    expect(p.camera).toEqual({zoom:1,offsetX:0,offsetY:0});
  });
  it("uses real E1 teaching copy, not duplicated or invented guide metadata", () => {
    for (const [i,id] of [[1,"battery"],[2,"switch"],[3,"bulb"]] as const) {
      const teaching=lesson().teaching.find(t=>t.objectId===id)!;
      const p=preview(i);
      expect(p.role).toBe(teaching.role);
      expect(p.explanation).toBe(teaching.explanation);
      expect(p.question).toBe(teaching.question);
    }
  });
  it("frames the current moved Switch, never the original authored center", () => {
    const moved=objects().map(obj=>obj.id==="switch"
      ? createVisualObject({...obj,position:{x:0.64,y:0.61}}) : obj);
    const a=preview(2), b=preview(2,moved);
    expect(b.camera).toEqual(createExploreViewpointPreview(
      views(),lesson(),moved,"switch-focus",800,600
    ).camera);
    expect(b.camera).not.toEqual(a.camera);
    expect(b.role).toBe(a.role);
  });
  it("rejects negative, fractional, nonfinite and out-of-range step indexes", () => {
    for (const index of [-1,1.5,4,NaN,Infinity,-Infinity,"2",null]) {
      expect(() => preview(index as number)).toThrow(RangeError);
    }
  });
  it("rejects stale, reordered, missing or added live DOT objects", () => {
    const live=objects();
    const rogue=createVisualObject({
      id:"rogue",label:"Rogue",shape:"dot",position:{x:0.5,y:0.5}
    });
    for (const invalid of [
      [...live].reverse(), live.slice(1), [...live,rogue]
    ]) expect(() => preview(2,invalid)).toThrow(RangeError);
  });
  it("rejects a forged live Switch identity, label or geometry", () => {
    for (const change of [
      {id:"changed-switch"},{label:"Changed Switch"},
      {shape:"circle"},{position:{x:NaN,y:0.3}},
      {position:{x:1.2,y:0.4}}
    ]) {
      const fake=objects().map(o=>o.id==="switch"
        ? ({...o,...change} as typeof o) : o);
      expect(() => preview(2,fake)).toThrow(RangeError);
    }
  });
  it("rejects zero, negative, infinite and NaN viewport dimensions", () => {
    for (const [w,h] of [[0,600],[-1,600],[800,0],
      [Infinity,600],[800,NaN],[-Infinity,600]]) {
      expect(() => createExploreTeachingStepPreview(
        fixture(),lesson(),views(),objects(),2,w,h
      )).toThrow(RangeError);
    }
  });
  it("returns independent detached camera and step data on repeated reads", () => {
    const a=preview(2),b=preview(2);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.camera).not.toBe(b.camera);
    expect(a.camera).not.toBe(objects()[1]);
  });
  it("never mutates original lesson, live objects, viewpoint set or authored sequence", () => {
    const seq=fixture(), l=lesson(), v=views(), live=objects();
    const before=JSON.stringify({seq,l,v,live});
    createExploreTeachingSequence(seq,l,v);
    createExploreTeachingStepPreview(seq,l,v,live,2,800,600);
    expect(JSON.stringify({seq,l,v,live})).toBe(before);
  });
  it("never invokes a paid provider, fetch, or browser scheduling to resolve a step", () => {
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    try {
      validate();
      preview(2);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
