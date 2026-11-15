import {
  parseDotMeshGeneralPlan,type DotMeshGeneralCompiled,
  type DotMeshGeneralPlan,type DotMeshGeneralBeat,
} from "@/lib/dotMeshGeneralPlan";
import {assertDotMeshGeneralVisualQuality} from "@/lib/dotMeshGeneralVisualQuality";
import type {
  DotMeshRecipeV1,DotRecipeObject,DotRecipePart,DotRecipePort,
} from "@/lib/dotMeshG4Recipes";
import type {DotMeshSemanticPlanV1,DotMeshSemanticConcept} from
  "@/lib/dotMeshSemanticV1";

/**
 * Semantic specialization for introductory feed-forward neural networks:
 * a clearly labeled 3-3-2 neuron topology, with 15 actual mesh connections.
 * This is an illustrative toy architecture, NOT an assertion that all real
 * neural networks have these sizes, weights or activation functions.
 */
export function compileDotMeshSemanticNeural(
  input:DotMeshSemanticPlanV1,
):DotMeshGeneralCompiled|null{
  if(!/\b(neural networks?|neural nets?|deep learning)\b/i.test(input.question)||
     input.concepts.length!==3)return null;
  const source=input.concepts.find(c=>c.role==="source");
  const process=input.concepts.find(c=>c.role==="process");
  const result=input.concepts.find(c=>c.role==="result");
  if(!source||!process||!result)return null;
  const columns:readonly {
    concept:DotMeshSemanticConcept;
    x:number;
    offsets:readonly number[];
    color:string;
  }[]=[
    {concept:source,x:94,offsets:[-44,0,44],color:"#72c9b1"},
    {concept:process,x:240,offsets:[-44,0,44],color:"#bf95e0"},
    {concept:result,x:386,offsets:[-24,24],color:"#e7c36f"},
  ];
  const objects:DotRecipeObject[]=columns.map(col=>({
    id:col.concept.id,label:col.concept.label,
    pivot:{x:col.x,y:177},
  }));
  const ports:DotRecipePort[]=[];
  const parts:DotRecipePart[]=[];
  const nodePorts:string[][]=[];
  columns.forEach((col,colIndex)=>{
    const row:string[]=[];
    col.offsets.forEach((offset,i)=>{
      const id="neuron-"+colIndex+"-"+i;
      ports.push({
        id,ownerId:col.concept.id,local:{x:0,y:offset},
      });
      parts.push({
        id:"body-"+colIndex+"-"+i,ownerId:col.concept.id,
        color:col.color,layer:4,
        shape:{kind:"disk",center:{x:0,y:offset},radius:10},
      });
      row.push(id);
    });
    nodePorts.push(row);
  });
  let line=0;
  for(let layer=0;layer<2;layer++){
    for(const fromPort of nodePorts[layer]){
      for(const toPort of nodePorts[layer+1]){
        parts.push({
          id:"edge-"+line++,ownerId:columns[layer].concept.id,
          color:"#6689a8",layer:1,
          shape:{kind:"bar",fromPort,toPort,thickness:2},
        });
      }
    }
  }
  // Eight neuron disks + fifteen mesh connectors + one animated cue = 24
  // recipe parts, exactly within the existing G5.5 construction budget.
  objects.push({
    id:"dot-signal",label:"Signal cue",
    pivot:{x:166,y:133},
  });
  parts.push({
    id:"signal-marker",ownerId:"dot-signal",
    color:"#e7c36f",layer:6,
    shape:{kind:"disk",center:{x:0,y:0},radius:5},
  });
  const recipe:DotMeshRecipeV1={
    format:"dot-mesh-recipe",version:1,id:"general-explanation",
    title:"Illustrative feed-forward neural network",
    description:input.summary,
    objects,ports,parts,constraints:[],rotations:[],
  };
  const beats:DotMeshGeneralBeat[]=[
    {id:"identify",startMs:0,endMs:1500,
      caption:"Inputs, hidden neurons and outputs form a simplified neural network."},
    {id:"actuate",startMs:1500,endMs:5200,
      caption:"The moving marker illustrates information passing between layers."},
    {id:"explain",startMs:5200,endMs:7700,
      caption:input.summary},
    {id:"review",startMs:7700,endMs:10000,
      caption:input.limitation},
  ];
  const plan:DotMeshGeneralPlan={
    format:"dot-mesh-general-experience",version:1,
    question:input.question,recipe,durationMs:10000,beats,
    motions:[{
      objectId:"dot-signal",kind:"translate",
      startMs:1500,endMs:7700,dx:22,dy:0,turns:0,
    }],
  };
  return assertDotMeshGeneralVisualQuality(
    parseDotMeshGeneralPlan(plan,input.question),
  );
}
