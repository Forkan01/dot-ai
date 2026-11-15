import {
  compileDotMeshRecipe,dotMeshRecipePoseProvider,
  type DotMeshRecipeV1,type DotMeshRecipeResult,
} from "@/lib/dotMeshG4Recipes";
import {parseDotMeshGeneralRecipe} from "@/lib/dotMeshG5PlanValidation";
import type {
  DotHybridPoseProvider,DotHybridObjectPose,
} from "@/lib/dotHybridMeshScene";

export const DOT_GENERAL_SCENE_ID="general-explanation";
export const DOT_GENERAL_DURATION_MS=10000;
const IDS=["identify","actuate","explain","review"] as const;
const START=[0,1500,5200,7700] as const;
const END=[1500,5200,7700,10000] as const;
const SAFE_TEXT=/[<>{}\u0000-\u001f\u007f]/;
export interface DotMeshGeneralBeat {
  readonly id:"identify"|"actuate"|"explain"|"review";
  readonly startMs:number;readonly endMs:number;
  readonly caption:string;
}
export interface DotMeshGeneralMotion {
  readonly objectId:string;
  readonly kind:"translate"|"rotate"|"orbit";
  readonly startMs:number;readonly endMs:number;
  readonly dx:number;readonly dy:number;readonly turns:number;
}
export interface DotMeshGeneralPlan {
  readonly format:"dot-mesh-general-experience";
  readonly version:1;
  readonly question:string;
  readonly recipe:DotMeshRecipeV1;
  readonly durationMs:10000;
  readonly beats:readonly DotMeshGeneralBeat[];
  readonly motions:readonly DotMeshGeneralMotion[];
}
export interface DotMeshGeneralCompiled {
  readonly plan:DotMeshGeneralPlan;
  readonly mesh:DotMeshRecipeResult;
  readonly pose:DotHybridPoseProvider;
  readonly envelope:{
    readonly minX:number;readonly maxX:number;
    readonly minY:number;readonly maxY:number;
  };
  readonly sampledFrames:number;
}
const exact=(value:unknown,names:readonly string[]):Record<string,unknown>=>{
  if(value===null||typeof value!=="object"||Array.isArray(value)){
    throw new RangeError("DOT general plan expects a JSON object");
  }
  const obj=value as Record<string,unknown>;
  const keys=Object.keys(obj);
  if(keys.length!==names.length||keys.some(k=>!names.includes(k))){
    throw new RangeError("DOT general plan unexpected/missing JSON field");
  }
  return obj;
};
const sane=(v:unknown,min:number,max:number):v is number=>
  typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const caption=(raw:unknown):string=>{
  if(typeof raw!=="string"||raw.length<12||raw.length>160||
     SAFE_TEXT.test(raw)){
    throw new RangeError("DOT general plan unsafe educational caption");
  }
  return raw;
};
export function validateDotGeneralQuestion(raw:unknown):string{
  if(typeof raw!=="string"||
     raw.trim()!==raw||raw.length<4||raw.length>120||
     SAFE_TEXT.test(raw)){
    throw new RangeError("DOT general topic requires 4–120 plain-text characters");
  }
  return raw;
};
const ease=(x:number)=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
const progress=(now:number,a:number,b:number):number=>{
  if(now<=a||now>=b)return 0;
  const u=(now-a)/(b-a);
  // Smooth excursion that RETURNS to origin: no cross-loop jumps.
  return Math.sin(Math.PI*ease(u))**2;
};
function motionPose(
  motions:readonly DotMeshGeneralMotion[],recipe:DotMeshRecipeV1,
):DotHybridPoseProvider{
  const baseline=dotMeshRecipePoseProvider(recipe,DOT_GENERAL_DURATION_MS);
  const lookup=new Map(motions.map(m=>[m.objectId,m]));
  return (id,elapsedMs):DotHybridObjectPose=>{
    const rest=baseline(id,elapsedMs);
    const rule=lookup.get(id);
    if(!rule)return rest;
    const amount=progress(elapsedMs,rule.startMs,rule.endMs);
    if(rule.kind==="orbit"){
      const active=elapsedMs>=rule.startMs&&elapsedMs<=rule.endMs;
      const u=active?ease((elapsedMs-rule.startMs)/
        (rule.endMs-rule.startMs)):0;
      const a=u*2*Math.PI*rule.turns;
      return {dx:rest.dx+rule.dx*(Math.cos(a)-1),
        dy:rest.dy+rule.dy*Math.sin(a),
        rotation:rest.rotation};
    }
    return {
      dx:rest.dx+rule.dx*amount,
      dy:rest.dy+rule.dy*amount,
      rotation:rest.rotation+2*Math.PI*rule.turns*amount,
    };
  };
}
function assertIndependentMotion(
  recipe:DotMeshRecipeV1,motion:DotMeshGeneralMotion,
):void{
  const object=recipe.objects.find(o=>o.id===motion.objectId);
  if(!object||recipe.rotations.some(r=>r.objectId===motion.objectId)){
    throw new RangeError("DOT general motion targets unsupported object");
  }
  const objectPorts=new Set(recipe.ports.filter(p=>p.ownerId===motion.objectId)
    .map(p=>p.id));
  const connected=recipe.parts.some(p=>
    (p.shape.kind==="bar"||p.shape.kind==="tube-walls")&&
    (objectPorts.has(p.shape.fromPort)||objectPorts.has(p.shape.toPort)));
  const constrained=recipe.constraints.some(c=>{
    if(c.kind==="gear-pitch")return c.firstId===motion.objectId||
      c.secondId===motion.objectId;
    if(c.kind==="port-in-box"){
      return objectPorts.has(c.portId)||
        recipe.parts.some(p=>p.id===c.boxPartId&&
          p.ownerId===motion.objectId);
    }
    return objectPorts.has(c.firstPort)||objectPorts.has(c.secondPort);
  });
  if(connected||constrained){
    throw new RangeError(
      "DOT general motion would disconnect a mechanical link or constraint",
    );
  }
  if(motion.kind==="rotate"&&!recipe.parts.some(p=>
    p.ownerId===motion.objectId&&["ring","disk","box","gear","arc","ellipse","polygon","capsule"].includes(p.shape.kind))){
    throw new RangeError("DOT general rotation requires a stable surface");
  }
}
function swept(
  mesh:DotMeshRecipeResult,pose:DotHybridPoseProvider,
):DotMeshGeneralCompiled["envelope"]&{readonly samples:number}{
  const map=new Map(mesh.scene.objects.map(o=>[o.id,o]));
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  const times=new Set([0,1,1499,1500,5199,5200,7699,7700,9999,10000]);
  for(let t=0;t<=10000;t+=100)times.add(t);
  for(const t of times){
    for(const part of mesh.scene.parts){
      const obj=map.get(part.objectId)!;
      const p=pose(obj.id,t);
      if(![p.dx,p.dy,p.rotation].every(Number.isFinite)){
        throw new RangeError("DOT general animation emitted nonfinite transform");
      }
      const co=Math.cos(p.rotation),si=Math.sin(p.rotation);
      for(const v of part.mesh.vertices){
        const dx=v.x-obj.pivot.x,dy=v.y-obj.pivot.y;
        const x=obj.pivot.x+p.dx+dx*co-dy*si;
        const y=obj.pivot.y+p.dy+dx*si+dy*co;
        if(![x,y].every(Number.isFinite)||
           x<-.00001||x>480.00001||
           y<-.00001||y>360.00001){
          throw new RangeError("DOT general animation leaves mesh stage");
        }
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
    }
  }
  return {minX,maxX,minY,maxY,samples:times.size};
}
export function parseDotMeshGeneralPlan(
  input:unknown,expectedQuestion:string,
):DotMeshGeneralCompiled{
  const question=validateDotGeneralQuestion(expectedQuestion);
  const top=exact(input,[
    "format","version","question","recipe","durationMs","beats","motions",
  ]);
  if(top.format!=="dot-mesh-general-experience"||
     top.version!==1||top.question!==question||
     top.durationMs!==DOT_GENERAL_DURATION_MS){
    throw new RangeError("DOT general scene identity or duration mismatch");
  }
  const recipe=parseDotMeshGeneralRecipe(top.recipe,DOT_GENERAL_SCENE_ID);
  // Do not accept a syntactically valid but obviously placeholder scene
  // as an educational result for any arbitrary question.
  if(recipe.objects.some(o=>
     /^(?:object|thing|shape|placeholder|generic|unnamed)(?:\s*[-#]?\s*\d+)?$/i.test(o.label.trim()))){
    throw new RangeError("DOT general scene contains placeholder objects");
  }
  if(!Array.isArray(top.beats)||top.beats.length!==4){
    throw new RangeError("DOT general plan requires four timed educational stages");
  }
  const beats:DotMeshGeneralBeat[]=top.beats.map((raw,i)=>{
    const b=exact(raw,["id","startMs","endMs","caption"]);
    if(b.id!==IDS[i]||b.startMs!==START[i]||b.endMs!==END[i]){
      throw new RangeError("DOT general explanation timing must be canonical");
    }
    return {id:IDS[i],startMs:START[i],endMs:END[i],
      caption:caption(b.caption)};
  });
  if(!Array.isArray(top.motions)||top.motions.length<1||
     top.motions.length>8){
    throw new RangeError("DOT general motion count outside safe budget");
  }
  const motions:DotMeshGeneralMotion[]=top.motions.map(value=>{
    const m=exact(value,[
      "objectId","kind","startMs","endMs","dx","dy","turns",
    ]);
    if(typeof m.objectId!=="string"||
       !/^[a-z][a-z0-9-]{0,47}$/.test(m.objectId)||
       (m.kind!=="translate"&&m.kind!=="rotate"&&m.kind!=="orbit")||
       !sane(m.startMs,0,9000)||!sane(m.endMs,1000,10000)||
       m.endMs-m.startMs<700||
       !sane(m.dx,-75,75)||!sane(m.dy,-75,75)||
       !sane(m.turns,-1,1)){
      throw new RangeError("DOT general motion outside bounded format");
    }
    if(m.kind==="rotate"&&(m.dx!==0||m.dy!==0||
         Math.abs(m.turns)<0.08)||
       m.kind==="translate"&&(m.turns!==0||
         Math.abs(m.dx)>32||Math.abs(m.dy)>32||
         Math.abs(m.dx)+Math.abs(m.dy)<4)||
       m.kind==="orbit"&&(m.dx<10||m.dx>75||
         m.dy!==m.dx||Math.abs(m.turns)!==1)){
      throw new RangeError("DOT general motion cannot mix transform kinds");
    }
    return {
      objectId:m.objectId,kind:m.kind,
      startMs:m.startMs,endMs:m.endMs,
      dx:m.dx,dy:m.dy,turns:m.turns,
    };
  });
  if(new Set(motions.map(m=>m.objectId)).size!==motions.length){
    throw new RangeError("DOT general repeated animated object");
  }
  for(const motion of motions)assertIndependentMotion(recipe,motion);
  const mesh=compileDotMeshRecipe(recipe);
  if(mesh.scene.particleCount!==0||mesh.scene.providerRequests!==0||
     mesh.scene.triangleCount>4500){
    throw new RangeError("DOT general mesh/particle budget exceeded");
  }
  const pose=motionPose(motions,recipe);
  const bounds=swept(mesh,pose);
  const plan:DotMeshGeneralPlan={
    format:"dot-mesh-general-experience",version:1,
    question,recipe,durationMs:10000,beats,motions,
  };
  return {
    plan,mesh,pose,envelope:{
      minX:bounds.minX,maxX:bounds.maxX,
      minY:bounds.minY,maxY:bounds.maxY,
    },sampledFrames:bounds.samples,
  };
}
export function parseDotMeshGeneralJson(
  text:string,expectedQuestion:string,
):DotMeshGeneralCompiled{
  if(typeof text!=="string"||text.length<80||text.length>24000){
    throw new RangeError("DOT general plan outside JSON budget");
  }
  let json:unknown;
  try{json=JSON.parse(text) as unknown;}
  catch{throw new RangeError("DOT general provider returned malformed JSON");}
  return parseDotMeshGeneralPlan(json,expectedQuestion);
}
export function dotMeshGeneralActiveBeat(
  plan:DotMeshGeneralPlan,elapsedMs:number,
):DotMeshGeneralBeat{
  if(!Number.isFinite(elapsedMs)||elapsedMs<0){
    throw new RangeError("DOT general invalid animation clock");
  }
  const t=elapsedMs%DOT_GENERAL_DURATION_MS;
  return plan.beats.find(b=>t>=b.startMs&&t<b.endMs)!;
}
