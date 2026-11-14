import type { DotMeshAssemblyBounds } from "@/lib/dotMeshAssembly";
import type { DotAnswerStageLayout } from "@/lib/dotAnimatedAnswerVisuals";

/**
 * G2: fit the ACTUAL swept mesh bounds in the region between the header
 * and the measured top of the title/caption/control footer.
 *
 * Unlike the G1 fixed footer clearance, this uses the DOM footer's real
 * position. It never modifies the geometry to hide a layout collision.
 */
export function layoutDotMeshSafeStage(
  width:number,height:number,
  bounds:DotMeshAssemblyBounds,
  footerTop:number,
):DotAnswerStageLayout {
  if(![width,height,footerTop,
        bounds.minX,bounds.maxX,bounds.minY,bounds.maxY]
       .every(Number.isFinite)||
      width<160||height<320||
      bounds.minX<0||bounds.minY<0||
      bounds.maxX>480||bounds.maxY>360||
      bounds.maxX<=bounds.minX||
      bounds.maxY<=bounds.minY){
    throw new RangeError("DOT G2 requires finite viewport and swept mesh bounds");
  }
  const mobile=width<640;
  const topClearance=mobile?84:92;
  const bottom=Math.min(height-24,footerTop-22);
  if(bottom<=topClearance+76){
    throw new RangeError("DOT G2 viewport cannot safely fit between controls");
  }
  const marginX=mobile?12:Math.max(24,Math.min(60,width*.05));
  const subjectWidth=bounds.maxX-bounds.minX;
  const subjectHeight=bounds.maxY-bounds.minY;
  const availableWidth=width-2*marginX;
  const availableHeight=bottom-topClearance;
  const scale=Math.min(
    availableWidth/subjectWidth,
    availableHeight/subjectHeight,
    1.85,
  );
  if(scale<=0)throw new RangeError("DOT G2 cannot produce positive mesh scale");
  const x=(width-subjectWidth*scale)/2-bounds.minX*scale;
  const y=topClearance+(availableHeight-subjectHeight*scale)/2-
    bounds.minY*scale;
  return {
    x,y,scale,topClearance,
    bottomClearance:height-bottom,
  };
}
