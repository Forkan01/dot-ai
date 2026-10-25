import type {
  AhRecipePart, AhRecipePath, AhSemanticRecipeV1,
} from "@/lib/semanticDotRecipes";
import type { DotPathRole, Point } from "@/lib/dotVisualFidelity";

/**
 * AH multi-domain fixture catalog. These are AUTHOR-CURATED educational
 * symbols, not AI-generated assets or scientifically accurate cross-sections.
 * The recipe compiler does not hard-code these object identities.
 */
const p=(x:number,y:number):Point=>({x,y});
const poly=(id:string,role:DotPathRole,points:readonly Point[],
  closed=false,fillHint=false):AhRecipePath=>({
  id,role,geometry:{kind:"polyline",points,closed},...(fillHint?{fillHint:true}:{}),
});
const line=(id:string,role:DotPathRole,...points:Point[]):AhRecipePath=>
  poly(id,role,points);
const curve=(id:string,role:DotPathRole,from:Point,
  control1:Point,control2:Point,to:Point):AhRecipePath=>({
  id,role,geometry:{kind:"bezier",from,control1,control2,to},
});
const ellipse=(id:string,role:DotPathRole,cx:number,cy:number,
  rx:number,ry:number,fillHint=false):AhRecipePath=>({
  id,role,geometry:{kind:"ellipse",cx,cy,rx,ry},
  ...(fillHint?{fillHint:true}:{}),
});
const part=(id:string,label:string,meaning:string,color:string,
  paths:readonly AhRecipePath[]):AhRecipePart=>({id,label,meaning,color,paths});
const recipe=(id:string,label:string,category:AhSemanticRecipeV1["category"],
  description:string,parts:readonly AhRecipePart[]):AhSemanticRecipeV1=>({
  format:"dot-semantic-visual-recipe",version:1,id,label,category,
  description,viewport:{width:480,height:360},parts,
});

const rocket=recipe("learning-rocket","Rocket","space",
  "A symbolic launch vehicle showing the nose, body, fins, window and exhaust.",[
  part("hull","Rocket hull",
    "The body holds the structure and payload; this is a simplified outline.",
    "#5eead4",[
      poly("main-hull","contour",[
        p(240,35),p(268,64),p(290,119),p(290,258),
        p(190,258),p(190,119),p(212,64),
      ],true,true),
      line("center-axis","detail",p(240,63),p(240,259)),
      line("body-seam","structure",p(197,202),p(283,202)),
    ]),
  part("window","Viewing window",
    "The window is a recognizable illustrative porthole, not a real engineering specification.",
    "#93c5fd",[
      ellipse("porthole-outer","contour",240,135,25,25,true),
      ellipse("porthole-glint","detail",235,128,10,10),
    ]),
  part("fins","Stabilizing fins",
    "Fins here distinguish the rocket silhouette; actual designs vary.",
    "#fbbf24",[
      poly("left-fin","contour",[
        p(190,215),p(155,266),p(155,292),p(207,269),
      ],true,true),
      poly("right-fin","contour",[
        p(290,215),p(325,266),p(325,292),p(273,269),
      ],true,true),
    ]),
  part("engine","Engine and exhaust",
    "An exhaust plume illustrates thrust direction symbolically.",
    "#fb7185",[
      poly("nozzle","structure",[
        p(221,258),p(221,279),p(259,279),p(259,258),
      ]),
      curve("flame-left","contour",
        p(223,278),p(200,315),p(235,310),p(240,343)),
      curve("flame-right","contour",
        p(257,278),p(279,315),p(245,310),p(240,343)),
      curve("flame-core","detail",
        p(240,287),p(227,303),p(239,317),p(240,331)),
    ]),
]);

const planet=recipe("ringed-planet","Ringed planet","space",
  "An illustrative planet with atmospheric bands, a ring and satellite marker.",[
  part("globe","Planet globe",
    "The globe is represented by a shaded circle; not a scale-accurate map.",
    "#60a5fa",[
      ellipse("globe-rim","contour",233,174,85,85,true),
      curve("northern-band","structure",
        p(164,142),p(216,122),p(261,157),p(305,137)),
      curve("southern-band","structure",
        p(167,208),p(209,178),p(278,219),p(298,202)),
      curve("equatorial-detail","detail",
        p(157,174),p(203,191),p(270,158),p(312,174)),
    ]),
  part("ring","Planet ring",
    "Rings are symbolic material orbiting a planet and are not drawn to scale.",
    "#fbbf24",[
      ellipse("outer-ring","contour",233,174,137,38),
      ellipse("inner-ring","detail",233,174,120,30),
    ]),
  part("moon","Nearby moon",
    "A separate small sphere provides spatial context, without orbital physics.",
    "#a5b4fc",[
      ellipse("moon-outline","contour",384,86,19,19,true),
      ellipse("crater-one","detail",379,82,5,4),
      ellipse("crater-two","detail",391,92,3,3),
    ]),
]);

const flower=recipe("flower-anatomy","Flower","biology",
  "A stylized blossom illustrating petals, pollen-bearing center, stem and leaves.",[
  part("petals","Flower petals",
    "Colored petals help make a flower visible to pollinators.",
    "#f9a8d4",
    Array.from({length:7},(_,i)=>{
      const a=-Math.PI/2+2*Math.PI*i/7;
      return ellipse("petal-"+(i+1),"contour",
        240+58*Math.cos(a),128+53*Math.sin(a),30,33,true);
    })),
  part("center","Flower center",
    "A central illustration marks reproductive structures without showing anatomy to scale.",
    "#fbbf24",[
      ellipse("center-outer","contour",240,128,30,30,true),
      ellipse("center-core","detail",240,128,15,15),
      line("pollen-mark","detail",p(226,126),p(254,133)),
    ]),
  part("stem","Stem",
    "The stem supports the flower and transports water and nutrients.",
    "#4ade80",[
      curve("main-stem","structure",
        p(240,161),p(232,231),p(248,290),p(240,340)),
      line("stem-highlight","detail",p(240,230),p(238,294)),
    ]),
  part("leaves","Stem leaves",
    "Leaves carry out photosynthesis and connect with the stem.",
    "#86efac",[
      poly("left-leaf","contour",[
        p(242,261),p(198,235),p(163,259),p(199,287),
      ],true,true),
      poly("right-leaf","contour",[
        p(243,280),p(282,244),p(319,264),p(277,303),
      ],true,true),
      line("left-vein","structure",p(242,261),p(176,260)),
      line("right-vein","structure",p(243,280),p(307,265)),
    ]),
]);

const networkLayers=[
  [p(76,92),p(76,176),p(76,260)],
  [p(239,65),p(239,141),p(239,217),p(239,293)],
  [p(405,126),p(405,234)],
] as const;
const network=recipe("neural-network","Neural network","computing",
  "An illustrative feed-forward network showing nodes and connections between layers.",[
  part("connections","Weighted connections",
    "Lines indicate possible information pathways, not measured neural activity.",
    "#64748b",
    networkLayers.slice(0,2).flatMap((layer,i)=>
      layer.flatMap((a,j)=>networkLayers[i+1].map((b,k)=>
        line("edge-"+i+"-"+j+"-"+k,"structure",a,b)
      ))),
  ),
  part("inputs","Input layer",
    "Input nodes receive feature values in this simplified neural network.",
    "#38bdf8",
    networkLayers[0].map((q,i)=>ellipse("input-"+i,"contour",q.x,q.y,13,13,true)),
  ),
  part("hidden","Hidden layer",
    "Hidden nodes combine and transform values before they reach the output.",
    "#4ade80",
    networkLayers[1].map((q,i)=>ellipse("hidden-"+i,"contour",q.x,q.y,13,13,true)),
  ),
  part("outputs","Output layer",
    "Output nodes represent the network's resulting values.",
    "#fbbf24",
    networkLayers[2].map((q,i)=>ellipse("output-"+i,"contour",q.x,q.y,13,13,true)),
  ),
]);

export const AH_SEMANTIC_RECIPE_CATALOG: readonly AhSemanticRecipeV1[]=[
  rocket,planet,flower,network,
];

/** Consumers receive fresh validated copies; catalog source is never edited. */
export function ahRecipeById(id:string):AhSemanticRecipeV1 {
  const found=AH_SEMANTIC_RECIPE_CATALOG.find(x=>x.id===id);
  if(!found)throw new RangeError("AH unknown catalog recipe");
  // All catalog fixtures consist solely of JSON-representable plain values.
  return JSON.parse(JSON.stringify(found)) as AhSemanticRecipeV1;
}
