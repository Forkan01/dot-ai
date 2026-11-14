import type { DotMeshPrimitive2D, DotVec2 } from "@/lib/dotMeshGeometry";
import {
  compileDotHybridMeshScene,
  type DotHybridMeshPartSpec, type DotHybridMeshSceneSpec,
  type DotHybridObjectPose,
} from "@/lib/dotHybridMeshScene";

const WHEEL: DotVec2={x:310,y:192};
const PIVOT: DotVec2={x:310,y:103};
const c={
  tire:"#182f3f", rim:"#7799ae", spoke:"#a5cad7",
  metal:"#657f8f", cable:"#506d81", lever:"#a9bfd0",
  pad:"#a63842", wheelDots:"#96e2ff", redDots:"#ffa0a5",
};
const part=(
  id:string,objectId:string,shape:DotMeshPrimitive2D,
  color:string,dotColor:string,particles:number,
  layer:number,alpha=.88,
): DotHybridMeshPartSpec => ({
  id,objectId,shape,color,dotColor,particles,layer,alpha,
});
const capsule=(from:DotVec2,to:DotVec2,thickness:number):DotMeshPrimitive2D=>
  ({type:"capsule",from,to,thickness,segments:32});
const rect=(center:DotVec2,width:number,height:number,angle=0):DotMeshPrimitive2D=>
  ({type:"rectangle",center,width,height,angle});
const ring=(center:DotVec2,outerRadius:number,innerRadius:number):DotMeshPrimitive2D=>
  ({type:"annulus",center,outerRadius,innerRadius,segments:96});

const spokes=Array.from({length:10},(_,i)=>{
  const angle=i*2*Math.PI/10;
  return part("wheel-spoke-"+i,"wheel",
    capsule(
      {x:WHEEL.x+12*Math.cos(angle),y:WHEEL.y+12*Math.sin(angle)},
      {x:WHEEL.x+57*Math.cos(angle),y:WHEEL.y+57*Math.sin(angle)},
      2.6,
    ),
    c.spoke,"#dcf8ff",28,4,.85,
  );
});
const parts: DotHybridMeshPartSpec[]=[
  part("tire","wheel",ring(WHEEL,72,64),c.tire,c.wheelDots,220,2,.96),
  part("rim","wheel",ring(WHEEL,63,58),c.rim,"#cff2ff",180,3,.87),
  ...spokes,
  part("axle","wheel",{type:"disk",center:WHEEL,radius:10,segments:32},
    c.spoke,"#fff3e8",65,5,.93),
  part("frame-head","frame",rect({x:310,y:72},82,10),
    c.metal,"#bcd3df",38,5,.81),
  part("frame-stem","frame",capsule({x:310,y:75},PIVOT,9),
    c.metal,"#c9edf5",30,5,.83),
  part("frame-clamp","frame",capsule({x:283,y:78},{x:336,y:78},4),
    c.spoke,"#defbff",28,5,.84),
  part("caliper-left-1","caliper",capsule(PIVOT,{x:269,y:123},7),
    c.metal,"#b5ecff",36,7,.87),
  part("caliper-left-2","caliper",capsule({x:269,y:123},{x:239,y:151},7),
    c.metal,"#b5ecff",36,7,.87),
  part("caliper-left-3","caliper",capsule({x:239,y:151},{x:220,y:192},6),
    c.metal,"#b5ecff",38,7,.87),
  part("caliper-right-1","caliper",capsule(PIVOT,{x:351,y:123},7),
    c.metal,"#b5ecff",36,7,.87),
  part("caliper-right-2","caliper",capsule({x:351,y:123},{x:383,y:151},7),
    c.metal,"#b5ecff",36,7,.87),
  part("caliper-right-3","caliper",capsule({x:383,y:151},{x:403,y:192},6),
    c.metal,"#b5ecff",38,7,.87),
  part("caliper-bolt","caliper",{type:"disk",center:PIVOT,radius:8,segments:32},
    c.spoke,"#e0f7ff",44,8,.96),
  part("lever-body","lever",rect({x:105,y:84},67,10,-13),
    c.lever,"#e7f8ff",100,8,.94),
  part("lever-pivot","lever",{type:"disk",center:{x:77,y:90},radius:7,segments:24},
    c.metal,"#c1efff",28,9,.88),
  part("lever-housing","frame",rect({x:68,y:82},44,8,5),
    c.metal,"#adcada",28,4,.89),
  part("cable-1","cable",capsule({x:126,y:76},{x:180,y:81},3.6),
    c.cable,"#e2f4fc",37,3,.9),
  part("cable-2","cable",capsule({x:180,y:81},{x:251,y:91},3.6),
    c.cable,"#e2f4fc",37,3,.9),
  part("cable-3","cable",capsule({x:251,y:91},PIVOT,3.6),
    c.cable,"#e2f4fc",37,3,.9),
  part("left-pad","left-pad",rect({x:214,y:192},16,43),
    c.pad,c.redDots,108,11,.96),
  part("right-pad","right-pad",rect({x:406,y:192},16,43),
    c.pad,c.redDots,108,11,.96),
];

export const DOT_MESH_BRAKE_SCENE: DotHybridMeshSceneSpec={
  objects:[
    {id:"wheel",label:"Wheel / rim",pivot:WHEEL},
    {id:"frame",label:"Support",pivot:PIVOT},
    {id:"caliper",label:"Caliper",pivot:PIVOT},
    {id:"lever",label:"Brake lever",pivot:{x:77,y:90}},
    {id:"cable",label:"Cable",pivot:{x:180,y:81}},
    {id:"left-pad",label:"Left brake pad",pivot:{x:214,y:192}},
    {id:"right-pad",label:"Right brake pad",pivot:{x:406,y:192}},
  ],
  parts,
};

export const DOT_MESH_BRAKE_DURATION_MS=11500;
export interface DotMeshBrakeFrame {
  readonly elapsedMs:number;
  readonly caption:string;
  readonly phase:"wheel"|"lever"|"cable"|"contact"|"stopped"|"release";
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{
  const u=clamp(n);return u*u*(3-2*u);
};
export function sampleDotMeshBrakeFrame(time:number):DotMeshBrakeFrame {
  if(!Number.isFinite(time)||time<0)throw new RangeError("DOT hybrid clock invalid");
  const t=time%DOT_MESH_BRAKE_DURATION_MS;
  if(t<2200)return {elapsedMs:t,phase:"wheel",caption:"The spoke wheel rotates while the brake pads are apart."};
  if(t<3300)return {elapsedMs:t,phase:"lever",caption:"The rider pulls the brake lever."};
  if(t<4300)return {elapsedMs:t,phase:"cable",caption:"Cable tension reaches the caliper arms."};
  if(t<6600)return {elapsedMs:t,phase:"contact",caption:"The pads squeeze the rim and friction slows the wheel."};
  if(t<9200)return {elapsedMs:t,phase:"stopped",caption:"The wheel stops as the brake pads hold the rim."};
  return {elapsedMs:t,phase:"release",caption:"Releasing the lever opens the pads again."};
}
export function dotMeshBrakePose(objectId:string,time:number):DotHybridObjectPose {
  if(!Number.isFinite(time)||time<0)throw new RangeError("DOT hybrid pose clock invalid");
  const t=time%DOT_MESH_BRAKE_DURATION_MS;
  const engage=smooth((t-4300)/1700);
  const release=smooth((t-9200)/1600);
  const contact=engage*(1-release);
  const padDisplacement=15*contact;
  if(objectId==="left-pad")return {dx:padDisplacement,dy:0,rotation:0};
  // Preserve canonical +0 at rest: -0 fails strict Object.is equality.
  if(objectId==="right-pad")return {
    dx:padDisplacement===0?0:-padDisplacement,dy:0,rotation:0,
  };
  if(objectId==="lever")return {dx:0,dy:0,rotation:-.19*smooth((t-2200)/950)*(1-release)};
  if(objectId==="wheel"){
    let rotation:number;
    if(t<3200)rotation=4*Math.PI*t/3200;
    else if(t<6600){
      const u=(t-3200)/3400;
      rotation=4*Math.PI+2*Math.PI*(2*u-u*u);
    }else rotation=6*Math.PI;
    return {dx:0,dy:0,rotation};
  }
  return {dx:0,dy:0,rotation:0};
}

/** Explicit sample click triggers this pure compilation, never page import. */
export function buildDotMeshBrakeScene() {
  return compileDotHybridMeshScene(DOT_MESH_BRAKE_SCENE);
}
