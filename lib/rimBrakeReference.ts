import { diagnoseVisualPlan, type Plan, type Point } from "./visualQualityDiagnostics";

/**
 * Offline curated reference: simplified cable-actuated dual-pivot rim-brake schematic.
 * NOT a claim of faithful component manufacturing dimensions or Gemini output.
 * Coordinates are in an illustrative 480x340 front-view canvas; lever/cable are
 * shown as a schematic inset. Each stroke is independently owned by a part.
 */
const pt = (x: number, y: number): Point => ({ x, y });
const line = (...coords: number[]): Point[] => {
  const points: Point[] = [];
  for (let i = 0; i < coords.length; i += 2) points.push(pt(coords[i], coords[i + 1]));
  return points;
};
const arc = (cx:number, cy:number, rx:number, ry:number, start:number, end:number, count=64): Point[] =>
  Array.from({length: count+1}, (_,i) => {
    const angle=start+(end-start)*i/count;
    return pt(cx+rx*Math.cos(angle),cy+ry*Math.sin(angle));
  });
const segment = (id:string, points:readonly Point[]) => ({id,points});

export const rimBrakeReference: Plan = {
  bounds: {width:480,height:340},
  dotBudget:2000,
  parts: [
    {id:"lever",paths:[
      segment("handlebar",line(20,34,95,34)),
      segment("bracket",line(73,34,86,52)),
      segment("lever-arm",line(86,52,127,98)),
      segment("lever-pivot",arc(86,52,5,5,0,2*Math.PI,20))
    ]},
    {id:"cable",paths:[
      segment("cable-route",line(111,80,147,110,234,110,234,150)),
      segment("cable-housing",line(113,76,152,103,239,103,239,147))
    ]},
    {id:"caliper",paths:[
      segment("left-arm",line(226,147,205,165,187,218)),
      segment("right-arm",line(246,147,266,165,282,218)),
      segment("cross-link",line(205,165,244,182,266,165)),
      segment("left-pivot",arc(205,165,5,5,0,2*Math.PI,20)),
      segment("right-pivot",arc(266,165,5,5,0,2*Math.PI,20))
    ]},
    {id:"left-pad",paths:[
      segment("left-pad-outline",line(187,218,196,218,196,238,187,238,187,218))
    ]},
    {id:"right-pad",paths:[
      segment("right-pad-outline",line(273,218,282,218,282,238,273,238,273,218))
    ]},
    {id:"wheel-rim",paths:[
      segment("rim-left",arc(235,370,44,145,Math.PI*1.13,Math.PI*1.87,84)),
      segment("rim-right",arc(235,370,38,145,Math.PI*1.13,Math.PI*1.87,84))
    ]}
  ],
  relations:[
    {from:"lever",to:"cable",kind:"transmits_force_to",fromAnchor:pt(111,80),toAnchor:pt(111,80),maxGap:1},
    {from:"cable",to:"caliper",kind:"connected_to",fromAnchor:pt(234,150),toAnchor:pt(226,147),maxGap:12},
    {from:"caliper",to:"left-pad",kind:"connected_to",fromAnchor:pt(187,218),toAnchor:pt(187,218),maxGap:1},
    {from:"caliper",to:"right-pad",kind:"connected_to",fromAnchor:pt(282,218),toAnchor:pt(282,218),maxGap:1}
  ],
  steps:[{partId:"lever"},{partId:"cable"},{partId:"caliper"},{partId:"left-pad"},{partId:"right-pad"},{partId:"wheel-rim"}]
};

/** Each component is sampled separately. This never connects unrelated path ends. */
export function sampleReferenceDots(plan: Plan, spacing = 4): ReadonlyArray<{partId:string;pathId:string;x:number;y:number}> {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new Error("Invalid sampling spacing");
  const dots: {partId:string;pathId:string;x:number;y:number}[] = [];
  for (const part of plan.parts) for (const path of part.paths) {
    if (path.points.length === 0) continue;
    let remaining=0;
    let previous=path.points[0];
    dots.push({partId:part.id,pathId:path.id,...previous});
    for (let i=1;i<path.points.length;i++) {
      const next=path.points[i], length=Math.hypot(next.x-previous.x,next.y-previous.y);
      if (!Number.isFinite(length)) throw new Error("Invalid path coordinates");
      if (length > 0) {
        let traversed=remaining===0?spacing:remaining;
        while (traversed<=length+1e-9) {
          const t=Math.min(1,traversed/length);
          dots.push({partId:part.id,pathId:path.id,x:previous.x+(next.x-previous.x)*t,y:previous.y+(next.y-previous.y)*t});
          traversed+=spacing;
        }
        remaining=traversed-length;
      }
      previous=next;
    }
  }
  return dots;
}

export const rimBrakeReferenceDiagnostics = () => diagnoseVisualPlan(rimBrakeReference);
