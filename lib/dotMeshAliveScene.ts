import {
  compileDotHybridMeshScene,
  type DotHybridMeshPartSpec,type DotHybridMeshScene,
  type DotHybridObjectPose,type DotHybridPoseProvider,
} from "@/lib/dotHybridMeshScene";
import {dotMeshRecipeBounds} from "@/lib/dotMeshG4Recipes";
import type {DotVec2} from "@/lib/dotMeshGeometry";

/**
 * Mesh-native DOT Alive ambient aquarium.
 * Unlike the old DOT dot morph renderer, every fish body, fin,
 * tail, eye, bubble and reef shape is indexed triangle geometry.
 * Zero DOT particles, zero provider calls, no legacy DOT Engine.
 */
const ellipse=(cx:number,cy:number,rx:number,ry:number):DotVec2[]=>
  Array.from({length:32},(_,i)=>{
    const angle=i*2*Math.PI/32;
    return {x:cx+rx*Math.cos(angle),y:cy+ry*Math.sin(angle)};
  });
const pt=(x:number,y:number):DotVec2=>({x,y});
const part=(
  id:string,objectId:string,color:string,layer:number,
  shape:DotHybridMeshPartSpec["shape"],alpha=0.9,
):DotHybridMeshPartSpec=>({
  id,objectId,color,dotColor:color,layer,shape,
  alpha,particles:0,
});
interface Fish {
  readonly id:string;readonly x:number;readonly y:number;
  readonly rx:number;readonly ry:number;
  readonly color:string;readonly fin:string;
}
const FISH:readonly Fish[]=[
  {id:"whale",x:205,y:145,rx:63,ry:30,
    color:"#4986aa",fin:"#356784"},
  {id:"fish-one",x:103,y:215,rx:28,ry:15,
    color:"#62b9ac",fin:"#317c8f"},
  {id:"fish-two",x:338,y:99,rx:29,ry:14,
    color:"#7aadc9",fin:"#436d94"},
  {id:"fish-three",x:353,y:240,rx:24,ry:12,
    color:"#d6ad72",fin:"#977858"},
];
const PHASES:Readonly<Record<string,number>>={
  whale:0,"fish-one":1.6,"fish-two":3.2,"fish-three":4.7,
};
export interface DotMeshAliveDemo {
  readonly scene:DotHybridMeshScene;
  readonly pose:DotHybridPoseProvider;
  readonly envelope:{
    readonly minX:number;readonly maxX:number;
    readonly minY:number;readonly maxY:number;
  };
}
export function buildDotMeshAliveScene():DotMeshAliveDemo{
  const objects=FISH.map(fish=>({
    id:fish.id,label:fish.id==="whale"?"Blue whale":"Swimming fish",
    pivot:pt(fish.x,fish.y),
  }));
  objects.push(
    {id:"reef",label:"Coral reef",pivot:pt(245,297)},
    {id:"bubble-one",label:"Air bubble",pivot:pt(90,125)},
    {id:"bubble-two",label:"Air bubble",pivot:pt(390,166)},
  );
  const specs:DotHybridMeshPartSpec[]=[];
  for(const fish of FISH){
    const {id,x,y,rx,ry,color,fin}=fish;
    specs.push(
      part(id+"-tail",id,fin,2,{
        type:"polygon",points:[
          pt(x-rx*.73,y),pt(x-rx-20,y-ry*.9),
          pt(x-rx-20,y+ry*.9),
        ],
      }),
      part(id+"-body",id,color,3,{
        type:"polygon",points:ellipse(x,y,rx,ry),
      }),
      part(id+"-dorsal",id,fin,4,{
        type:"polygon",points:[
          pt(x-rx*.13,y-ry*.8),
          pt(x-rx*.4,y-ry*1.35),
          pt(x+rx*.27,y-ry*.8),
        ],
      }),
      part(id+"-eye",id,"#e8f6fa",5,{
        type:"disk",center:pt(x+rx*.54,y-ry*.17),radius:2.8,
      }),
      part(id+"-pupil",id,"#061c28",6,{
        type:"disk",center:pt(x+rx*.54+1,y-ry*.17),radius:1.3,
      }),
    );
  }
  specs.push(
    part("reef-left","reef","#225a5c",1,{
      type:"bezier-ribbon",
      points:[
        pt(185,305),pt(178,278),pt(190,262),pt(179,245),
      ],thickness:6,segments:24,
    },.48),
    part("reef-center","reef","#2b7266",1,{
      type:"bezier-ribbon",
      points:[
        pt(255,316),pt(248,296),pt(273,277),pt(267,258),
      ],thickness:7,segments:24,
    },.52),
    part("reef-right","reef","#255e72",1,{
      type:"bezier-ribbon",
      points:[
        pt(310,311),pt(320,293),pt(305,277),pt(324,266),
      ],thickness:6,segments:24,
    },.42),
    part("bubble-one-outline","bubble-one","#a4dbe8",1,{
      type:"annulus",center:pt(90,125),
      outerRadius:5,innerRadius:3.9,segments:24,
    },.5),
    part("bubble-two-outline","bubble-two","#a4dbe8",1,{
      type:"annulus",center:pt(390,166),
      outerRadius:6,innerRadius:4.9,segments:24,
    },.4),
  );
  const scene=compileDotHybridMeshScene({objects,parts:specs});
  const pose:DotHybridPoseProvider=(id,elapsedMs):DotHybridObjectPose=>{
    const t=elapsedMs/10000*2*Math.PI;
    if(id==="bubble-one"||id==="bubble-two"){
      const shift=id==="bubble-one"?0:2.1;
      return {dx:2*Math.sin(t+shift),dy:5*Math.sin(t+shift),
        rotation:0};
    }
    if(id==="reef")return {dx:0,dy:0,rotation:0};
    const phase=PHASES[id]??0;
    const factor=id==="whale"?0.55:1;
    return {
      dx:12*factor*Math.sin(t+phase),
      dy:3*factor*Math.sin(2*t+phase),
      rotation:.025*Math.sin(t+phase),
    };
  };
  const envelope=dotMeshRecipeBounds(scene,pose,10000);
  if(scene.particleCount!==0||scene.providerRequests!==0){
    throw new RangeError("DOT mesh-native home accidentally enabled DOT particles");
  }
  return {scene,pose,envelope};
}
