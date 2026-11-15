import {validateDotGeneralQuestion,
  type DotMeshGeneralCompiled} from "@/lib/dotMeshGeneralPlan";
import {
  DOT_MESH_SEMANTIC_FORMAT,compileDotMeshSemanticPlan,
  type DotMeshSemanticPlanV1,
} from "@/lib/dotMeshSemanticV1";

/**
 * Exactly two authored semantic fixtures for zero-charge local visual QA.
 * Not a substitute for topic-dependent Gemini planning, and not a
 * general-topic response fallback.
 */
export function buildDotMeshSemanticPreview(
  input:string,
):DotMeshGeneralCompiled|null{
  let question:string;
  try{question=validateDotGeneralQuestion(input);}
  catch{return null;}
  const normalized=question.trim().toLowerCase()
    .replace(/[?.!]+$/,"").trim();
  let plan:DotMeshSemanticPlanV1;
  if(normalized==="how do neural networks work"||
     normalized==="how does a neural network work"){
    plan={
      format:DOT_MESH_SEMANTIC_FORMAT,version:1,question,
      concepts:[
        {id:"inputs",label:"Input layer",role:"source"},
        {id:"hidden",label:"Hidden neurons",role:"process"},
        {id:"outputs",label:"Output layer",role:"result"},
      ],
      relations:[
        {from:"inputs",to:"hidden",kind:"flow"},
        {from:"hidden",to:"outputs",kind:"flow"},
      ],
      summary:"Neurons pass signals across layers; learned weights and activations shape the output.",
      limitation:"The 3-3-2 network is only an illustration; actual architectures and training vary.",
    };
  }else if(normalized==="how water is formed"||
           normalized==="how is water formed"||
           normalized==="how does water form"){
    plan={
      format:DOT_MESH_SEMANTIC_FORMAT,version:1,question,
      concepts:[
        {id:"hydrogen",label:"Hydrogen gas",role:"source"},
        {id:"oxygen",label:"Oxygen gas",role:"source"},
        {id:"reaction",label:"Chemical reaction",role:"process"},
        {id:"water",label:"Water molecules",role:"result"},
      ],
      relations:[
        {from:"hydrogen",to:"reaction",kind:"flow"},
        {from:"oxygen",to:"reaction",kind:"flow"},
        {from:"reaction",to:"water",kind:"flow"},
      ],
      summary:"Hydrogen and oxygen react to produce water, with atoms conserved.",
      limitation:"This model omits energy changes and reaction conditions.",
    };
  }else return null;
  return compileDotMeshSemanticPlan(plan);
}
