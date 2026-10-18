import { describe, expect, it, vi } from "vitest";
import { createSolarSystemPreview } from "@/lib/solarSystemPreview";
import { createVisualObject } from "@/lib/visualObjects";
import {
  createExploreLesson,
  createExploreLessonPreview,
  createExploreLessonTeachingState,
  type ExploreLessonV1,
} from "@/lib/exploreLessonContract";

const sample = (): ExploreLessonV1 => ({
  format: "dot-explore-lesson",
  version: 1,
  id: "sun-earth-motion",
  title: "Sun and Earth",
  scene: createSolarSystemPreview(800, 600).scene,
  dotCounts: [
    { objectId: "sun", count: 64 },
    { objectId: "earth", count: 36 },
  ],
  teaching: [
    { objectId: "sun", role: "Star",
      explanation: "A reference point for this authored illustration.",
      question: "Where is Earth relative to the Sun?" },
    { objectId: "earth", role: "Planet",
      explanation: "A planet shown by DOT particles.",
      question: "What happens when Earth moves?" },
  ],
  relations: [
    { id: "earth-sun", from: "earth", to: "sun",
      kind: "relative-to",
      description: "Earth's illustrated position is compared with the Sun." },
  ],
});

const deepCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const set = (update: Partial<ExploreLessonV1>): ExploreLessonV1 =>
  ({ ...sample(), ...update });
const live = (id = "earth") => {
  const o = sample().scene.objects.find(x => x.id === id)!;
  return { id:o.id, label:o.label ?? id, x:o.position.x, y:o.position.y,
    scale:o.scale, rotationDegrees:o.rotation * (180 / Math.PI) };
};

describe("E1-A RED — canonical educational Explore lesson contract", () => {
  it("accepts a fully authored, versioned Sun/Earth teaching scene", () => {
    expect(createExploreLesson(sample())).toEqual(sample());
  });
  it("returns detached scene object/teaching/relation/count arrays", () => {
    const input = sample();
    const copy = createExploreLesson(input);
    expect(copy).not.toBe(input);
    expect(copy.scene).not.toBe(input.scene);
    expect(copy.scene.objects[0]).not.toBe(input.scene.objects[0]);
    expect(copy.teaching[0]).not.toBe(input.teaching[0]);
    expect(copy.relations[0]).not.toBe(input.relations[0]);
    expect(copy.dotCounts[0]).not.toBe(input.dotCounts[0]);
  });
  it("constructs deterministically and does not mutate the source", () => {
    const input = sample(), before=JSON.stringify(input);
    expect(createExploreLesson(input)).toEqual(createExploreLesson(deepCopy(input)));
    expect(JSON.stringify(input)).toBe(before);
  });
  it("rejects malformed lesson, wrong format, and unsupported version", () => {
    for(const item of [null, {}, {...sample(),format:"invalid"},
      {...sample(),version:2}, []]) {
      expect(()=>createExploreLesson(item as never)).toThrow(RangeError);
    }
  });
  it("rejects empty or unsafe lesson ID and blank title", () => {
    for(const id of ["", " ", "../lesson", "hello world", "x".repeat(65)]){
      expect(()=>createExploreLesson(set({id}))).toThrow(RangeError);
    }
    expect(()=>createExploreLesson(set({title:"  "}))).toThrow(RangeError);
  });
  it("rejects control characters or excessively long authored title", () => {
    for(const title of ["Safe\nInjected", "X".repeat(121)]) {
      expect(()=>createExploreLesson(set({title}))).toThrow(RangeError);
    }
  });
  it("requires 2–12 valid semantic scene objects", () => {
    const base=sample();
    for(const objects of [[],[base.scene.objects[0]],
      Array.from({length:13},(_,i)=>createVisualObject({
        id:"object"+i,shape:"circle",
        position:{x:0.2,y:0.3},scale:0.2}))]) {
      expect(()=>createExploreLesson(set({
        scene:{...base.scene,objects},
      }))).toThrow(RangeError);
    }
  });
  it("rejects duplicate object identities", () => {
    const s=sample();
    expect(()=>createExploreLesson(set({
      scene:{...s.scene,objects:[s.scene.objects[0],s.scene.objects[0]]},
    }))).toThrow(RangeError);
  });
  it("rejects off-canvas or NaN object center coordinates", () => {
    const s=sample();
    for(const x of [-0.01,1.01,NaN]) {
      const objects=s.scene.objects.map(o=>o.id==="sun"
        ? {...o,position:{x,y:0.47}}:o);
      expect(()=>createExploreLesson(set({scene:{...s.scene,objects}})))
        .toThrow(RangeError);
    }
  });
  it("rejects unrenderable shapes or zero scale", () => {
    const s=sample();
    for(const patch of [{shape:"hexagon"},{scale:0}]) {
      const objects=s.scene.objects.map(o=>o.id==="sun"
        ? {...o,...patch}:o);
      expect(()=>createExploreLesson(set({scene:{...s.scene,objects} as never})))
        .toThrow(RangeError);
    }
  });
  it("requires exactly one dot-count for every object", () => {
    for(const dotCounts of [
      [], [{objectId:"earth",count:36}],
      [{objectId:"sun",count:64},{objectId:"sun",count:36}],
      [...sample().dotCounts,{objectId:"foreign",count:4}],
    ]){
      expect(()=>createExploreLesson(set({dotCounts}))).toThrow(RangeError);
    }
  });
  it("requires integer counts of 1–128, within a total budget of 384", () => {
    for(const count of [0,-1,1.5,129,NaN,Infinity]){
      expect(()=>createExploreLesson(set({
        dotCounts:[{objectId:"sun",count},{objectId:"earth",count:36}],
      }))).toThrow(RangeError);
    }
    // More objects may individually satisfy 128 but exceed total budget.
    const s=sample(), objects=["a","b","c","d"].map(id=>
      createVisualObject({id,shape:"circle",position:{x:0.5,y:0.5},scale:0.2}));
    expect(()=>createExploreLesson(set({
      scene:{...s.scene,objects},
      dotCounts:objects.map(o=>({objectId:o.id,count:128})),
      teaching:objects.map(o=>({objectId:o.id,role:"Node",
        explanation:"A diagram node.",question:"What is this node?"})),
      relations:[{id:"ab",from:"a",to:"b",kind:"connects-to",
        description:"A relationship."}],
    }))).toThrow(RangeError);
  });
  it("requires exactly one particle for a Dot primitive", () => {
    const s=sample();
    const objects=s.scene.objects.map(o=>o.id==="earth"
      ? createVisualObject({...o,shape:"dot"}):o);
    expect(()=>createExploreLesson(set({scene:{...s.scene,objects}}))).toThrow(RangeError);
    expect(createExploreLesson(set({
      scene:{...s.scene,objects},
      dotCounts:[{objectId:"sun",count:64},{objectId:"earth",count:1}],
    })).dotCounts[1].count).toBe(1);
  });
  it("requires exactly one teaching record for every real object", () => {
    for(const teaching of [
      [], [sample().teaching[0]],
      [sample().teaching[0], sample().teaching[0]],
      [...sample().teaching, {...sample().teaching[0],objectId:"fake"}],
    ])expect(()=>createExploreLesson(set({teaching}))).toThrow(RangeError);
  });
  it("rejects empty, control-char, or excessive teaching content", () => {
    for(const changes of [
      {role:" "},{explanation:""},{question:"\u0000"},
      {role:"a".repeat(81)},{explanation:"a".repeat(501)},
      {question:"a".repeat(201)},
    ]) {
      const t=sample().teaching.map((x,i)=>i===0?{...x,...changes}:x);
      expect(()=>createExploreLesson(set({teaching:t}))).toThrow(RangeError);
    }
  });
  it("requires 1–16 grounded, unique, non-self relations", () => {
    const r=sample().relations[0];
    for(const relations of [
      [], [{...r,from:"missing"}], [{...r,to:"missing"}],
      [{...r,to:"earth"}],[r,r],
      Array.from({length:17},(_,i)=>({...r,id:"link"+i})),
    ]) expect(()=>createExploreLesson(set({relations}))).toThrow(RangeError);
  });
  it("rejects unsupported relation kinds, unsafe IDs and blank descriptions", () => {
    const r=sample().relations[0];
    for(const change of [
      {kind:"powers"},{id:"../escape"},{description:"  "},
      {description:"bad\nmetadata"}, {description:"x".repeat(201)},
    ]) expect(()=>createExploreLesson(set({
      relations:[{...r,...change} as never],
    }))).toThrow(RangeError);
  });
  it("accepts multiple valid relation kinds without doing physics", () => {
    const r=sample().relations[0];
    expect(createExploreLesson(set({
      relations:[{...r,kind:"controls"}],
    })).relations[0].kind).toBe("controls");
    expect(createExploreLesson(set({
      relations:[{...r,kind:"connects-to"}],
    })).relations[0].kind).toBe("connects-to");
  });
  it("builds a real scene with stable independent 64+36 particle owners", () => {
    const p=createExploreLessonPreview(sample(),800,600);
    expect(p.scene).toEqual(sample().scene);
    expect(p.groups.map(g=>[g.objectId,g.dots.length]))
      .toEqual([["sun",64],["earth",36]]);
    expect(p.groups.flatMap(g=>g.dots.map(d=>d.id)))
      .toEqual(Array.from({length:100},(_,i)=>i));
  });
  it("matches the original T12 Sun/Earth initialized DOT coordinates", () => {
    const p=createExploreLessonPreview(sample(),800,600);
    const original=createSolarSystemPreview(800,600);
    for(const [i,g] of p.groups.entries()){
      expect(g.dots).toEqual(original.groups[i].dots);
      expect(g.dots.every(d=>d.x===d.targetX &&
        d.y===d.targetY && d.opacity===1)).toBe(true);
    }
  });
  it("creates detached dot arrays and scene copies for repeated calls", () => {
    const l=sample(), a=createExploreLessonPreview(l,800,600);
    const b=createExploreLessonPreview(l,800,600);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.groups[0].dots).not.toBe(b.groups[0].dots);
    expect(a.groups[0].dots[0]).not.toBe(b.groups[0].dots[0]);
    expect(a.scene.objects[0]).not.toBe(l.scene.objects[0]);
  });
  it("rejects zero, infinite or negative intrinsic viewport sizes", () => {
    for(const [w,h] of [[0,600],[-1,600],[800,0],[Infinity,600],[800,NaN]]) {
      expect(()=>createExploreLessonPreview(sample(),w,h)).toThrow(RangeError);
    }
  });
  it("rejects invalid lessons before allocating/rendering DOT targets", () => {
    expect(()=>createExploreLessonPreview(set({id:"../malformed"}),800,600))
      .toThrow(RangeError);
  });
  it("projects authored teaching, not hardcoded Sun/Earth fallback copy", () => {
    const s=sample(),state=createExploreLessonTeachingState(
      s,s.scene.objects,"earth",live()
    );
    expect(state.selected?.role).toBe("Planet");
    expect(state.selected?.explanation).toBe("A planet shown by DOT particles.");
    expect(state.selected?.question).toBe("What happens when Earth moves?");
    expect(state.properties?.x).toBe(0.72);
  });
  it("does not invent selected coordinates when no live properties exist", () => {
    const s=sample(),state=createExploreLessonTeachingState(
      s,s.scene.objects,"earth",null
    );
    expect(state.selected?.id).toBe("earth");
    expect(state.properties).toBeNull();
  });
  it("permits no-selection as a genuine empty inspector", () => {
    const s=sample(),state=createExploreLessonTeachingState(
      s,s.scene.objects,null,null
    );
    expect(state.selected).toBeNull();
    expect(state.heading).toBe("Explore the scene");
  });
  it("accepts a previously approved object position move in the same lesson", () => {
    const s=sample();
    const moved=s.scene.objects.map(o=>o.id==="earth"
      ? createVisualObject({...o,position:{x:0.4,y:0.6}}):o);
    const state=createExploreLessonTeachingState(
      s,moved,"earth",{...live(),x:0.4,y:0.6}
    );
    expect(state.properties?.x).toBe(0.4);
    expect(state.selected?.explanation).toBe("A planet shown by DOT particles.");
  });
  it("rejects a forged/mismatched selected live-property position", () => {
    const s=sample();
    expect(()=>createExploreLessonTeachingState(
      s,s.scene.objects,"earth",{...live(),x:0.5}
    )).toThrow(RangeError);
  });
  it("rejects swapped object ordering or unexpected objects", () => {
    const s=sample();
    for(const objects of [
      [...s.scene.objects].reverse(),
      [...s.scene.objects,createVisualObject({id:"stranger",shape:"dot"})],
      s.scene.objects.slice(0,1),
    ])expect(()=>createExploreLessonTeachingState(s,objects,"earth",live()))
      .toThrow(RangeError);
  });
  it("does not permit an unknown selection or object-shape replacement", () => {
    const s=sample();
    expect(()=>createExploreLessonTeachingState(
      s,s.scene.objects,"unknown",null
    )).toThrow(RangeError);
    const changed=s.scene.objects.map(o=>o.id==="earth"
      ? createVisualObject({...o,shape:"line"}):o);
    expect(()=>createExploreLessonTeachingState(s,changed,"earth",live()))
      .toThrow(RangeError);
  });
  it("keeps the lesson and the live state unchanged without network access", () => {
    const s=sample(), objects=deepCopy(s.scene.objects);
    const before=JSON.stringify({s,objects});
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      createExploreLesson(s);
      createExploreLessonPreview(s,800,600);
      createExploreLessonTeachingState(s,objects,"earth",live());
      expect(JSON.stringify({s,objects})).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    } finally {spy.mockRestore();}
  });
});
