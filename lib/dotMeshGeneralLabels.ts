/** Pure, deterministic label placement for the 480×360 Mesh stage. */
export interface MeshLabelAnchor{
  readonly id:string;
  readonly label:string;
  readonly x:number;
  readonly y:number;
  readonly bottom:number;
}
export interface MeshLabelLayout{
  readonly id:string;
  readonly x:number;
  readonly baselineY:number;
  readonly maxWidth:number;
  readonly lines:readonly string[];
}
const CUE_ID="dot-signal";

function wrapLabel(
  text:string,maxWidth:number,measure:(text:string)=>number,
):string[]{
  const words=text.trim().split(/\s+/).filter(Boolean);
  const result:string[]=[];
  let current="";
  for(const word of words){
    const candidate=current?current+" "+word:word;
    if(current&&measure(candidate)>maxWidth){
      result.push(current);
      current=word;
    }else current=candidate;
  }
  if(current)result.push(current);
  // Preserve at most 3 clean lines instead of overflowing into the footer.
  if(result.length>3){
    result.splice(2,result.length-2,result.slice(2).join(" "));
  }
  return result.map(line=>{
    if(measure(line)<=maxWidth)return line;
    let shortened=line;
    while(shortened.length>1&&measure(shortened+"…")>maxWidth){
      shortened=shortened.slice(0,-1);
    }
    return shortened+"…";
  });
}

export function layoutDotMeshGeneralLabels(
  anchors:readonly MeshLabelAnchor[],
  measure:(text:string)=>number,
):readonly MeshLabelLayout[]{
  const visible=anchors.filter(anchor=>
    anchor.id!==CUE_ID&&anchor.label.trim().length>0);
  return visible.map(anchor=>{
    const horizontalNeighbors=visible.filter(other=>
      other.id!==anchor.id&&Math.abs(other.y-anchor.y)<65);
    const nearest=horizontalNeighbors.reduce((min,other)=>
      Math.min(min,Math.abs(other.x-anchor.x)),Infinity);
    // Keep a 16-unit gap between labels on the same stage row.
    const maxWidth=Number.isFinite(nearest)
      ?Math.min(130,Math.max(44,Math.floor(nearest-16)))
      :130;
    return {
      id:anchor.id,x:anchor.x,
      baselineY:Math.min(342,Math.max(anchor.y+42,anchor.bottom+15)),
      maxWidth,lines:wrapLabel(anchor.label,maxWidth,measure),
    };
  });
}
