import type {
  DotMeshRecipeV1,DotRecipePart,DotRecipeObject,DotRecipePort,
} from "@/lib/dotMeshG4Recipes";
import {
  DOT_GENERAL_SCENE_ID,
  parseDotMeshGeneralPlan,
  type DotMeshGeneralCompiled,
  type DotMeshGeneralMotion,
  type DotMeshGeneralPlan,
  type DotMeshGeneralBeat,
} from "@/lib/dotMeshGeneralPlan";

type Family="photosynthesis"|"solar-orbit"|"circuit"|"water-cycle";
type Palette="#e7c36f"|"#72c9b1"|"#6ba9d5"|"#9eb5cf"|"#bf95e0"|"#d7a876"|"#6689a8";
const obj=(id:string,label:string,x:number,y:number):DotRecipeObject=>({
  id,label,pivot:{x,y},
});
const disk=(id:string,ownerId:string,radius:number,color:Palette,layer=3):DotRecipePart=>({
  id,ownerId,color,layer,shape:{kind:"disk",center:{x:0,y:0},radius},
});
const box=(id:string,ownerId:string,width:number,height:number,color:Palette,layer=2):DotRecipePart=>({
  id,ownerId,color,layer,
  shape:{kind:"box",center:{x:0,y:0},width,height,angle:0},
});
const ring=(id:string,ownerId:string,outerRadius:number,innerRadius:number,color:Palette,layer=1):DotRecipePart=>({
  id,ownerId,color,layer,
  shape:{kind:"ring",center:{x:0,y:0},outerRadius,innerRadius},
});
const move=(objectId:string,dx:number,dy:number,startMs=1500,endMs=7700):DotMeshGeneralMotion=>({
  objectId,kind:"translate",startMs,endMs,dx,dy,turns:0,
});
const spin=(objectId:string,turns:number,startMs=1500,endMs=9700):DotMeshGeneralMotion=>({
  objectId,kind:"rotate",startMs,endMs,dx:0,dy:0,turns,
});
const orbit=(objectId:string,radius:number,startMs=1500,endMs=9700):DotMeshGeneralMotion=>({
  objectId,kind:"orbit",startMs,endMs,dx:radius,dy:radius,turns:1,
});
const beats=(captions:readonly [string,string,string,string]):DotMeshGeneralBeat[]=>{
  const ids=["identify","actuate","explain","review"] as const;
  const starts=[0,1500,5200,7700];
  const ends=[1500,5200,7700,10000];
  return ids.map((id,i)=>({
    id,startMs:starts[i],endMs:ends[i],caption:captions[i],
  }));
};
const recipe=(title:string,description:string,
  objects:readonly DotRecipeObject[],parts:readonly DotRecipePart[],
  ports:readonly DotRecipePort[]=[],
):DotMeshRecipeV1=>({
  format:"dot-mesh-recipe",version:1,id:DOT_GENERAL_SCENE_ID,
  title,description,objects,ports,parts,constraints:[],rotations:[],
});
function offline(
  question:string,scene:DotMeshRecipeV1,
  descriptions:readonly [string,string,string,string],
  motions:readonly DotMeshGeneralMotion[],
):DotMeshGeneralCompiled{
  const plan:DotMeshGeneralPlan={
    format:"dot-mesh-general-experience",version:1,
    question,recipe:scene,durationMs:10000,
    beats:beats(descriptions),motions,
  };
  return parseDotMeshGeneralPlan(plan,question);
}
export const DOT_GENERAL_OFFLINE_FAMILIES:ReadonlyArray<{
  readonly family:Family;readonly label:string;readonly prompt:string;
}>=[
  {family:"photosynthesis",label:"Photosynthesis",prompt:"How does photosynthesis work?"},
  {family:"solar-orbit",label:"Sun & Earth orbit",prompt:"How does Earth orbit the Sun?"},
  {family:"circuit",label:"Electric circuit",prompt:"How does a simple electric circuit work?"},
  {family:"water-cycle",label:"Water cycle",prompt:"How does the water cycle work?"},
];
export function resolveDotMeshGeneralOfflineFamily(
  input:string,
):Family|null{
  if(typeof input!=="string")return null;
  const q=input.trim();
  if(q.length<4||q.length>120||
     /[<>{}\u0000-\u001f\u007f]/.test(q))return null;
  const groups=[
    ["photosynthesis",/\b(?:photosynthesis|plants?\s+make\s+food)\b/i],
    ["solar-orbit",/\b(?:orbits?|earth\s+(?:around|revolves)|solar\s+system)\b/i],
    ["circuit",/\b(?:electric\s+circuits?|circuits?|battery\s+and\s+bulb)\b/i],
    ["water-cycle",/\b(?:water\s+cycle|evaporation\s+and\s+condensation)\b/i],
  ] as const;
  const found=groups.filter(([,rx])=>rx.test(q));
  return found.length===1?found[0][0]:null;
}
export function buildDotMeshGeneralOffline(
  input:string,
):DotMeshGeneralCompiled|null{
  const family=resolveDotMeshGeneralOfflineFamily(input);
  if(!family)return null;
  const question=input.trim();
  switch(family){
    case "photosynthesis":return offline(question,recipe(
      "Photosynthesis: the major inputs and products",
      "A schematic leaf showing light, water and carbon dioxide inputs, and oxygen and sugar outputs.",
      [
        obj("sun","Light energy",92,88),obj("leaf","Leaf",238,166),
        obj("water","Water",95,267),obj("carbon","Carbon dioxide",368,82),
        obj("sugar","Sugars",257,291),obj("oxygen","Oxygen",365,273),
      ],
      [
        disk("sun-disk","sun",24,"#e7c36f"),
        disk("leaf-body","leaf",44,"#72c9b1"),
        ring("leaf-inner","leaf",36,32,"#6689a8",4),
        disk("water-disk","water",18,"#6ba9d5"),
        disk("carbon-disk","carbon",17,"#9eb5cf"),
        box("sugar-block","sugar",42,26,"#d7a876"),
        disk("oxygen-disk","oxygen",20,"#bf95e0"),
      ]),
      [
        "A leaf needs light, water and carbon dioxide to make sugars.",
        "Water and carbon dioxide enter the overall photosynthesis process.",
        "Light energy helps form sugars, while oxygen is released.",
        "This is a schematic of inputs and outputs, not molecular reaction kinetics.",
      ],[
        move("water",0,-18),
        move("carbon",-14,12),
        move("oxygen",14,-10,5200,9700),
      ]);
    case "solar-orbit":return offline(question,recipe(
      "Earth orbiting the Sun",
      "A schematic circular orbit showing an Earth-like planet moving around a stationary Sun.",
      [
        obj("sun","Sun",238,172),obj("orbit-guide","Orbit path",238,172),
        obj("earth","Earth",308,172),
      ],
      [
        disk("sun-core","sun",28,"#e7c36f",4),
        ring("orbital-track","orbit-guide",71,69,"#6689a8",1),
        disk("earth-disk","earth",15,"#6ba9d5",5),
        disk("earth-marker","earth",5,"#72c9b1",6),
      ]),
      [
        "Earth travels around the Sun; the track shown is a simplified circle.",
        "Earth moves around the Sun while the Sun remains at the center of this model.",
        "One complete orbit is shown; its speed and shape are schematic, not to scale.",
        "Real planetary orbits are elliptical, and the objects and distances are not to scale.",
      ],[
        orbit("earth",70),
      ]);
    case "circuit":return offline(question,recipe(
      "Battery, switch and lamp: a simple circuit",
      "Schematic electrical circuit with a battery, switching element, lamp and moving charge indicator.",
      [
        obj("battery","Battery",103,201),obj("switch","Switch",225,104),
        obj("bulb","Lamp",356,201),
        obj("wire","Conductor",225,176),
        obj("charge","Charge cue",228,231),
      ],
      [
        box("battery-case","battery",43,71,"#6689a8"),
        box("switch-case","switch",45,12,"#d7a876"),
        ring("lamp-rim","bulb",26,22,"#e7c36f"),
        disk("lamp-core","bulb",15,"#e7c36f",4),
        disk("charge-cue","charge",6,"#6ba9d5",5),
        {id:"wire-a",ownerId:"wire",color:"#6689a8",layer:1,
          shape:{kind:"bar",fromPort:"battery-top",
            toPort:"switch-left",thickness:3}},
        {id:"wire-b",ownerId:"wire",color:"#6689a8",layer:1,
          shape:{kind:"bar",fromPort:"switch-right",
            toPort:"lamp-top",thickness:3}},
        {id:"wire-c",ownerId:"wire",color:"#6689a8",layer:1,
          shape:{kind:"bar",fromPort:"lamp-bottom",
            toPort:"battery-bottom",thickness:3}},
      ],[
        {id:"battery-top",ownerId:"battery",local:{x:0,y:-35}},
        {id:"battery-bottom",ownerId:"battery",local:{x:0,y:35}},
        {id:"switch-left",ownerId:"switch",local:{x:-22,y:0}},
        {id:"switch-right",ownerId:"switch",local:{x:22,y:0}},
        {id:"lamp-top",ownerId:"bulb",local:{x:0,y:-25}},
        {id:"lamp-bottom",ownerId:"bulb",local:{x:0,y:25}},
      ]),
      [
        "This schematic shows a battery, a closed switch, a lamp, and connecting conductors.",
        "A closed conducting path can allow electric current through the lamp.",
        "The moving marker is a teaching cue, not an actual electron-speed simulation.",
        "Circuit behavior depends on voltage, resistance and components not modeled here.",
      ],[
        move("charge",23,0),
      ]);
    case "water-cycle":return offline(question,recipe(
      "Water cycle: evaporation, clouds and rainfall",
      "Schematic surface water and cloud with moving vapor and rain indicators, not a weather model.",
      [
        obj("sun","Sunlight",95,85),obj("sea","Surface water",240,307),
        obj("cloud","Clouds",316,107),obj("vapor","Water vapor",153,237),
        obj("rain","Rain",365,199),
      ],
      [
        disk("sun-body","sun",22,"#e7c36f"),
        box("sea-body","sea",260,29,"#6ba9d5"),
        disk("cloud-body","cloud",38,"#9eb5cf"),
        disk("cloud-puff","cloud",22,"#bf95e0",4),
        disk("vapor-drop","vapor",8,"#72c9b1"),
        disk("rain-drop","rain",10,"#6ba9d5"),
      ]),
      [
        "Sunlight heats surface water, helping water evaporate into vapor.",
        "Warm water vapor rises and can cool to form cloud droplets.",
        "Cloud droplets can grow and eventually fall as rain or snow.",
        "This loop illustrates stages of the cycle, not real atmospheric dynamics.",
      ],[
        move("vapor",0,-23),
        move("rain",0,24,5200,9700),
      ]);
  }
}
