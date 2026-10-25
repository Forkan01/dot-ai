import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicNodeV1,
  type InfographicLinkV1,
} from "@/lib/infographicScene";
import {
  ahRecipeById,
  AH_SEMANTIC_RECIPE_CATALOG,
} from "@/lib/semanticDotRecipeCatalog";
import type { AhSemanticRecipeV1 } from "@/lib/semanticDotRecipes";

/**
 * E4-B3C-AL: an OFFLINE, independently validated T24 semantic overlay
 * for already-authored AH visual parts. No scene/project mutations or
 * new persistence format; the relationship order is a *learning tour*,
 * not an assertion of physical causation between component parts.
 */
export interface AlTourStep {
  readonly id: string;
  readonly objectPartId: string;
  readonly number: number;
  readonly title: string;
  readonly description: string;
  readonly prompt: string;
}

export interface AlInfographicTour {
  readonly format: "dot-semantic-infographic-tour";
  readonly version: 1;
  readonly recipe: AhSemanticRecipeV1;
  readonly title: string;
  readonly subtitle: string;
  readonly learningGoal: string;
  readonly steps: readonly AlTourStep[];
  readonly overlay: DotInfographicLayerV1;
  readonly synthetic: true;
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}

interface TourPlan {
  readonly recipeId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly learningGoal: string;
  readonly orderedParts: readonly {
    readonly id: string;
    readonly heading: string;
    readonly prompt: string;
  }[];
}

/** The only authored educational tours currently available. */
const PLANS: readonly TourPlan[] = [
  {
    recipeId:"learning-rocket",
    title:"Inside a rocket illustration",
    subtitle:"Four recognizable parts of a simplified launch vehicle",
    learningGoal:"Identify the hull, window, fins and engine as separate named parts.",
    orderedParts:[
      {id:"hull",heading:"Start with the hull",prompt:"What makes the rocket's main outline recognizable?"},
      {id:"window",heading:"Find the viewing window",prompt:"How can a small circular detail help you recognize the object?"},
      {id:"fins",heading:"Notice the fins",prompt:"Where do the fins sit on this symbolic rocket?"},
      {id:"engine",heading:"Inspect the exhaust",prompt:"Which direction does the illustrative exhaust point?"},
    ],
  },
  {
    recipeId:"ringed-planet",
    title:"Reading a ringed-planet diagram",
    subtitle:"Three visual features of an illustrative planetary scene",
    learningGoal:"Distinguish the globe, orbiting ring symbols and nearby moon.",
    orderedParts:[
      {id:"globe",heading:"Recognize the globe",prompt:"Which outline identifies the central planet?"},
      {id:"ring",heading:"Follow the rings",prompt:"Why are the ring contours separate from the globe?"},
      {id:"moon",heading:"Locate the moon",prompt:"Where is the smaller sphere relative to the globe?"},
    ],
  },
  {
    recipeId:"flower-anatomy",
    title:"Explore a flower's visible parts",
    subtitle:"A guided look at petals, center, stem and leaves",
    learningGoal:"Identify the major illustrated flower parts and their basic roles.",
    orderedParts:[
      {id:"petals",heading:"Observe the petals",prompt:"Which shapes make up the outer flower?"},
      {id:"center",heading:"Examine the flower center",prompt:"How is the center distinguished from the petals?"},
      {id:"stem",heading:"Follow the stem",prompt:"Which part supports the blossom?"},
      {id:"leaves",heading:"Inspect the leaves",prompt:"How are the leaves connected to the stem?"},
    ],
  },
  {
    recipeId:"neural-network",
    title:"How to read a neural network",
    subtitle:"A conceptual 3–4–2 feed-forward node diagram",
    learningGoal:"Trace the input, hidden and output layers and identify their connections.",
    orderedParts:[
      {id:"inputs",heading:"Start at the input layer",prompt:"How many blue input nodes are shown?"},
      {id:"hidden",heading:"Find the hidden layer",prompt:"What role do the green middle nodes play?"},
      {id:"outputs",heading:"Locate the output layer",prompt:"Where are the result nodes?"},
      {id:"connections",heading:"Trace the connections",prompt:"Which layers are linked in this simplified example?"},
    ],
  },
];

function makeOverlay(
  title: string,
  subtitle: string,
  steps: readonly AlTourStep[],
  ids: ReadonlySet<string>
): DotInfographicLayerV1 {
  const nodes: InfographicNodeV1[] = [
    {id:"tourTitle",kind:"text",role:"heading",text:title,
      box:{x:.04,y:.015,width:.92,height:.075}},
    {id:"tourSubtitle",kind:"text",role:"caption",text:subtitle,
      box:{x:.04,y:.105,width:.92,height:.055}},
  ];
  const links: InfographicLinkV1[] = [];
  steps.forEach((step,i)=>{
    const y=.20+i*.19;
    const headingId="tourStep"+(i+1);
    const textId="tourBody"+(i+1);
    const refId="tourObject"+(i+1);
    nodes.push(
      {id:"tourPanel"+(i+1),kind:"panel",role:"step",
        box:{x:.04,y,width:.92,height:.16}},
      {id:headingId,kind:"text",role:"caption",text:step.title,
        box:{x:.08,y:y+.012,width:.84,height:.04}},
      {id:textId,kind:"text",role:"body",text:step.description,
        box:{x:.08,y:y+.060,width:.84,height:.087}},
      {id:refId,kind:"primitive-ref",role:"illustration",
        objectId:step.objectPartId},
    );
    links.push({
      id:"tourExplains"+(i+1),from:textId,to:refId,relation:"explains",
    });
    if(i>0)links.push({
      id:"tourNext"+i,
      from:"tourStep"+i,to:headingId,relation:"flows-to",
    });
  });
  // Reuse the strict T24 validator, not a parallel permissive schema.
  return validateDotInfographicLayerV1({nodes,links},ids);
}

export const AL_TOUR_IDS: readonly string[] = PLANS.map(p=>p.recipeId);

export function compileAlInfographicTour(recipeId:string):AlInfographicTour {
  if(typeof recipeId!=="string" ||
      !PLANS.some(plan=>plan.recipeId===recipeId) ||
      !AH_SEMANTIC_RECIPE_CATALOG.some(recipe=>recipe.id===recipeId)) {
    throw new RangeError("AL unknown infographic tour");
  }
  const plan=PLANS.find(p=>p.recipeId===recipeId)!;
  const recipe=ahRecipeById(recipeId);
  const byId=new Map(recipe.parts.map(part=>[part.id,part]));
  if(plan.orderedParts.length!==recipe.parts.length ||
      new Set(plan.orderedParts.map(p=>p.id)).size!==plan.orderedParts.length) {
    throw new RangeError("AL plan does not cover unique semantic parts");
  }
  const steps=plan.orderedParts.map((entry,i)=>{
    const part=byId.get(entry.id);
    if(!part)throw new RangeError("AL unknown recipe part");
    return {
      id:"tour-"+(i+1),objectPartId:part.id,number:i+1,
      title:entry.heading,description:part.meaning,prompt:entry.prompt,
    };
  });
  const overlay=makeOverlay(plan.title,plan.subtitle,steps,new Set(byId.keys()));
  return {
    format:"dot-semantic-infographic-tour",version:1,
    recipe,title:plan.title,subtitle:plan.subtitle,
    learningGoal:plan.learningGoal,steps,overlay,
    synthetic:true,readOnly:true,providerRequests:0,sceneMutations:0,
  };
}
