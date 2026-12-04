import type {
  DotAnimatedAnswerPlanV1, DotAnswerObject, DotAnswerPath, DotAnswerPoint,
} from "@/lib/dotAnimatedAnswerTypes";
import {validateDotAnimatedAnswerPlan} from "@/lib/dotAnimatedAnswerTypes";

/**
 * Reusable 2D DOT graph primitives: recognizable nodes and real connecting
 * strokes, rendered by the EXISTING particle compiler (not SVG/mesh).
 * Stable authored geometry, no extra Gemini request or generated code.
 */
export type DotNetworkLayer = "input"|"hidden"|"output";
const pt=(x:number,y:number):DotAnswerPoint=>({x,y});
const NODES:Readonly<Record<DotNetworkLayer,readonly DotAnswerPoint[]>>={
  input:[pt(104,126),pt(104,180),pt(104,234)],
  hidden:[pt(240,105),pt(240,155),pt(240,205),pt(240,255)],
  output:[pt(378,150),pt(378,210)],
};
const COLORS:Readonly<Record<DotNetworkLayer,string>>={
  input:"#57A8F2",hidden:"#53DAC0",output:"#F5BC68",
};
const RADII:Readonly<Record<DotNetworkLayer,number>>={
  input:10,hidden:10,output:11,
};

export function dotGraphNodePaths(
  centers:readonly DotAnswerPoint[],radius=10,
):readonly DotAnswerPath[]{
  if(!Number.isFinite(radius)||radius<5||radius>20||
     centers.length<1||centers.length>6){
    throw new RangeError("DOT graph node template exceeds budget");
  }
  return centers.map((center,i)=>{
    const points=Array.from({length:18},(_,j)=>{
      const angle=j*Math.PI*2/18;
      return pt(
        Math.round((center.x+radius*Math.cos(angle))*100)/100,
        Math.round((center.y+radius*Math.sin(angle))*100)/100,
      );
    });
    const node:DotAnswerPath={
      id:"node-"+i,role:"contour",closed:true,points,
    };
    return node;
  });
}

/** One semantic DOT stroke per connection; no invisible placeholder links. */
export function dotGraphConnectionPaths(
  from:readonly DotAnswerPoint[],to:readonly DotAnswerPoint[],
  fromRadius=10,toRadius=10,
):readonly DotAnswerPath[]{
  if(from.length<1||to.length<1||from.length*to.length>16){
    throw new RangeError("DOT graph connection template exceeds budget");
  }
  return from.flatMap((source,i)=>to.map((dest,j)=>{
    const dx=dest.x-source.x,dy=dest.y-source.y;
    const length=Math.hypot(dx,dy);
    if(length<=fromRadius+toRadius+8){
      throw new RangeError("DOT graph nodes overlap instead of connecting");
    }
    const ux=dx/length,uy=dy/length;
    return {
      id:"link-"+i+"-"+j,role:"detail",closed:false,
      points:[
        pt(Math.round((source.x+ux*fromRadius)*100)/100,
          Math.round((source.y+uy*fromRadius)*100)/100),
        pt(Math.round((dest.x-ux*toRadius)*100)/100,
          Math.round((dest.y-uy*toRadius)*100)/100),
      ],
    } satisfies DotAnswerPath;
  }));
}

export function isNeuralNetworkQuestion(question:string):boolean {
  return /\b(?:neural[- ]networks?|artificial[- ]neural[- ]networks?)\b/i
    .test(question);
}

export function dotNetworkLayerOf(object:DotAnswerObject):DotNetworkLayer|null {
  const label=(object.id+" "+object.label).toLowerCase();
  const matched=(["input","hidden","output"] as const)
    .filter(role=>new RegExp("\\b"+role+"\\b").test(label));
  return matched.length===1?matched[0]:null;
}

function networkPath(layer:DotNetworkLayer):readonly DotAnswerPath[]{
  const nodes=dotGraphNodePaths(NODES[layer],RADII[layer]);
  const next=layer==="input"?"hidden":layer==="hidden"?"output":null;
  return next?[
    ...nodes,
    ...dotGraphConnectionPaths(NODES[layer],NODES[next],
      RADII[layer],RADII[next]),
  ]:nodes;
}

/** Neural network layer and signal template. Never create a missing role,
 * substitute an unrelated visual subject, or change the learning question.
 * Fail closed if the model did not identify the actual causal layer links.
 */
export function improveDotNeuralNetwork(
  input:DotAnimatedAnswerPlanV1,
):DotAnimatedAnswerPlanV1 {
  if(!isNeuralNetworkQuestion(input.question))return input;
  const roles=new Map<DotNetworkLayer,DotAnswerObject>();
  for(const object of input.objects){
    const role=dotNetworkLayerOf(object);
    if(!role)continue;
    if(roles.has(role)){
      throw new RangeError("Neural animation has duplicate input/hidden/output layers");
    }
    roles.set(role,object);
  }
  const inputLayer=roles.get("input");
  const hiddenLayer=roles.get("hidden");
  const outputLayer=roles.get("output");
  if(!inputLayer||!hiddenLayer||!outputLayer){
    throw new RangeError("Neural animation needs input, hidden and output layers");
  }
  const hasSignal=(fromId:string,toId:string)=>
    input.actions.some(action=>
      action.fromId===fromId&&action.toId===toId&&
      (action.kind==="flow"||action.kind==="release"||
       action.kind==="transform"));
  if(!hasSignal(inputLayer.id,hiddenLayer.id)||
     !hasSignal(hiddenLayer.id,outputLayer.id)){
    throw new RangeError("Neural animation needs connected forward signal flow");
  }
  const assigned=new Map<string,DotNetworkLayer>([
    [inputLayer.id,"input"],[hiddenLayer.id,"hidden"],
    [outputLayer.id,"output"],
  ]);
  const objects=input.objects.map(object=>{
    const role=assigned.get(object.id);
    if(!role)return object;
    return {
      ...object,kind:role==="input"?"source" as const:"material" as const,
      // Canonical labels match the actual trusted diagram's three layers.
      label:role==="input"?"Input layer":role==="hidden"?"Hidden layer":"Output layer",
      motion:"still" as const,anchor:pt(
        role==="input"?104:role==="hidden"?240:378,
        180,
      ),
      color:COLORS[role],paths:networkPath(role),
    };
  });
  const actions=input.actions.map(action=>{
    const from=assigned.get(action.fromId);
    const to=assigned.get(action.toId);
    if(!from||!to)return action;
    if(action.kind==="move"||action.kind==="rotate"){
      throw new RangeError("Neural layers must transmit signals, not move as objects");
    }
    const start=objects.find(o=>o.id===action.fromId)!.anchor;
    const end=objects.find(o=>o.id===action.toId)!.anchor;
    const curve:typeof action.curve=from===to
      ?[start,pt(start.x+11,start.y-6),pt(start.x-11,start.y+6),start]
      :[start,pt(start.x+(end.x-start.x)/3,start.y),
        pt(start.x+2*(end.x-start.x)/3,end.y),end];
    return {...action,curve};
  });
  // The same exact-field + numeric + timing guard validates the replacement.
  return validateDotAnimatedAnswerPlan({...input,objects,actions});
}
