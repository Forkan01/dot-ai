import type {
  DotGlyphPoint, PhotosynthesisConcept, PhotosynthesisGlyph,
  PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";

/**
 * E4-B3C-AG — adaptive DOT fidelity experiment (pure and offline).
 *
 * "At a glance, a clear educational object; up close, visibly made of dots."
 * Explicit contour topology prevents false lines between unrelated dots.
 * This does NOT change AD's accepted geometry or the persisted scene schema.
 */
export type DotFidelityMode = "skeleton" | "dot-stroke" | "dot-illustration";
export type DotPathRole = "contour" | "structure" | "detail";
export type Point = DotGlyphPoint;

export interface DotFidelityStroke {
  readonly id: string;
  readonly role: DotPathRole;
  readonly closed: boolean;
  readonly points: readonly Point[];
}
export interface DotFidelityDot {
  readonly x: number;
  readonly y: number;
  readonly role: "outline" | "structure" | "detail" | "fill";
}
export interface DotFidelityView {
  readonly mode: DotFidelityMode;
  readonly glyphId: PhotosynthesisConcept;
  readonly label: string;
  readonly color: string;
  readonly dots: readonly DotFidelityDot[];
  readonly strokes: readonly DotFidelityStroke[];
  readonly fillRegions: readonly (readonly Point[])[];
  readonly dotRadius: number;
  readonly strokeOpacity: number;
  readonly synthetic: true;
  readonly readOnly: true;
  readonly providerRequests: 0;
}

type P = Point;
const p = (x: number, y: number): P => ({ x, y });
const path = (id: string, role: DotPathRole, points: readonly P[],
  closed = false): DotFidelityStroke => ({ id, role, points, closed });

function line(a: P, b: P): P[] { return [a, b]; }
function cubic(a: P, b: P, c: P, d: P): P[] {
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60, u = 1 - t;
    return p(
      u ** 3 * a.x + 3 * u * u * t * b.x +
      3 * u * t * t * c.x + t ** 3 * d.x,
      u ** 3 * a.y + 3 * u * u * t * b.y +
      3 * u * t * t * c.y + t ** 3 * d.y
    );
  });
}
function ellipse(x: number, y: number, rx: number, ry: number): P[] {
  return Array.from({ length: 97 }, (_, i) => {
    const angle = i * Math.PI * 2 / 97;
    return p(x + rx * Math.cos(angle), y + ry * Math.sin(angle));
  });
}
function join(a: readonly P[], b: readonly P[]): P[] {
  return [...a, ...b.slice(1)];
}
function blades(): [P[], P[]] {
  return [
    join(
      cubic(p(473,303),p(452,231),p(515,184),p(551,203)),
      cubic(p(551,203),p(590,231),p(543,301),p(473,303))
    ),
    join(
      cubic(p(490,331),p(452,256),p(415,242),p(400,263)),
      cubic(p(400,263),p(394,327),p(442,336),p(490,331))
    ),
  ];
}

/** Each path is one actual contour/vein/bond, not arbitrary neighbors. */
export function dotFidelityPaths(id: PhotosynthesisConcept): readonly DotFidelityStroke[] {
  switch (id) {
    case "leaf": {
      const [upper, lower] = blades();
      return [
        path("blade-upper", "contour", upper, true),
        path("blade-lower", "contour", lower, true),
        path("stem", "structure", line(p(495,411),p(495,299))),
        path("vein-upper", "structure", line(p(473,303),p(551,203))),
        path("vein-lower", "structure", line(p(490,331),p(400,263))),
        path("branch-1", "detail", cubic(p(496,273),p(500,245),p(513,237),p(530,233))),
        path("branch-2", "detail", cubic(p(504,261),p(530,269),p(542,263),p(554,248))),
        path("branch-3", "detail", cubic(p(464,292),p(449,283),p(430,283),p(419,279))),
        path("branch-4", "detail", cubic(p(458,306),p(444,323),p(427,316),p(418,307))),
      ];
    }
    case "sunlight":
      return [
        path("sun-outer", "contour", ellipse(166,125,36,36), true),
        path("sun-inner", "detail", ellipse(166,125,20,20), true),
        ...Array.from({length:10}, (_, i) => {
          const angle = 2 * Math.PI * i / 10, dx = Math.cos(angle),dy=Math.sin(angle);
          return path("ray-"+i,"structure",
            line(p(166+47*dx,125+47*dy), p(166+66*dx,125+66*dy)));
        }),
      ];
    case "water":
      return [
        path("droplet","contour",join(
          join(cubic(p(164,381),p(153,406),p(119,420),p(143,454)),
            cubic(p(143,454),p(172,477),p(205,447),p(183,420))),
          cubic(p(183,420),p(173,408),p(165,393),p(164,381))), true),
        path("water-highlight", "detail",
          cubic(p(142,430),p(139,437),p(142,448),p(149,452))),
      ];
    case "roots":
      return [
        path("root-trunk","structure",line(p(495,413),p(495,467))),
        path("left-root","contour",cubic(p(495,442),p(479,451),p(461,471),p(445,484))),
        path("right-root","contour",cubic(p(495,455),p(516,463),p(528,471),p(544,484))),
        path("mid-root","structure",cubic(p(492,449),p(485,470),p(477,478),p(475,492))),
        path("hair-left","detail",line(p(469,466),p(461,461))),
        path("hair-right","detail",line(p(526,471),p(534,468))),
      ];
    case "carbon-dioxide":
      return [
        path("carbon-core","contour",ellipse(139,275,22,22),true),
        path("oxygen-left","contour",ellipse(91,275,17,17),true),
        path("oxygen-right","contour",ellipse(187,275,17,17),true),
        path("bond-left","structure",line(p(108,270),p(118,270))),
        path("bond-left-2","detail",line(p(108,280),p(118,280))),
        path("bond-right","structure",line(p(160,270),p(170,270))),
        path("bond-right-2","detail",line(p(160,280),p(170,280))),
      ];
    case "sugar": {
      const vertices = Array.from({length:6}, (_,i) => p(
        802+41*Math.cos(Math.PI/6+i*Math.PI/3),
        238+41*Math.sin(Math.PI/6+i*Math.PI/3)
      ));
      return [
        path("symbolic-sugar-ring","contour",vertices,true),
        path("ring-inner-bond","structure",line(p(780,226),p(824,250))),
        path("ring-detail","detail",line(p(788,214),p(805,207))),
      ];
    }
    case "oxygen":
      return [
        path("oxygen-left","contour",ellipse(782,395,24,24),true),
        path("oxygen-right","contour",ellipse(829,395,24,24),true),
        path("oxygen-bond-one","structure",line(p(803,390),p(808,390))),
        path("oxygen-bond-two","detail",line(p(803,400),p(808,400))),
      ];
    default:
      throw new RangeError("AG unsupported semantic object");
  }
}

function distance(a: P, b: P): number {
  return Math.hypot(a.x-b.x, a.y-b.y);
}

/** Resample each independently authored stroke at near-uniform arc length. */
export function resampleDotStroke(stroke: DotFidelityStroke,
  spacing: number): readonly P[] {
  if (!Number.isFinite(spacing) || spacing < 2.5 || spacing > 30 ||
      stroke.points.length < 2 || stroke.points.length > 512) {
    throw new RangeError("AG invalid stroke sampling request");
  }
  const vertices = stroke.closed
    ? [...stroke.points, stroke.points[0]] : [...stroke.points];
  for (const q of vertices) {
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) {
      throw new RangeError("AG invalid semantic path coordinate");
    }
  }
  const lengths: number[] = [0];
  for (let i=1;i<vertices.length;i++) {
    lengths.push(lengths[i-1]+distance(vertices[i-1],vertices[i]));
  }
  const total = lengths[lengths.length-1];
  if (total < 0.01 || total > 5000) {
    throw new RangeError("AG degenerate or oversized semantic stroke");
  }
  // Closed loops have no duplicate seam dot; open strokes include endpoints.
  const count = Math.max(stroke.closed ? 4 : 2,
    Math.ceil(total / spacing) + (stroke.closed ? 0 : 1));
  if (count > 1000) throw new RangeError("AG exceeded a path dot budget");
  const dots: P[]=[];
  let segment=1;
  for(let i=0;i<count;i++) {
    const target=stroke.closed ? total*i/count : total*i/(count-1);
    while (segment<lengths.length-1 && lengths[segment]<target)segment++;
    const left=vertices[segment-1], right=vertices[segment];
    const span=lengths[segment]-lengths[segment-1];
    const ratio=span>1e-9?(target-lengths[segment-1])/span:0;
    dots.push(p(left.x+(right.x-left.x)*ratio,
      left.y+(right.y-left.y)*ratio));
  }
  return dots;
}

function insidePolygon(pnt:P, polygon:readonly P[]): boolean {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i], b=polygon[j];
    if((a.y>pnt.y)!==(b.y>pnt.y) &&
      pnt.x < (b.x-a.x)*(pnt.y-a.y)/(b.y-a.y)+a.x) {
      inside=!inside;
    }
  }
  return inside;
}

/** Gentle leaf-cell stippling, with a hard per-object budget. */
function leafFillDots(): DotFidelityDot[] {
  const regions=blades();
  const out:DotFidelityDot[]=[];
  for (let y=211;y<335;y+=7) {
    for(let x=396;x<577;x+=7) {
      if ((Math.round(x+y)/7)%3===0) continue;
      if(regions.some(r=>insidePolygon(p(x,y),r))) {
        out.push({x,y,role:"fill"});
      }
      if(out.length>=260)return out;
    }
  }
  return out;
}

export function buildDotFidelityView(glyph: PhotosynthesisGlyph,
  mode: DotFidelityMode):DotFidelityView {
  if (!glyph || !["skeleton","dot-stroke","dot-illustration"].includes(mode) ||
      !Array.isArray(glyph.dots) || glyph.dots.length < 24 ||
      !glyph.dots.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))) {
    throw new RangeError("AG invalid source glyph or fidelity mode");
  }
  const authored=dotFidelityPaths(glyph.id);
  const fine=mode==="dot-illustration";
  const strokes=mode==="skeleton" ? [] : authored
    .filter(s=>fine||s.role!=="detail");
  let dots:DotFidelityDot[];
  if(mode==="skeleton") {
    // Existing accepted source DOT points; no fictitious stroke topology.
    dots=glyph.dots.filter((_,i)=>i%2===0).map(q=>({
      x:q.x,y:q.y,role:"outline" as const,
    }));
  } else {
    const spacing=fine?3.25:6.5;
    dots=strokes.flatMap(stroke=>resampleDotStroke(stroke,spacing)
      .map(q=>({x:q.x,y:q.y,role:stroke.role==="contour"
        ? "outline" as const : stroke.role})));
    if(fine&&glyph.id==="leaf")dots=[...dots,...leafFillDots()];
  }
  if(dots.length>1800)throw new RangeError("AG object dot budget exceeded");
  return {
    mode,glyphId:glyph.id,label:glyph.label,color:glyph.color,
    dots,strokes,
    fillRegions:fine&&glyph.id==="leaf"?blades():[],
    dotRadius:mode==="skeleton"?2.8:fine?1.65:2.05,
    strokeOpacity:mode==="skeleton"?0:fine?.45:.2,
    readOnly:true,synthetic:true,providerRequests:0,
  };
}

export const DOT_FIDELITY_LEVELS: readonly {
  readonly mode:DotFidelityMode;readonly title:string;
  readonly purpose:string;readonly density:string;
}[]=[
  {mode:"skeleton",title:"Dot Skeleton",
    purpose:"Reveal the object's underlying point structure.",
    density:"Sparse · no inferred connections"},
  {mode:"dot-stroke",title:"Dot Stroke",
    purpose:"Strengthen the silhouette with coherent contours.",
    density:"Medium · topology-safe subtle strokes"},
  {mode:"dot-illustration",title:"Dot Illustration",
    purpose:"Add restrained semantic detail while preserving visible dots.",
    density:"Detailed · structure + selective fill"},
];

export function dotFidelityScenePreview(story:PhotosynthesisVisualStory,
  id:PhotosynthesisConcept):readonly DotFidelityView[] {
  if(!story || story.readOnly!==true ||
    story.synthetic!==true || story.providerRequests!==0 ||
    story.sceneMutations!==0) {
    throw new RangeError("AG accepted offline source required");
  }
  const glyph=story.glyphs.find(g=>g.id===id);
  if(!glyph || story.glyphs.filter(g=>g.id===id).length!==1) {
    throw new RangeError("AG unknown scene glyph");
  }
  return DOT_FIDELITY_LEVELS.map(l=>buildDotFidelityView(glyph,l.mode));
}
