import type {DotMeshGeneralCompiled} from "@/lib/dotMeshGeneralPlan";

export type DotMeshGeneralVisualIssue=
  |"unrepresented-object"|"compressed-scene"|"repeated-primitive"
  |"weak-visual-structure"|"missing-explanatory-motion";

export interface DotMeshGeneralVisualReport{
  readonly score:number; // 0..100, geometric heuristic only.
  readonly accepted:boolean;
  readonly issues:readonly DotMeshGeneralVisualIssue[];
  readonly objectCount:number;
  readonly partCount:number;
  readonly distinctShapes:number;
  readonly motionCount:number;
  readonly triangleCount:number;
}

/**
 * Zero-provider-call structural QA for fully validated, compiled 2D meshes.
 *
 * This does not claim to verify the science or visual aesthetics. The G4/G5.5
 * validators remain authoritative for finite geometry, links, motion and
 * scene bounds. Fail closed only on clearly low-information layouts; don't
 * penalize valid concentric objects such as planet-orbit guides.
 */
export function scoreDotMeshGeneralVisualQuality(
  compiled:DotMeshGeneralCompiled,
):DotMeshGeneralVisualReport{
  const {plan,mesh,envelope}=compiled;
  const issues:DotMeshGeneralVisualIssue[]=[];
  const objects=plan.recipe.objects;
  const parts=plan.recipe.parts;
  const shapeKinds=new Set(parts.map(part=>part.shape.kind));
  const owned=new Set(parts.map(part=>part.ownerId));
  const missing=objects.some(object=>!owned.has(object.id));
  const width=envelope.maxX-envelope.minX;
  const height=envelope.maxY-envelope.minY;
  const tiny=width<48&&height<48;
  const generic=shapeKinds.size===1&&parts.length===2&&
    objects.length===2&&width<80&&height<80;
  const visibleMotion=plan.motions.some(m=>
    m.kind==="rotate"?Math.abs(m.turns)>=.08:
    m.kind==="orbit"?Math.abs(m.turns)>=1:
    Math.abs(m.dx)+Math.abs(m.dy)>=4);
  const distinctAnchors=objects.some((a,i)=>objects.some((b,j)=>
    j>i&&Math.hypot(a.pivot.x-b.pivot.x,a.pivot.y-b.pivot.y)>=30));

  let score=0;
  if(!missing)score+=25;
  else issues.push("unrepresented-object");
  if(parts.length>=3&&mesh.scene.triangleCount>=12)score+=15;
  else issues.push("weak-visual-structure");
  if(shapeKinds.size>=2)score+=15;
  else if(parts.length>=3)score+=8;
  if(plan.beats.length===4)score+=10;
  if(visibleMotion)score+=15;
  else issues.push("missing-explanatory-motion");
  if(width>=100||height>=100)score+=10;
  else if(width>=50||height>=50)score+=5;
  if(distinctAnchors)score+=10;
  if((parts.length>=objects.length+1)||
      parts.some(p=>p.shape.kind==="bar"||p.shape.kind==="tube-walls")){
    score+=5;
  }
  if(tiny)issues.push("compressed-scene");
  if(generic)issues.push("repeated-primitive");

  return {
    score:Math.min(100,score),
    accepted:score>=60&&!missing&&!tiny&&!generic&&visibleMotion,
    issues,objectCount:objects.length,partCount:parts.length,
    distinctShapes:shapeKinds.size,motionCount:plan.motions.length,
    triangleCount:mesh.scene.triangleCount,
  };
}

export function assertDotMeshGeneralVisualQuality(
  compiled:DotMeshGeneralCompiled,
):DotMeshGeneralCompiled{
  if(!scoreDotMeshGeneralVisualQuality(compiled).accepted){
    throw new RangeError("DOT mesh general scene fails deterministic visual checks");
  }
  return compiled;
}
