import {
  compileDotMeshRecipe,dotMeshRecipePoseProvider,
  type DotMeshRecipeV1,type DotMeshRecipeResult,
} from "@/lib/dotMeshG4Recipes";
import {dotMeshG4Recipe} from "@/lib/dotMeshG4Examples";
import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import {
  dotCreateMesh2D,type DotVec2,
} from "@/lib/dotMeshGeometry";
import type {
  DotHybridMeshScene,DotHybridMeshPart,DotHybridPoseProvider,
  DotHybridObjectPose,
} from "@/lib/dotHybridMeshScene";

/**
 * G5.1 OFFLINE: model-neutral animation language interpreted by DOT Engine.
 *
 * The THREE authored demonstration plans prove meaningful timed motion
 * without making a Gemini call. They are not presented as AI-produced
 * motion. A later provider adapter can propose this exact limited schema.
 *
 * Gear rotations are kinematically synchronized; the pulley has a
 * length-conserving cable with two continuously remeshed spans; pipe flow
 * is a teaching-direction cue, NOT a fluid dynamics simulation.
 */
export const DOT_MESH_G51_DURATION_MS=10_000;
export type DotMeshG51Operation =
  | {readonly kind:"gear-drive";readonly drivingId:"drive";
      readonly idlerId:"idler";readonly outputId:"output"}
  | {readonly kind:"pulley-lift";readonly handleId:"handle";
      readonly loadId:"load";readonly leftPort:"wheel-left";
      readonly rightPort:"wheel-right";readonly handlePort:"handle-top";
      readonly loadPort:"weight-top";readonly distance:number}
  | {readonly kind:"branch-flow";readonly inletPort:"inlet";
      readonly junctionPort:"junction-center";
      readonly upperPort:"upper-outlet";readonly lowerPort:"lower-outlet"};
export interface DotMeshG51Beat {
  readonly id:"identify"|"actuate"|"explain"|"review";
  readonly startMs:number;readonly endMs:number;
  readonly caption:string;
}
export interface DotMeshG51Plan {
  readonly format:"dot-mesh-animation";
  readonly version:1;
  readonly topic:DotMeshG5Topic;
  readonly durationMs:10000;
  readonly operation:DotMeshG51Operation;
  readonly beats:readonly DotMeshG51Beat[];
}
export interface DotMeshG51Envelope {
  readonly minX:number;readonly maxX:number;
  readonly minY:number;readonly maxY:number;
}
export interface DotMeshG51Compiled {
  readonly plan:DotMeshG51Plan;
  readonly recipe:DotMeshRecipeV1;
  readonly geometry:DotMeshRecipeResult;
  readonly envelope:DotMeshG51Envelope;
  readonly checkedFrames:number;
}
export interface DotMeshG51Metrics {
  readonly leftCableLength?:number;
  readonly rightCableLength?:number;
  readonly totalCableLength?:number;
  readonly handleDy?:number;
  readonly loadDy?:number;
  readonly arrowCenters?:readonly DotVec2[];
}
export interface DotMeshG51Frame {
  readonly scene:DotHybridMeshScene;
  readonly pose:DotHybridPoseProvider;
  readonly beat:DotMeshG51Beat;
  readonly metrics:DotMeshG51Metrics;
}
const B:DotMeshG51Beat[]=[
  {id:"identify",startMs:0,endMs:1500,
    caption:"Identify the connected components and the direction of motion."},
  {id:"actuate",startMs:1500,endMs:5200,
    caption:"Watch the input motion begin and propagate through the assembly."},
  {id:"explain",startMs:5200,endMs:7700,
    caption:"Observe how connected parts respond to the same mechanical action."},
  {id:"review",startMs:7700,endMs:10000,
    caption:"Review the full mechanism as it returns to its starting state."},
];
const beats=(texts:readonly [string,string,string,string]):readonly DotMeshG51Beat[] =>
  B.map((beat,i)=>({...beat,caption:texts[i]}));
export const DOT_MESH_G51_PLANS:Readonly<Record<DotMeshG5Topic,DotMeshG51Plan>>={
  gearbox:{
    format:"dot-mesh-animation",version:1,topic:"gearbox",
    durationMs:10000,
    operation:{kind:"gear-drive",drivingId:"drive",
      idlerId:"idler",outputId:"output"},
    beats:beats([
      "Identify the input gear, middle idler, and output gear.",
      "The drive turns; the meshing idler must rotate in the opposite direction.",
      "The output turns with the idler's opposite direction and a tooth-count speed ratio.",
      "Follow all three gears as one synchronized transmission.",
    ]),
  },
  pulley:{
    format:"dot-mesh-animation",version:1,topic:"pulley",
    durationMs:10000,
    operation:{kind:"pulley-lift",handleId:"handle",loadId:"load",
      leftPort:"wheel-left",rightPort:"wheel-right",
      handlePort:"handle-top",loadPort:"weight-top",distance:24},
    beats:beats([
      "The cable runs over the fixed wheel between the handle and weight.",
      "Pull the handle down: the connected weight rises.",
      "Both cable spans change length, but their total length stays constant.",
      "Release the handle and the demonstration returns to its original position.",
    ]),
  },
  "pipe-network":{
    format:"dot-mesh-animation",version:1,topic:"pipe-network",
    durationMs:10000,
    operation:{kind:"branch-flow",inletPort:"inlet",
      junctionPort:"junction-center",upperPort:"upper-outlet",
      lowerPort:"lower-outlet"},
    beats:beats([
      "The inlet leads into a central branching junction.",
      "A moving mesh arrow shows a possible incoming flow direction.",
      "Two mesh arrows show how flow could continue into either branch.",
      "These arrows explain connectivity, not real fluid pressure or velocity.",
    ]),
  },
};
const sameKeys=(v:unknown,fields:readonly string[])=>{
  if(!v||typeof v!=="object"||Array.isArray(v)){
    throw new RangeError("DOT G5.1 animation plan requires an object");
  }
  const keys=Object.keys(v);
  if(keys.length!==fields.length||keys.some(k=>!fields.includes(k))){
    throw new RangeError("DOT G5.1 unexpected or missing plan fields");
  }
};
const finite=(n:unknown)=>typeof n==="number"&&Number.isFinite(n);
const point=(p:DotVec2):DotVec2=>({x:p.x,y:p.y});
const add=(p:DotVec2,x=0,y=0):DotVec2=>({x:p.x+x,y:p.y+y});
const len=(a:DotVec2,b:DotVec2)=>Math.hypot(b.x-a.x,b.y-a.y);
const mix=(a:DotVec2,b:DotVec2,t:number):DotVec2=>({
  x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,
});
const ease=(v:number)=>{
  const t=Math.max(0,Math.min(1,v));
  return t*t*(3-2*t);
};
function amount(ms:number):number {
  if(ms<1500)return 0;
  if(ms<6200)return ease((ms-1500)/4700);
  if(ms<7400)return 1;
  if(ms<9700)return 1-ease((ms-7400)/2300);
  return 0;
}
const color="#edc78e";
function overlay(
  id:string,owner:string,mesh:DotHybridMeshPart["mesh"],layer=14,
):DotHybridMeshPart{
  return {id,objectId:owner,mesh,color,dotColor:color,alpha:.94,
    layer,dots:[]};
}
function arrow(a:DotVec2,b:DotVec2,pct:number):DotHybridMeshPart{
  const center=mix(a,b,pct);
  const radians=Math.atan2(b.y-a.y,b.x-a.x);
  const c=Math.cos(radians),s=Math.sin(radians);
  const local=[{x:7,y:0},{x:-5,y:-4},{x:-5,y:4}] as const;
  const vertices=local.map(p=>({
    x:center.x+p.x*c-p.y*s,
    y:center.y+p.x*s+p.y*c,
  })) as [DotVec2,DotVec2,DotVec2];
  return overlay("direction-arrow-"+String(Math.round(pct*100)),
    "flow-overlay",dotCreateMesh2D({type:"polygon",points:vertices}));
}
function validate(plan:DotMeshG51Plan,recipe:DotMeshRecipeV1):void {
  sameKeys(plan,["format","version","topic","durationMs","operation","beats"]);
  if(plan.format!=="dot-mesh-animation"||plan.version!==1||
     plan.durationMs!==DOT_MESH_G51_DURATION_MS||
     plan.topic!==recipe.id||
     !["gearbox","pulley","pipe-network"].includes(plan.topic)){
    throw new RangeError("DOT G5.1 unsupported animation topic/version");
  }
  if(!Array.isArray(plan.beats)||plan.beats.length!==4){
    throw new RangeError("DOT G5.1 requires exactly four explanation beats");
  }
  for(let i=0;i<plan.beats.length;i++){
    const beat=plan.beats[i];
    sameKeys(beat,["id","startMs","endMs","caption"]);
    if(beat.id!==B[i].id||beat.startMs!==B[i].startMs||
       beat.endMs!==B[i].endMs||
       typeof beat.caption!=="string"||
       beat.caption.length<12||beat.caption.length>170||
       /[<>{}\u0000-\u001f\u007f]/.test(beat.caption)){
      throw new RangeError("DOT G5.1 invalid timed explanation beat");
    }
  }
  const op=plan.operation;
  if(!op||typeof op!=="object"){
    throw new RangeError("DOT G5.1 invalid animation operation");
  }
  if(plan.topic==="gearbox"){
    sameKeys(op,["kind","drivingId","idlerId","outputId"]);
    if(op.kind!=="gear-drive"||op.drivingId!=="drive"||
       op.idlerId!=="idler"||op.outputId!=="output"){
      throw new RangeError("DOT G5.1 invalid gear operation");
    }
    if(recipe.rotations.length!==3||
       !["drive","idler","output"].every(id=>
         recipe.rotations.some(r=>r.objectId===id))){
      throw new RangeError("DOT G5.1 gears lack synchronized motion");
    }
  }else if(plan.topic==="pulley"){
    sameKeys(op,["kind","handleId","loadId","leftPort","rightPort",
      "handlePort","loadPort","distance"]);
    if(op.kind!=="pulley-lift"||op.handleId!=="handle"||
       op.loadId!=="load"||op.leftPort!=="wheel-left"||
       op.rightPort!=="wheel-right"||op.handlePort!=="handle-top"||
       op.loadPort!=="weight-top"||
       !finite(op.distance)||op.distance<2||op.distance>32){
      throw new RangeError("DOT G5.1 invalid pulley operation");
    }
    for(const [id,from,to] of [
      ["left-cable","wheel-left","handle-top"],
      ["right-cable","wheel-right","weight-top"],
    ]){
      const p=recipe.parts.find(x=>x.id===id);
      if(!p||p.shape.kind!=="bar"||
         p.shape.fromPort!==from||p.shape.toPort!==to){
        throw new RangeError("DOT G5.1 pulley cable topology invalid");
      }
    }
  }else{
    sameKeys(op,["kind","inletPort","junctionPort","upperPort","lowerPort"]);
    if(op.kind!=="branch-flow"||op.inletPort!=="inlet"||
       op.junctionPort!=="junction-center"||
       op.upperPort!=="upper-outlet"||op.lowerPort!=="lower-outlet"){
      throw new RangeError("DOT G5.1 invalid pipe-flow operation");
    }
    const pairs=[["inlet","junction-center"],["junction-center","upper-outlet"],
      ["junction-center","lower-outlet"]];
    for(const [from,to] of pairs){
      if(!recipe.parts.some(p=>p.shape.kind==="tube-walls"&&
         p.shape.fromPort===from&&p.shape.toPort===to)){
        throw new RangeError("DOT G5.1 missing directed pipe connection");
      }
    }
  }
}
function frame(
  compiled:Pick<DotMeshG51Compiled,"plan"|"recipe"|"geometry">,
  ms:number,
):DotMeshG51Frame {
  if(!finite(ms)||ms<0||ms>DOT_MESH_G51_DURATION_MS){
    throw new RangeError("DOT G5.1 time outside animation loop");
  }
  const t=ms===DOT_MESH_G51_DURATION_MS?0:ms;
  const beat=compiled.plan.beats.find(b=>t>=b.startMs&&t<b.endMs)!;
  const {plan,geometry}=compiled;
  const shift=new Map<string,DotHybridObjectPose>();
  const basePose=dotMeshRecipePoseProvider(compiled.recipe,DOT_MESH_G51_DURATION_MS);
  let parts:readonly DotHybridMeshPart[]=geometry.scene.parts;
  let objects=geometry.scene.objects;
  let metrics:DotMeshG51Metrics={};
  if(plan.operation.kind==="pulley-lift"){
    const p=geometry.ports;
    const leftStart=p[plan.operation.leftPort];
    const rightStart=p[plan.operation.rightPort];
    const handle=p[plan.operation.handlePort];
    const load=p[plan.operation.loadPort];
    const startLeft=len(leftStart,handle);
    const startRight=len(rightStart,load);
    const total=startLeft+startRight;
    const handleDy=plan.operation.distance*amount(t);
    const currentHandle=add(handle,0,handleDy);
    const leftCableLength=len(leftStart,currentHandle);
    const remaining=total-leftCableLength;
    const xDifference=load.x-rightStart.x;
    if(remaining<=Math.abs(xDifference)+2){
      throw new RangeError("DOT G5.1 pulley has insufficient free cable");
    }
    const currentLoad={x:load.x,
      y:rightStart.y+Math.sqrt(remaining**2-xDifference**2)};
    const loadDy=currentLoad.y-load.y;
    const rightCableLength=len(rightStart,currentLoad);
    if(Math.abs(leftCableLength+rightCableLength-total)>1e-6){
      throw new RangeError("DOT G5.1 rope length conservation failure");
    }
    shift.set(plan.operation.handleId,{dx:0,dy:handleDy,rotation:0});
    shift.set(plan.operation.loadId,{dx:0,dy:loadDy,rotation:0});
    parts=geometry.scene.parts.map(part=>{
      if(part.id==="left-cable")return {...part,
        mesh:dotCreateMesh2D({type:"capsule",
          from:leftStart,to:currentHandle,thickness:3.4})};
      if(part.id==="right-cable")return {...part,
        mesh:dotCreateMesh2D({type:"capsule",
          from:rightStart,to:currentLoad,thickness:3.4})};
      return part;
    });
    metrics={handleDy,loadDy,leftCableLength,rightCableLength,
      totalCableLength:total};
  }
  if(plan.operation.kind==="branch-flow"){
    const p=geometry.ports;
    const arrows:DotHybridMeshPart[]=[];
    const centers:DotVec2[]=[];
    const step=(id:string,a:DotVec2,b:DotVec2,ratio:number)=>{
      const pct=.16+.7*ratio;
      const q=arrow(a,b,pct);
      arrows.push({...q,id});
      centers.push(mix(a,b,pct));
    };
    if(beat.id==="actuate"){
      const ratio=ease((t-1500)/(5200-1500));
      step("incoming-direction",p["inlet"],p["junction-center"],ratio);
    }else if(beat.id==="explain"){
      const ratio=ease((t-5200)/(7700-5200));
      step("upper-direction",p["junction-center"],p["upper-outlet"],ratio);
      step("lower-direction",p["junction-center"],p["lower-outlet"],ratio);
    }else if(beat.id==="review"){
      step("incoming-direction",p["inlet"],p["junction-center"],.7);
      step("upper-direction",p["junction-center"],p["upper-outlet"],.75);
      step("lower-direction",p["junction-center"],p["lower-outlet"],.75);
    }
    if(arrows.length){
      objects=[...objects,{id:"flow-overlay",
        label:"Flow direction illustration",pivot:{x:0,y:0}}];
      parts=[...parts,...arrows];
    }
    metrics={arrowCenters:centers};
  }
  const pose:DotHybridPoseProvider=(id,time)=>
    shift.get(id)??basePose(id,time);
  const scene:DotHybridMeshScene={
    ...geometry.scene,objects,parts,
    triangleCount:parts.reduce((sum,p)=>sum+p.mesh.indices.length/3,0),
  };
  return {scene,pose,beat,metrics};
}
function measureBounds(sample:DotMeshG51Frame,t:number):DotMeshG51Envelope{
  const lookup=new Map(sample.scene.objects.map(o=>[o.id,o]));
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const part of sample.scene.parts){
    const object=lookup.get(part.objectId);
    if(!object)throw new RangeError("DOT G5.1 unknown animated object");
    const p=sample.pose(object.id,t),c=Math.cos(p.rotation),s=Math.sin(p.rotation);
    for(const v of part.mesh.vertices){
      const dx=v.x-object.pivot.x,dy=v.y-object.pivot.y;
      const x=object.pivot.x+p.dx+dx*c-dy*s;
      const y=object.pivot.y+p.dy+dx*s+dy*c;
      if(![x,y].every(Number.isFinite)||
         x<-.00001||y<-.00001||x>480.00001||y>360.00001){
        throw new RangeError("DOT G5.1 animated mesh leaves design stage");
      }
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
  }
  return {minX,maxX,minY,maxY};
}
export function compileDotMeshG51Animation(
  recipe:DotMeshRecipeV1,plan:DotMeshG51Plan,
):DotMeshG51Compiled{
  validate(plan,recipe);
  const geometry=compileDotMeshRecipe(recipe);
  if(geometry.scene.providerRequests!==0||geometry.scene.particleCount!==0){
    throw new RangeError("DOT G5.1 requires mesh-only geometry");
  }
  const stub={plan,recipe,geometry};
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  const times=new Set<number>([0,1499,1500,5199,5200,6199,
    6200,7399,7400,7699,7700,9699,9700,9999]);
  for(let t=0;t<10000;t+=200)times.add(t);
  for(const t of [...times].sort((a,b)=>a-b)){
    const bounds=measureBounds(frame(stub,t),t);
    minX=Math.min(minX,bounds.minX);maxX=Math.max(maxX,bounds.maxX);
    minY=Math.min(minY,bounds.minY);maxY=Math.max(maxY,bounds.maxY);
  }
  return {plan,recipe,geometry,envelope:{minX,maxX,minY,maxY},
    checkedFrames:times.size};
}
export function buildDotMeshG51Demo(topic:DotMeshG5Topic):DotMeshG51Compiled{
  if(!Object.hasOwn(DOT_MESH_G51_PLANS,topic)){
    throw new RangeError("DOT G5.1 unknown offline animation category");
  }
  return compileDotMeshG51Animation(dotMeshG4Recipe(topic),
    DOT_MESH_G51_PLANS[topic]);
}
export function sampleDotMeshG51Frame(
  demo:DotMeshG51Compiled,ms:number,
):DotMeshG51Frame{return frame(demo,ms);}
