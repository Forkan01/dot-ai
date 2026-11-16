/**
 * Scene Studio project contract. Deliberately separate from the existing
 * types/scene.ts shape-morph player and from the future DOTx file format.
 * All times are seconds, positions are pixels in a fixed logical stage.
 * This module has no network, provider or browser dependencies.
 */
export type StudioShape = "rect" | "roundRect" | "circle" | "ellipse" | "triangle" | "star" | "line" | "text" | "fish" | "seaweed";
export type StudioTransition = "cut" | "fade";
export type StudioEasing = "linear" | "easeInOut";

export interface StudioKeyframe {
  time: number;
  x?: number;
  y?: number;
  rotation?: number;
  opacity?: number;
  scale?: number;
  easing?: StudioEasing;
}
export interface StudioObject {
  id: string;
  name: string;
  shape: StudioShape;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  scale: number;
  fill: string;
  text: string;
  keyframes: StudioKeyframe[];
}
export interface StudioScene {
  id: string;
  title: string;
  duration: number;
  background: string;
  background2: string;
  transition: StudioTransition;
  objects: StudioObject[];
}
export interface StudioProject {
  format: "dot-scene-studio";
  version: 1;
  title: string;
  width: number;
  height: number;
  fps: number;
  scenes: StudioScene[];
}
export type StudioPose = StudioObject;

/**
 * Scene geometry is authored on a stable 16:9, 960 × 540 logical stage.
 * Export resolution never changes object coordinates or animation paths.
 */
export const STUDIO_STAGE_WIDTH = 960;
export const STUDIO_STAGE_HEIGHT = 540;
export const STUDIO_EXPORT_PRESETS = [
  { id: "540p", label: "540p · Legacy", width: 960, height: 540 },
  { id: "1080p", label: "1080p · Full HD", width: 1920, height: 1080 },
  { id: "1440p", label: "1440p · QHD / 2K", width: 2560, height: 1440 },
] as const;
export const STUDIO_DEFAULT_OUTPUT = STUDIO_EXPORT_PRESETS[1];
export const STUDIO_DEFAULT_FPS = 60;
export function studioOutputScale(width: number, height: number): { x: number; y: number } {
  return { x: width / STUDIO_STAGE_WIDTH, y: height / STUDIO_STAGE_HEIGHT };
}

const shapeTypes: readonly StudioShape[] = ["rect","roundRect","circle","ellipse","triangle","star","line","text","fish","seaweed"];
const hex = /^#[0-9a-fA-F]{6}$/;
const n = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const str = (value: unknown, fallback: string, max = 160) =>
  typeof value === "string" ? value.slice(0, max) : fallback;
const color = (value: unknown, fallback: string) =>
  typeof value === "string" && hex.test(value) ? value : fallback;
export const studioId = () => typeof globalThis.crypto?.randomUUID === "function"
  ? globalThis.crypto.randomUUID()
  : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createStudioObject(shape: StudioShape, count = 0): StudioObject {
  return {
    id: studioId(), name: shape.charAt(0).toUpperCase() + shape.slice(1) + " " + (count + 1),
    shape, x: 480, y: 270, width: shape === "text" ? 340 : 170,
    height: shape === "text" ? 58 : 130, rotation: 0, opacity: 1,
    scale: 1, fill: shape === "text" ? "#ffffff" : "#54d6ee",
    text: shape === "text" ? "Your story starts here" : "",
    keyframes: [],
  };
}
export function createStudioScene(index: number): StudioScene {
  return { id: studioId(), title: "Scene " + (index + 1), duration: 5,
    background: "#102d4a", background2: "#07182c", transition: "fade", objects: [] };
}
export function studioDuration(project: StudioProject): number {
  return project.scenes.reduce((sum, scene) => sum + scene.duration, 0);
}
export function studioSceneStart(project: StudioProject, index: number): number {
  return project.scenes.slice(0, index).reduce((sum, scene) => sum + scene.duration, 0);
}
export function locateStudioTime(project: StudioProject, seconds: number) {
  const total = studioDuration(project);
  let remaining = Math.max(0, Math.min(Number.isFinite(seconds) ? seconds : 0, total));
  for (let index = 0; index < project.scenes.length; index++) {
    const scene = project.scenes[index];
    if (remaining < scene.duration || index === project.scenes.length - 1) {
      return { index, scene, localTime: Math.min(scene.duration, remaining) };
    }
    remaining -= scene.duration;
  }
  // Every validated project has at least one scene.
  return { index: 0, scene: project.scenes[0], localTime: 0 };
}
export function studioPose(object: StudioObject, localTime: number): StudioPose {
  if (object.keyframes.length === 0) return object;
  const frames = [...object.keyframes].sort((a,b) => a.time - b.time);
  const first = frames[0];
  const last = frames[frames.length - 1];
  const base = { x: object.x, y: object.y, rotation: object.rotation, opacity: object.opacity, scale: object.scale };
  const props = ["x","y","rotation","opacity","scale"] as const;
  if (localTime <= first.time) return { ...object, ...Object.fromEntries(props.map(p => [p, first[p] ?? base[p]])) };
  if (localTime >= last.time) return { ...object, ...Object.fromEntries(props.map(p => [p, last[p] ?? base[p]])) };
  let from = first, to = last;
  for (let i=1;i<frames.length;i++) {
    if (localTime <= frames[i].time) { from = frames[i-1]; to = frames[i]; break; }
  }
  const raw = (localTime-from.time) / Math.max(0.000001, to.time-from.time);
  const t = (to.easing ?? "easeInOut") === "linear" ? raw : raw*raw*(3-2*raw);
  return { ...object, ...Object.fromEntries(props.map(p => {
    const a = from[p] ?? base[p], b = to[p] ?? base[p];
    return [p, a+(b-a)*t];
  })) };
}
/** Safe, bounded import. Rejects unknown root format and oversized timelines. */
export function parseStudioProject(value: unknown): StudioProject {
  if (!value || typeof value !== "object") throw Error("Invalid project file");
  const p = value as Record<string,unknown>;
  if (p.format !== "dot-scene-studio" || p.version !== 1 || !Array.isArray(p.scenes) ||
      p.scenes.length < 1 || p.scenes.length > 40) throw Error("Unsupported or empty Scene Studio project");
  const scenes: StudioScene[] = p.scenes.map((raw, i) => {
    if (!raw || typeof raw !== "object") throw Error("Invalid scene");
    const s = raw as Record<string,unknown>;
    if (!Array.isArray(s.objects) || s.objects.length > 200) throw Error("Too many or invalid objects");
    const duration = n(s.duration, 5, 0.25, 180);
    const objects: StudioObject[] = s.objects.map((value, j) => {
      if (!value || typeof value !== "object") throw Error("Invalid object");
      const o = value as Record<string,unknown>;
      if (!shapeTypes.includes(o.shape as StudioShape)) throw Error("Unknown object shape");
      if (!Array.isArray(o.keyframes) || o.keyframes.length > 100) throw Error("Invalid keyframes");
      const keyframes: StudioKeyframe[] = o.keyframes.map(rawFrame => {
        if (!rawFrame || typeof rawFrame !== "object") throw Error("Invalid keyframe");
        const k = rawFrame as Record<string,unknown>;
        const frame: StudioKeyframe = {time:n(k.time, 0, 0, duration),
          easing:k.easing==="linear"?"linear":"easeInOut"};
        for (const key of ["x","y","rotation","opacity","scale"] as const) {
          if (typeof k[key] === "number" && Number.isFinite(k[key])) {
            frame[key] = n(k[key], 0, key==="opacity"?0:key==="scale"?0.05:-5000,
              key==="opacity"?1:key==="scale"?20:5000);
          }
        }
        return frame;
      }).sort((a,b)=>a.time-b.time);
      return {
        id:str(o.id, "object-"+j, 80), name:str(o.name, "Object "+(j+1)),
        shape:o.shape as StudioShape,
        x:n(o.x, 480, -5000,5000), y:n(o.y,270,-5000,5000),
        width:n(o.width,170,1,5000), height:n(o.height,130,1,5000),
        rotation:n(o.rotation,0,-5000,5000), opacity:n(o.opacity,1,0,1),
        scale:n(o.scale,1,0.05,20), fill:color(o.fill,"#54d6ee"),
        text:str(o.text,"",500), keyframes,
      };
    });
    return {id:str(s.id,"scene-"+i,80),title:str(s.title,"Scene "+(i+1)),
      duration,background:color(s.background,"#102d4a"),
      background2:color(s.background2,"#07182c"),
      transition:s.transition==="cut"?"cut":"fade",objects};
  });
  const project: StudioProject = {
    format:"dot-scene-studio",version:1,title:str(p.title,"Untitled film",100),
    width:Math.round(n(p.width,STUDIO_DEFAULT_OUTPUT.width,320,2560)),
    height:Math.round(n(p.height,STUDIO_DEFAULT_OUTPUT.height,180,1440)),
    fps:Math.round(n(p.fps,STUDIO_DEFAULT_FPS,12,60)),scenes,
  };
  if (studioDuration(project) > 1800) throw Error("Project is too long (30 minute maximum)");
  return project;
}
export function studioDemoProject(): StudioProject {
  const sea = createStudioScene(0);
  sea.title = "01 · Into the blue"; sea.duration=6;
  sea.background="#0c5271"; sea.background2="#081e3c";
  const heading = {...createStudioObject("text"),id:"title-01",name:"Opening title",
    text:"Life beneath the surface",x:480,y:115,width:750,height:66,
    fill:"#f5fbff",keyframes:[
      {time:0,x:480,y:75,opacity:0},{time:1,x:480,y:115,opacity:1},
      {time:5,x:480,y:115,opacity:1},{time:6,x:480,y:90,opacity:0}
    ]};
  const fish = {...createStudioObject("fish"),id:"fish-01",name:"Coral fish",
    x:190,y:300,width:220,height:125,fill:"#ffba67",
    keyframes:[{time:0,x:-150,y:340,rotation:-4},
      {time:3,x:500,y:285,rotation:2},{time:6,x:1120,y:310,rotation:-3}]};
  const little = {...createStudioObject("fish"),id:"fish-02",name:"Blue fish",
    x:780,y:370,width:135,height:78,fill:"#8ce8ed",
    keyframes:[{time:0,x:1030,y:380,rotation:0},
      {time:6,x:190,y:345,rotation:0}]};
  const bubbles = [0,1,2,3,4].map(i=>({
    ...createStudioObject("circle",i),id:"bubble-"+i,name:"Air bubble",
    x:130+i*155,y:480+i%2*20,width:14+i*6,height:14+i*6,opacity:.45,
    fill:"#9ce9ff",keyframes:[{time:0,y:550+i*35},{time:6,y:-70-i*35}],
  }));
  sea.objects=[heading, fish, little, ...bubbles];
  const two=createStudioScene(1);two.title="02 · A living ocean";two.duration=6;
  two.background="#147a8a";two.background2="#083b62";
  two.objects=[
    {...createStudioObject("text"),id:"t-2",name:"Main message",text:"Small movements. Big stories.",
      x:490,y:120,width:800,height:70,fill:"#ffffff",
      keyframes:[{time:0,opacity:0,y:85},{time:1.2,opacity:1,y:120}]},
    ...[0,1,2,3,4].map(i=>({...createStudioObject("seaweed",i),
      id:"plant-"+i,name:"Sea grass "+(i+1),x:90+i*195,y:490,
      height:155+i%3*60,width:65,fill:i%2?"#46d7a6":"#6be4c2",
      keyframes:[{time:0,rotation:-5},{time:3,rotation:6},{time:6,rotation:-5}]})),
    {...createStudioObject("fish"),id:"f-3",name:"Golden fish",
      x:500,y:320,width:260,height:150,fill:"#ffbf69",
      keyframes:[{time:0,x:1100},{time:6,x:-180}]}
  ];
  const end=createStudioScene(2);end.title="03 · The ending";end.duration=4;
  end.background="#272c60";end.background2="#090f2d";
  end.objects=[
    {...createStudioObject("circle"),id:"orb",name:"Orb",x:480,y:280,
      width:280,height:280,fill:"#52c6e6",
      keyframes:[{time:0,scale:0.2,opacity:0},{time:1.5,scale:1,opacity:.8},
        {time:4,scale:1.15,opacity:.7}]},
    {...createStudioObject("text"),id:"outro",name:"Closing title",
      x:480,y:265,width:800,height:100,text:"DOT Scene Studio",
      fill:"#ffffff",keyframes:[{time:0,scale:.7,opacity:0},
      {time:1.5,scale:1,opacity:1}]}
  ];
  return {format:"dot-scene-studio",version:1,title:"The Living Ocean",
    width:STUDIO_DEFAULT_OUTPUT.width,height:STUDIO_DEFAULT_OUTPUT.height,
    fps:STUDIO_DEFAULT_FPS,scenes:[sea,two,end]};
}
