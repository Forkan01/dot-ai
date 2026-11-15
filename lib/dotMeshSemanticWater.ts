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
 * V1 specialized *balanced schematic* for the chemical formation of water:
 * 2 H2 + O2 -> 2 H2O. This indicates atom conservation, not bond energetics,
 * reaction conditions, real molecular shapes, or an experimental simulation.
 */
export function compileDotMeshSemanticWater(
  input:DotMeshSemanticPlanV1,
):DotMeshGeneralCompiled|null{
  if(!/\bwater\b/i.test(input.question)||
     !/\b(form(?:ed|ation|s)?|made|mak(?:e|ing)|produc(?:e|ed|tion)|synthesi[sz](?:e|ed|ation))\b/i.test(input.question)||
     input.concepts.length<3||input.concepts.length>4)return null;
  const hydrogen=input.concepts.find(c=>/hydrogen/i.test(c.label));
  const oxygen=input.concepts.find(c=>/oxygen/i.test(c.label));
  const water=input.concepts.find(c=>/water/i.test(c.label));
  if(!hydrogen||!oxygen||!water||
     new Set([hydrogen.id,oxygen.id,water.id]).size!==3)return null;
  const process=input.concepts.find(c=>
    c.id!==hydrogen.id&&c.id!==oxygen.id&&c.id!==water.id);
  if(input.concepts.length===4&&(!process||process.role!=="process"))return null;

  const objects:DotRecipeObject[]=[
    {id:hydrogen.id,label:"2 H₂ molecules",pivot:{x:82,y:188}},
    {id:oxygen.id,label:"1 O₂ molecule",pivot:{x:197,y:188}},
    {id:water.id,label:"2 H₂O molecules",pivot:{x:387,y:188}},
  ];
  if(process)objects.push({
    id:process.id,label:"2 H₂ + O₂ → 2 H₂O",
    pivot:{x:296,y:107},
  });
  const ports:DotRecipePort[]=[];
  const parts:DotRecipePart[]=[];
  const atoms:{readonly id:string;readonly owner:string;
    readonly local:{readonly x:number;readonly y:number};
    readonly element:"H"|"O"}[]=[];
  function atom(owner:string,id:string,x:number,y:number,element:"H"|"O"){
    const local={x,y};
    ports.push({id,ownerId:owner,local});
    atoms.push({id,owner,local,element});
    parts.push({
      id:"atom-"+id,ownerId:owner,
      color:element==="H"?"#72c9b1":"#6ba9d5",layer:4,
      shape:{kind:"disk",center:local,radius:element==="H"?8:12},
    });
  }
  function bond(owner:string,id:string,fromPort:string,toPort:string){
    parts.push({
      id:"bond-"+id,ownerId:owner,color:"#6689a8",layer:2,
      shape:{kind:"bar",fromPort,toPort,thickness:3},
    });
  }
  // Two hydrogen molecules = four hydrogen atoms.
  atom(hydrogen.id,"h0",-26,-38,"H");
  atom(hydrogen.id,"h1",-6,-38,"H");
  atom(hydrogen.id,"h2",-26,38,"H");
  atom(hydrogen.id,"h3",-6,38,"H");
  bond(hydrogen.id,"h-a","h0","h1");
  bond(hydrogen.id,"h-b","h2","h3");

  // One oxygen molecule = two oxygen atoms.
  atom(oxygen.id,"o0",-16,0,"O");
  atom(oxygen.id,"o1",16,0,"O");
  bond(oxygen.id,"o-a","o0","o1");

  // Two water molecules: each contains one O and two H atoms.
  for(let n=0;n<2;n++){
    const dy=n===0?-45:45;
    atom(water.id,"wo-"+n,0,dy,"O");
    atom(water.id,"whl-"+n,-19,dy+14,"H");
    atom(water.id,"whr-"+n,19,dy+14,"H");
    bond(water.id,"wo-l-"+n,"wo-"+n,"whl-"+n);
    bond(water.id,"wo-r-"+n,"wo-"+n,"whr-"+n);
  }

  // Minimal, deterministic transition cue. No bond motion or simulated
  // chemical kinetics is implied by this independent visual marker.
  if(process){
    parts.push({
      id:"reaction-line",ownerId:process.id,
      color:"#9eb5cf",layer:1,
      shape:{kind:"box",center:{x:0,y:0},
        width:64,height:4,angle:0},
    },{
      id:"reaction-end",ownerId:process.id,
      color:"#e7c36f",layer:3,
      shape:{kind:"disk",center:{x:35,y:0},radius:5},
    });
  }
  objects.push({
    id:"dot-signal",label:"Signal cue",pivot:{x:274,y:188},
  });
  parts.push({
    id:"signal-marker",ownerId:"dot-signal",
    color:"#e7c36f",layer:6,
    shape:{kind:"disk",center:{x:0,y:0},radius:5},
  });
  const recipe:DotMeshRecipeV1={
    format:"dot-mesh-recipe",version:1,id:"general-explanation",
    title:"Balanced schematic: forming water molecules",
    description:"Two hydrogen molecules and one oxygen molecule form two water molecules. A simplified atomic representation.",
    objects,ports,parts,constraints:[],rotations:[],
  };
  const beats:DotMeshGeneralBeat[]=[
    {id:"identify",startMs:0,endMs:1500,
      caption:"Two H₂ molecules and one O₂ molecule contain four H and two O atoms."},
    {id:"actuate",startMs:1500,endMs:5200,
      caption:"A schematic reaction can rearrange these atoms into two H₂O molecules."},
    {id:"explain",startMs:5200,endMs:7700,
      caption:"The balanced equation is 2 H₂ + O₂ → 2 H₂O."},
    {id:"review",startMs:7700,endMs:10000,
      caption:"This is a structural teaching model; reaction conditions and energy changes are omitted."},
  ];
  const plan:DotMeshGeneralPlan={
    format:"dot-mesh-general-experience",version:1,
    question:input.question,recipe,durationMs:10000,beats,
    motions:[{
      objectId:"dot-signal",kind:"translate",
      startMs:1500,endMs:7700,dx:20,dy:0,turns:0,
    }],
  };
  return assertDotMeshGeneralVisualQuality(
    parseDotMeshGeneralPlan(plan,input.question),
  );
}
