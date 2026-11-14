import type { DotVec2 } from "@/lib/dotMeshGeometry";
import type {
  DotHybridMeshScene, DotHybridMeshPart,
  DotHybridObjectPose, DotHybridPoseProvider,
} from "@/lib/dotHybridMeshScene";
import { STATIC_DOT_HYBRID_POSE } from "@/lib/dotHybridMeshScene";

export type DotHybridRenderMode = "hybrid" | "mesh" | "particles";

const HEX = /^#[0-9a-f]{6}$/i;
const safePose = (pose:DotHybridObjectPose) => {
  if (![pose.dx,pose.dy,pose.rotation].every(Number.isFinite)||
      Math.abs(pose.dx)>160||Math.abs(pose.dy)>160||
      Math.abs(pose.rotation)>Math.PI*24) {
    throw new RangeError("DOT hybrid object pose is not finite and bounded");
  }
};
function drawPartSurface(
  ctx: CanvasRenderingContext2D,
  part: DotHybridMeshPart,
): void {
  ctx.fillStyle=part.color;
  ctx.globalAlpha=part.alpha;
  ctx.beginPath();
  const {vertices,indices,contours}=part.mesh;
  // Draw an ACTUAL indexed triangle surface, not a large dot outline.
  for(let i=0;i<indices.length;i+=3){
    const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]];
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.lineTo(c.x,c.y);
    ctx.closePath();
  }
  ctx.fill();
  // Mesh-boundary strokes preserve silhouette readability. For annuli the
  // two independent loops trace the tire outside AND its genuine inner hole.
  ctx.globalAlpha=Math.min(1,part.alpha*.6+.14);
  ctx.strokeStyle=part.dotColor;
  ctx.lineWidth=.65;
  for(const contour of contours) {
    ctx.beginPath();
    ctx.moveTo(contour[0].x,contour[0].y);
    for(let i=1;i<contour.length;i++)ctx.lineTo(contour[i].x,contour[i].y);
    ctx.closePath();
    ctx.stroke();
  }
}
function drawPartDots(
  ctx: CanvasRenderingContext2D,
  part: DotHybridMeshPart,
  mode: DotHybridRenderMode,
): void {
  if(!part.dots.length)return;
  ctx.fillStyle=part.dotColor;
  ctx.globalAlpha=mode==="hybrid"?.78:.94;
  ctx.beginPath();
  for(const dot of part.dots){
    ctx.moveTo(dot.x+1.05,dot.y);
    ctx.arc(dot.x,dot.y,1.05,0,Math.PI*2);
  }
  ctx.fill();
  ctx.globalAlpha=1;
}
function drawOnePart(
  ctx: CanvasRenderingContext2D,
  part: DotHybridMeshPart,
  pivot:DotVec2,
  pose:DotHybridObjectPose,
  mode:DotHybridRenderMode,
):void {
  safePose(pose);
  ctx.save();
  ctx.translate(pivot.x+pose.dx,pivot.y+pose.dy);
  ctx.rotate(pose.rotation);
  ctx.translate(-pivot.x,-pivot.y);
  if(mode!=="particles")drawPartSurface(ctx,part);
  if(mode!=="mesh")drawPartDots(ctx,part,mode);
  ctx.restore();
}
export interface DotHybridMeshRenderOptions {
  readonly mode: DotHybridRenderMode;
  /** Already transformed to DOT's 480×360 design space by the caller. */
  readonly elapsedMs:number;
  readonly pose:DotHybridPoseProvider;
}
/**
 * Render-API independent scene -> Canvas 2D fallback.
 * Mesh topology and particles are compiled once; each object gets exactly
 * the same pose in both representations. A future WebGPU renderer can swap
 * this function without changing geometry or learning logic.
 */
export function renderDotHybridMeshScene(
  ctx:CanvasRenderingContext2D,
  scene:DotHybridMeshScene,
  options:DotHybridMeshRenderOptions,
):void {
  const {mode,elapsedMs,pose}=options;
  if(!["hybrid","mesh","particles"].includes(mode)||
      !Number.isFinite(elapsedMs)||elapsedMs<0) {
    throw new RangeError("DOT hybrid renderer mode or clock invalid");
  }
  const lookup=new Map(scene.objects.map(o=>[o.id,o]));
  for(const part of scene.parts){
    if(!HEX.test(part.color)||!HEX.test(part.dotColor)) {
      throw new RangeError("DOT hybrid material invalid");
    }
    const obj=lookup.get(part.objectId);
    if(!obj)throw new RangeError("DOT hybrid mesh references unknown object");
    drawOnePart(ctx,part,obj.pivot,pose(obj.id,elapsedMs)??STATIC_DOT_HYBRID_POSE,mode);
  }
  ctx.globalAlpha=1;
}
