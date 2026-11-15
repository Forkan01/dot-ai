import type {DotRecipePart} from "@/lib/dotMeshG4Recipes";

/**
 * DOT Engine reusable semantic shape grammar, V1.
 *
 * This is the bridge between a SMALL model-authored semantic plan and the
 * bounded G4 typed-mesh compiler. It never executes provider-authored mesh
 * data, raw vertices, source code or arbitrary rendering instructions.
 * Each concept becomes a COMPOSITE object assembled from trusted shapes.
 */
export const DOT_SEMANTIC_VISUALS=[
  "ellipse","hexagon","box","diamond","triangle","capsule","ring","gear",
] as const;
export type DotSemanticVisual=typeof DOT_SEMANTIC_VISUALS[number];
export type DotSemanticRole="source"|"process"|"result"|"context";
export type DotSemanticRelationKind=
  "flow"|"influence"|"sequence"|"link";
type P={readonly x:number;readonly y:number};
const CENTER={x:0,y:0} as const;
const PALETTE:Readonly<Record<DotSemanticRole,string>>={
  source:"#72c9b1",process:"#bf95e0",
  result:"#e7c36f",context:"#6ba9d5",
};
const ACCENT="#6689a8";
const DEFAULT:Readonly<Record<DotSemanticRole,DotSemanticVisual>>={
  source:"ellipse",process:"hexagon",
  result:"box",context:"diamond",
};

export function dotSemanticDefaultVisual(role:DotSemanticRole):DotSemanticVisual{
  return DEFAULT[role];
}
export function isDotSemanticVisual(v:unknown):v is DotSemanticVisual{
  return typeof v==="string"&&
    (DOT_SEMANTIC_VISUALS as readonly string[]).includes(v);
}
export function composeDotSemanticObject(
  ownerId:string,role:DotSemanticRole,index:number,
  requestedVisual?:DotSemanticVisual,
):readonly DotRecipePart[]{
  const shape=requestedVisual??DEFAULT[role];
  const base={id:"shape-"+index,ownerId,
    color:PALETTE[role],layer:3};
  const accent={id:"detail-"+index,ownerId,
    color:ACCENT,layer:4};
  const fill:DotRecipePart=(()=>{
    switch(shape){
      case "ellipse":return {...base,
        shape:{kind:"ellipse",center:CENTER,radiusX:28,radiusY:20}};
      case "hexagon":return {...base,
        shape:{kind:"polygon",points:[
          {x:-26,y:0},{x:-13,y:-23},{x:13,y:-23},
          {x:26,y:0},{x:13,y:23},{x:-13,y:23},
        ]}};
      case "box":return {...base,
        shape:{kind:"box",center:CENTER,width:52,height:40,angle:0}};
      case "diamond":return {...base,
        shape:{kind:"polygon",points:[
          {x:0,y:-27},{x:28,y:0},
          {x:0,y:27},{x:-28,y:0},
        ]}};
      case "triangle":return {...base,
        shape:{kind:"polygon",points:[
          {x:0,y:-28},{x:28,y:23},{x:-28,y:23},
        ]}};
      case "capsule":return {...base,
        shape:{kind:"capsule",from:{x:-17,y:0},
          to:{x:17,y:0},thickness:34}};
      case "ring":return {...base,
        shape:{kind:"ring",center:CENTER,
          outerRadius:28,innerRadius:20}};
      case "gear":return {...base,
        shape:{kind:"gear",center:CENTER,teeth:12,module:2,
          boreRadius:4,phase:0}};
    }
  })() as DotRecipePart;
  const detail:DotRecipePart=shape==="box"||shape==="capsule"
    ?{...accent,shape:{kind:"box",center:CENTER,
      width:20,height:4,angle:0}}
    :shape==="ring"
      ?{...accent,shape:{kind:"disk",center:CENTER,radius:7}}
      :{...accent,shape:{kind:"disk",center:CENTER,radius:5}};
  return [fill,detail];
}

/**
 * Connection arrowhead is a genuine 3-vertex triangle attached to the target
 * object (not the source), so polygon coordinates remain local and bounded.
 */
export function composeDotSemanticArrow(
  index:number,targetId:string,from:P,to:P,
  kind:DotSemanticRelationKind,
):DotRecipePart|null{
  if(kind==="link")return null;
  const dx=to.x-from.x,dy=to.y-from.y;
  const distance=Math.hypot(dx,dy);
  if(distance<55||distance>380){
    throw new RangeError("DOT semantic arrow outside safe distance");
  }
  const ux=dx/distance,uy=dy/distance;
  const normalX=-uy,normalY=ux;
  const tip={x:-ux*34,y:-uy*34};
  const base={x:-ux*46,y:-uy*46};
  return {
    id:"arrow-"+index,ownerId:targetId,
    color:kind==="flow"?"#72c9b1":
      kind==="influence"?"#bf95e0":"#6ba9d5",
    layer:2,
    shape:{kind:"polygon",points:[
      tip,
      {x:base.x+normalX*5,y:base.y+normalY*5},
      {x:base.x-normalX*5,y:base.y-normalY*5},
    ]},
  };
}
