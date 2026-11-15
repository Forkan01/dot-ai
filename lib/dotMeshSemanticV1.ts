import {
  parseDotMeshGeneralPlan,
  validateDotGeneralQuestion,
  type DotMeshGeneralCompiled,
  type DotMeshGeneralPlan,
  type DotMeshGeneralBeat,
  type DotMeshGeneralMotion,
} from "@/lib/dotMeshGeneralPlan";
import {assertDotMeshGeneralVisualQuality} from "@/lib/dotMeshGeneralVisualQuality";
import {compileDotMeshSemanticNeural} from "@/lib/dotMeshSemanticNeural";
import {compileDotMeshSemanticWater} from "@/lib/dotMeshSemanticWater";
import {
  composeDotSemanticObject,composeDotSemanticArrow,
  isDotSemanticVisual,type DotSemanticVisual,
} from "@/lib/dotMeshSemanticVisualGrammar";
import type {
  DotMeshRecipeV1,DotRecipeObject,DotRecipePart,DotRecipePort,
} from "@/lib/dotMeshG4Recipes";

export const DOT_MESH_SEMANTIC_FORMAT="dot-mesh-semantic-v1" as const;
type Role="source"|"process"|"result"|"context";
type RelationKind="flow"|"influence"|"sequence"|"link";
export interface DotMeshSemanticConcept{
  readonly id:string;
  readonly label:string;
  readonly role:Role;
  readonly visual?:DotSemanticVisual;
}
export interface DotMeshSemanticRelation{
  readonly from:string;
  readonly to:string;
  readonly kind:RelationKind;
}
export interface DotMeshSemanticPlanV1{
  readonly format:typeof DOT_MESH_SEMANTIC_FORMAT;
  readonly version:1;
  readonly question:string;
  readonly concepts:readonly DotMeshSemanticConcept[];
  readonly relations:readonly DotMeshSemanticRelation[];
  readonly summary:string;
  readonly limitation:string;
}
const ID=/^[a-z][a-z0-9-]{0,47}$/;
const UNSAFE=/[<>{}\u0000-\u001f\u007f]/;
const BG="#6689a8";
const record=(v:unknown):Record<string,unknown>=>{
  if(!v||typeof v!=="object"||Array.isArray(v)){
    throw new RangeError("DOT semantic plan expects a JSON record");
  }
  return v as Record<string,unknown>;
};
const exact=(v:unknown,keys:readonly string[])=>{
  const r=record(v);
  if(Object.keys(r).length!==keys.length||
     Object.keys(r).some(k=>!keys.includes(k))){
    throw new RangeError("DOT semantic plan has unexpected or missing fields");
  }
  return r;
};
const safeText=(v:unknown,min:number,max:number):string=>{
  if(typeof v!=="string"||v.trim()!==v||
     v.length<min||v.length>max||UNSAFE.test(v)){
    throw new RangeError("DOT semantic plan text outside safe bounds");
  }
  return v;
};
const validId=(v:unknown):string=>{
  if(typeof v!=="string"||!ID.test(v))throw new RangeError(
    "DOT semantic plan invalid concept ID",
  );
  return v;
};
export function parseDotMeshSemanticPlan(
  raw:unknown,expectedQuestion:string,
):DotMeshSemanticPlanV1{
  const expected=validateDotGeneralQuestion(expectedQuestion);
  const top=exact(raw,[
    "format","version","question","concepts","relations",
    "summary","limitation",
  ]);
  if(top.format!==DOT_MESH_SEMANTIC_FORMAT||top.version!==1||
     top.question!==expected){
    throw new RangeError("DOT semantic plan identity or question mismatch");
  }
  if(!Array.isArray(top.concepts)||top.concepts.length<2||
     top.concepts.length>5||!Array.isArray(top.relations)||
     top.relations.length>6){
    throw new RangeError("DOT semantic plan exceeds concept/link budget");
  }
  const concepts:DotMeshSemanticConcept[]=top.concepts.map(value=>{
    const c=record(value);
    const keys=Object.keys(c);
    if(!((keys.length===3||keys.length===4)&&
      keys.every(k=>["id","label","role","visual"].includes(k))&&
      ["id","label","role"].every(k=>Object.hasOwn(c,k)))){
      throw new RangeError("DOT semantic plan has unexpected or missing fields");
    }
    if(c.role!=="source"&&c.role!=="process"&&
       c.role!=="result"&&c.role!=="context"){
      throw new RangeError("DOT semantic plan unknown concept role");
    }
    if(Object.hasOwn(c,"visual")&&!isDotSemanticVisual(c.visual)){
      throw new RangeError("DOT semantic plan unsupported visual hint");
    }
    return {
      id:validId(c.id),label:safeText(c.label,2,64),role:c.role,
      ...(Object.hasOwn(c,"visual")?
        {visual:c.visual as DotSemanticVisual}:{}),
    };
  });
  const ids=new Set(concepts.map(c=>c.id));
  if(ids.size!==concepts.length||ids.has("dot-signal")){
    throw new RangeError("DOT semantic plan duplicate/reserved concept ID");
  }
  const pairs=new Set<string>();
  const relations:DotMeshSemanticRelation[]=top.relations.map(value=>{
    const r=exact(value,["from","to","kind"]);
    const from=validId(r.from),to=validId(r.to);
    if(!ids.has(from)||!ids.has(to)||from===to){
      throw new RangeError("DOT semantic plan invalid relationship reference");
    }
    if(r.kind!=="flow"&&r.kind!=="influence"&&
       r.kind!=="sequence"&&r.kind!=="link"){
      throw new RangeError("DOT semantic plan unknown relationship");
    }
    const pair=from+":"+to;
    if(pairs.has(pair)){
      throw new RangeError("DOT semantic plan duplicate relationship");
    }
    pairs.add(pair);
    return {from,to,kind:r.kind};
  });
  return {
    format:DOT_MESH_SEMANTIC_FORMAT,version:1,question:expected,
    concepts,relations,
    summary:safeText(top.summary,12,160),
    limitation:safeText(top.limitation,12,160),
  };
}
export function parseDotMeshSemanticJson(
  text:string,expectedQuestion:string,
):DotMeshSemanticPlanV1{
  if(typeof text!=="string"||text.length<100||text.length>8000){
    throw new RangeError("DOT semantic plan JSON length outside budget");
  }
  let raw:unknown;
  try{raw=JSON.parse(text) as unknown;}
  catch{throw new RangeError("DOT semantic plan invalid JSON");}
  return parseDotMeshSemanticPlan(raw,expectedQuestion);
}
type Point={readonly x:number;readonly y:number};
function positions(count:number):readonly Point[]{
  if(count<=4){
    const step=320/(count-1);
    return Array.from({length:count},(_,i)=>({
      x:80+i*step,y:180,
    }));
  }
  return [
    {x:90,y:120},{x:240,y:120},{x:390,y:120},
    {x:160,y:255},{x:320,y:255},
  ];
}
const beat=(id:DotMeshGeneralBeat["id"],a:number,b:number,caption:string):
DotMeshGeneralBeat=>({id,startMs:a,endMs:b,caption});
function safeCaption(message:string):string{
  const text=message.slice(0,160);
  if(text.length<12||UNSAFE.test(text)){
    throw new RangeError("DOT semantic caption cannot be represented safely");
  }
  return text;
}

/**
 * Deterministic model-neutral mesh construction. No new API request, scene
 * script, free-form provider geometry, or unbounded layout optimization.
 *
 * Relations become a real port-linked mesh bar. A separate independent cue
 * supplies meaningful bounded motion without breaking a connected part.
 */
export function compileDotMeshSemanticPlan(
  semantic:DotMeshSemanticPlanV1,
):DotMeshGeneralCompiled{
  const input=parseDotMeshSemanticPlan(semantic,semantic.question);
  const specialized=compileDotMeshSemanticNeural(input) ??
    compileDotMeshSemanticWater(input);
  if(specialized!==null)return specialized;
  const xy=positions(input.concepts.length);
  const byId=new Map(input.concepts.map((c,i)=>[c.id,xy[i]]));
  const objects:DotRecipeObject[]=input.concepts.map((c,i)=>({
    id:c.id,label:c.label,pivot:xy[i],
  }));
  const parts:DotRecipePart[]=[];
  const ports:DotRecipePort[]=[];
  input.concepts.forEach((c,i)=>{
    parts.push(...composeDotSemanticObject(c.id,c.role,i,c.visual));
  });
  input.relations.forEach((edge,i)=>{
    const from=byId.get(edge.from)!,to=byId.get(edge.to)!;
    const dx=to.x-from.x,dy=to.y-from.y;
    const length=Math.hypot(dx,dy);
    if(length<55||length>380){
      throw new RangeError("DOT semantic relationship outside safe layout");
    }
    const ux=dx/length,uy=dy/length;
    const pa="start-"+i,pb="end-"+i;
    ports.push({
      id:pa,ownerId:edge.from,local:{x:ux*28,y:uy*28},
    },{
      id:pb,ownerId:edge.to,local:{x:-ux*28,y:-uy*28},
    });
    parts.push({
      id:"connection-"+i,ownerId:edge.from,
      color:BG,layer:1,
      shape:{kind:"bar",fromPort:pa,toPort:pb,thickness:3},
    });
    const arrow=composeDotSemanticArrow(i,edge.to,from,to,edge.kind);
    if(arrow)parts.push(arrow);
  });
  const motions:DotMeshGeneralMotion[]=[];
  if(input.relations.length>0){
    const edge=input.relations[0];
    const from=byId.get(edge.from)!,to=byId.get(edge.to)!;
    const length=Math.hypot(to.x-from.x,to.y-from.y);
    const vx=(to.x-from.x)/length,vy=(to.y-from.y)/length;
    const marker:Point={
      x:from.x+(to.x-from.x)*.45,
      y:from.y+(to.y-from.y)*.45,
    };
    objects.push({id:"dot-signal",label:"Signal cue",pivot:marker});
    parts.push({
      id:"signal-marker",ownerId:"dot-signal",color:"#e7c36f",layer:6,
      shape:{kind:"disk",center:{x:0,y:0},radius:6},
    });
    motions.push({
      objectId:"dot-signal",kind:"translate",
      startMs:1500,endMs:7700,
      dx:Math.round(vx*20*100)/100,dy:Math.round(vy*20*100)/100,
      turns:0,
    });
  }else{
    motions.push({
      objectId:input.concepts[0].id,kind:"translate",
      startMs:1500,endMs:7700,dx:12,dy:0,turns:0,
    });
  }
  const captions:readonly [string,string,string,string]=[
    safeCaption("This diagram identifies "+input.concepts[0].label+
      " and "+input.concepts[1].label+" as important elements."),
    input.relations.length>0
      ?"The moving cue highlights one relationship between the shown elements."
      :"A subtle movement highlights a concept in this simplified model.",
    input.summary,input.limitation,
  ];
  const beats:DotMeshGeneralBeat[]=[
    beat("identify",0,1500,captions[0]),
    beat("actuate",1500,5200,captions[1]),
    beat("explain",5200,7700,captions[2]),
    beat("review",7700,10000,captions[3]),
  ];
  const recipe:DotMeshRecipeV1={
    format:"dot-mesh-recipe",version:1,
    id:"general-explanation",
    title:safeCaption("Visual explanation: "+input.concepts[0].label)
      .slice(0,100),
    description:input.summary,
    objects,ports,parts,constraints:[],rotations:[],
  };
  const plan:DotMeshGeneralPlan={
    format:"dot-mesh-general-experience",version:1,
    question:input.question,recipe,durationMs:10000,beats,motions,
  };
  return assertDotMeshGeneralVisualQuality(
    parseDotMeshGeneralPlan(plan,input.question),
  );
}

export function dotMeshSemanticSystemInstruction():string{
  const example:DotMeshSemanticPlanV1={
    format:DOT_MESH_SEMANTIC_FORMAT,version:1,
    question:"How does a tap regulate water flow?",
    concepts:[
      {id:"inlet",label:"Water inlet",role:"source"},
      {id:"valve",label:"Flow valve",role:"process",visual:"hexagon"},
      {id:"outlet",label:"Water outlet",role:"result"},
    ],
    relations:[
      {from:"inlet",to:"valve",kind:"flow"},
      {from:"valve",to:"outlet",kind:"flow"},
    ],
    summary:"The valve controls whether water can pass from the inlet to the outlet.",
    limitation:"This is a simplified flow diagram, not a pressure or fluid simulation.",
  };
  return [
    "You are DOT Engine's compact semantic visual planner.",
    "Return exactly ONE JSON object using dot-mesh-semantic-v1, version 1.",
    "The server constructs all geometry, coordinates, ports, animation, and final dot-mesh-general-experience locally. Do NOT generate mesh parts, recipe, pivots, ports, constraints, keyframes or shader code.",
    "Use EXACT top-level keys: format, version, question, concepts, relations, summary, limitation.",
    "Set question exactly to the user's question. Use 2-5 concepts with REQUIRED id,label,role and OPTIONAL visual. IDs must be unique lowercase hyphenated words (a-z, 0-9, hyphen) starting with a letter. Labels must be specific and meaningful (2-64 characters).",
    "Optional visual hints are restricted to ellipse, hexagon, box, diamond, triangle, capsule, ring, gear. Choose one appropriate shape when useful; otherwise omit visual and DOT will select by semantic role. Visual hints select safe engine templates, never raw geometry.",
    "Role must be one of source, process, result, context. Use 0-6 relations with ONLY from,to,kind; relation IDs must refer to listed concepts, and from!=to.",
    "Relation kind must be one of flow, influence, sequence, link. Do not repeat an ordered pair.",
    "summary and limitation each contain 12-160 characters, plain text without markup or newlines. The summary must faithfully explain the modeled topic; the limitation must mention omitted context or simplification.",
    "Prefer 3 or 4 concepts and 2-3 relations. Cover the actual learning question; do not copy the unrelated example subject.",
    "Before returning, check references, labels, scientific caution, and that this JSON has NO extra fields. Return ONLY final JSON, with no commentary.",
    "Example format (unrelated question; DO NOT copy its topic):",
    JSON.stringify(example),
  ].join("\n");
}
