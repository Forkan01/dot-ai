import { describe, expect, it } from "vitest";
import {
  createStudioObject, createStudioScene, locateStudioTime,
  parseStudioProject, studioDemoProject, studioDuration, studioPose,
} from "@/lib/sceneStudioModel";
import { studioHitTest } from "@/lib/sceneStudioRender";

describe("Scene Studio deterministic project",()=>{
  it("starts with three authored, API-free ocean scenes",()=>{
    const project=studioDemoProject();
    expect(project.format).toBe("dot-scene-studio");
    expect(project.scenes).toHaveLength(3);
    expect(studioDuration(project)).toBe(16);
    expect(project.scenes[0].objects.some(o=>o.shape==="fish")).toBe(true);
  });
  it("locates scene boundaries and a final-frame seek",()=>{
    const p=studioDemoProject();
    expect(locateStudioTime(p,0).index).toBe(0);
    expect(locateStudioTime(p,6).index).toBe(1);
    expect(locateStudioTime(p,12).index).toBe(2);
    expect(locateStudioTime(p,16).localTime).toBe(4);
    expect(locateStudioTime(p,999).localTime).toBe(4);
  });
  it("interpolates easing without accumulating frame errors",()=>{
    const o=createStudioObject("fish");
    o.keyframes=[{time:0,x:0,y:10},{time:2,x:200,y:110}];
    expect(studioPose(o,0).x).toBe(0);
    expect(studioPose(o,1).x).toBe(100);
    expect(studioPose(o,2).y).toBe(110);
    expect(studioPose(o,1).x).toBe(studioPose(o,1).x);
  });
  it("round-trips its own editable JSON",()=>{
    const p=studioDemoProject();
    const recovered=parseStudioProject(JSON.parse(JSON.stringify(p)));
    expect(recovered.title).toBe(p.title);
    expect(recovered.scenes.map(s=>s.objects.length)).toEqual(p.scenes.map(s=>s.objects.length));
    // The validator canonicalizes omitted keyframe easing values.
    expect(parseStudioProject(JSON.parse(JSON.stringify(recovered)))).toEqual(recovered);
  });
  it("rejects unknown file kinds and invalid shapes",()=>{
    expect(()=>parseStudioProject({version:1,scenes:[]})).toThrow();
    const p=studioDemoProject();
    const poisoned=JSON.parse(JSON.stringify(p));
    poisoned.scenes[0].objects[0].shape="script";
    expect(()=>parseStudioProject(poisoned)).toThrow("Unknown object shape");
  });
  it("sanitizes out-of-bounds geometry and colors",()=>{
    const p=studioDemoProject();
    const modified=JSON.parse(JSON.stringify(p));
    modified.scenes[0].objects[0].x=Infinity;
    modified.scenes[0].background="url(javascript:alert(1))";
    const safe=parseStudioProject(modified);
    expect(Number.isFinite(safe.scenes[0].objects[0].x)).toBe(true);
    expect(safe.scenes[0].background).toBe("#102d4a");
  });
  it("hit-tests topmost objects in canvas coordinates",()=>{
    const scene=createStudioScene(0);
    const a=createStudioObject("rect");a.x=100;a.y=100;a.width=60;a.height=40;
    const b=createStudioObject("circle");b.x=100;b.y=100;b.width=30;b.height=30;
    scene.objects=[a,b];
    expect(studioHitTest(scene,0,100,100)).toBe(b.id);
    expect(studioHitTest(scene,0,350,350)).toBeNull();
  });
});
