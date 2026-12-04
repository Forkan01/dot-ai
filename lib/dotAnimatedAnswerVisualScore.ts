import type {
  DotAnimatedAnswerPlanV1,DotAnswerPath,DotAnswerPoint,
} from "@/lib/dotAnimatedAnswerTypes";
import {isNeuralNetworkQuestion,dotNetworkLayerOf} from
  "@/lib/dotAnimatedAnswerNetworkPrimitives";

export type DotVisualQualityIssue =
  |"weak-silhouettes"|"crowded-objects"|"compressed-layout"
  |"missing-causal-motion"|"weak-network-connections"|"low-detail";

export interface DotVisualQualityReport {
  readonly score:number; // 0..100. Heuristic, not scientific verification.
  readonly accepted:boolean;
  readonly issues:readonly DotVisualQualityIssue[];
  readonly silhouetteCount:number;
  readonly directedActions:number;
  readonly connectionStrokes:number;
}

function extent(paths:readonly DotAnswerPath[]):{
  minX:number;maxX:number;minY:number;maxY:number;
}|null{
  const points=paths.filter(path=>path.closed).flatMap(path=>path.points);
  if(points.length<3)return null;
  return {
    minX:Math.min(...points.map(q=>q.x)),
    maxX:Math.max(...points.map(q=>q.x)),
    minY:Math.min(...points.map(q=>q.y)),
    maxY:Math.max(...points.map(q=>q.y)),
  };
}

const distance=(a:DotAnswerPoint,b:DotAnswerPoint)=>
  Math.hypot(a.x-b.x,a.y-b.y);

/**
 * Deterministic, bounded, local visual QA. The model cannot choose its own
 * score. The score guards obvious weak structures; it does NOT certify
 * factual accuracy or guarantee that an animation looks beautiful.
 */
export function scoreDotAnimationVisualQuality(
  plan:DotAnimatedAnswerPlanV1,
):DotVisualQualityReport{
  const issues:DotVisualQualityIssue[]=[];
  let score=0;
  const silhouettes=plan.objects.filter(obj=>{
    const box=extent(obj.paths);
    return !!box&&box.maxX-box.minX>=18&&box.maxY-box.minY>=16;
  });
  if(silhouettes.length>=2)score+=25;
  else issues.push("weak-silhouettes");
  if(silhouettes.length>=3)score+=10;

  const directed=plan.actions.filter(action=>action.fromId!==action.toId);
  if(directed.length>=2)score+=20;
  else if(directed.length===1)score+=12;

  const expressive=plan.actions.some(action=>
    action.kind==="rotate"||action.kind==="move"||
    (action.kind!=="pulse"&&
      distance(action.curve[0],action.curve[3])>=24));
  if(expressive)score+=15;
  else issues.push("missing-causal-motion");

  const xs=plan.objects.map(obj=>obj.anchor.x);
  const ys=plan.objects.map(obj=>obj.anchor.y);
  const spanX=Math.max(...xs)-Math.min(...xs);
  const spanY=Math.max(...ys)-Math.min(...ys);
  if(spanX>=90||spanY>=90)score+=15;
  else issues.push("compressed-layout");

  const pairs=plan.objects.flatMap((a,i)=>
    plan.objects.slice(i+1).map(b=>distance(a.anchor,b.anchor)));
  const crowdedPairs=pairs.filter(d=>d<23);
  if(crowdedPairs.length===0)score+=10;
  else issues.push("crowded-objects");

  const contourVertices=plan.objects.flatMap(obj=>obj.paths)
    .filter(path=>path.closed).reduce((sum,path)=>sum+path.points.length,0);
  if(contourVertices>=12)score+=5;
  else issues.push("low-detail");

  const connectionStrokes=plan.objects.flatMap(obj=>obj.paths)
    .filter(path=>path.id.startsWith("link-")&&!path.closed).length;
  if(isNeuralNetworkQuestion(plan.question)){
    const byRole=new Map<string,string>();
    for(const obj of plan.objects){
      const role=dotNetworkLayerOf(obj);
      if(role)byRole.set(role,obj.id);
    }
    const hasLink=(from:string|undefined,to:string|undefined)=>
      !!from&&!!to&&directed.some(a=>a.fromId===from&&a.toId===to);
    if(byRole.size!==3||connectionStrokes<12||
       !hasLink(byRole.get("input"),byRole.get("hidden"))||
       !hasLink(byRole.get("hidden"),byRole.get("output"))){
      issues.push("weak-network-connections");
    }
  }
  // A weak semantic graph never receives a passing score through cosmetic
  // points; crowded identical placeholders are also rejected.
  const accepted=score>=70&&silhouettes.length>=2&&
    !issues.includes("weak-network-connections")&&
    !(spanX<40&&spanY<40);
  return {
    score,accepted,issues,
    silhouetteCount:silhouettes.length,
    directedActions:directed.length,connectionStrokes,
  };
}
