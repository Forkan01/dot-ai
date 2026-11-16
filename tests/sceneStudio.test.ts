import { describe, expect, it } from "vitest";
import {
  createStudioObject, createStudioScene, locateStudioTime,
  parseStudioProject, studioDemoProject, studioDuration, studioPose,
  studioOutputScale, STUDIO_DEFAULT_OUTPUT, STUDIO_EXPORT_PRESETS,
  STUDIO_STAGE_WIDTH, STUDIO_STAGE_HEIGHT,
} from "@/lib/sceneStudioModel";
import { renderStudioFrame, studioHitTest } from "@/lib/sceneStudioRender";

describe("Scene Studio deterministic project",()=>{
  it("starts with three authored, API-free ocean scenes",()=>{
    const project=studioDemoProject();
    expect(project.format).toBe("dot-scene-studio");
    expect(project.scenes).toHaveLength(3);
    expect(studioDuration(project)).toBe(16);
    expect(project.scenes[0].objects.some(o=>o.shape==="fish")).toBe(true);
  });
  it("defaults new projects to Full HD 1080p at 60 fps",()=>{
    const project=studioDemoProject();
    expect({width:project.width,height:project.height,fps:project.fps}).toEqual({
      width:1920,height:1080,fps:60,
    });
    expect(STUDIO_DEFAULT_OUTPUT.id).toBe("1080p");
  });
  it("supports QHD / 2K at 60 fps without changing object geometry",()=>{
    const original=studioDemoProject();
    const qhd=STUDIO_EXPORT_PRESETS.find(p=>p.id==="1440p");
    expect(qhd).toBeDefined();
    const project=parseStudioProject({...original,width:qhd!.width,height:qhd!.height,fps:60});
    expect(project.width).toBe(2560);
    expect(project.height).toBe(1440);
    expect(project.fps).toBe(60);
    expect(project.scenes[0].objects).toEqual(parseStudioProject(original).scenes[0].objects);
    expect(studioOutputScale(1920,1080)).toEqual({x:2,y:2});
    expect(studioOutputScale(2560,1440)).toEqual({x:8/3,y:8/3});
    expect(studioOutputScale(STUDIO_STAGE_WIDTH,STUDIO_STAGE_HEIGHT)).toEqual({x:1,y:1});
  });
  it("renders high-resolution frames while keeping the scene on a fixed stage",()=>{
    const canvas={width:2560,height:1440};
    const calls:{op:string;args:number[]}[]=[];
    const ctx={
      canvas,globalAlpha:1,fillStyle:"",
      save:()=>{},restore:()=>{},
      setTransform:(...args:number[])=>calls.push({op:"transform",args}),
      clearRect:(...args:number[])=>calls.push({op:"clear",args}),
      scale:(...args:number[])=>calls.push({op:"scale",args}),
      createLinearGradient:()=>({addColorStop:()=>{}}),
      fillRect:(...args:number[])=>calls.push({op:"fill",args}),
    } as unknown as CanvasRenderingContext2D;
    const project={...studioDemoProject(),width:2560,height:1440,
      scenes:[createStudioScene(0)]};
    renderStudioFrame(ctx,project,0);
    expect(calls).toContainEqual({op:"clear",args:[0,0,2560,1440]});
    expect(calls).toContainEqual({op:"scale",args:[8/3,8/3]});
    expect(calls).toContainEqual({op:"fill",args:[0,0,960,540]});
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
