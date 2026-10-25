import {
  validateAhSemanticRecipe,
  type AhSemanticRecipeV1,
} from "@/lib/semanticDotRecipes";
import {
  prepareAjDotSource,
  compileAjDotProfile,
  type AjDotProfile,
} from "@/lib/optimizedDotDensity";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicNodeV1,
  type InfographicLinkV1,
} from "@/lib/infographicScene";

/**
 * AM is a strictly offline, provider-neutral boundary for AI-authored
 * proposed visual recipes. Model text is NOT scene data until this validator
 * has accepted it. Validation is not scientific truth verification.
 */
export interface AmLearningStep {
  readonly partId: string;
  readonly title: string;
  readonly explanation: string;
  readonly question: string;
}
export interface AmVisualPlanV1 {
  readonly format: "dot-ai-semantic-visual-plan";
  readonly version: 1;
  readonly topic: string;
  readonly summary: string;
  readonly recipe: AhSemanticRecipeV1;
  readonly steps: readonly AmLearningStep[];
}
export interface AmValidatedProposal {
  readonly format: "dot-ai-visual-proposal";
  readonly version: 1;
  readonly plan: AmVisualPlanV1;
  readonly infographic: DotInfographicLayerV1;
  readonly illustration: AjDotProfile;
  readonly status: "review-required";
  readonly providerVerified: false;
  readonly scienceVerified: false;
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}

const MAX_JSON = 24000;
const ID = /^[a-z][a-z0-9-]{0,47}$/;
const CONTROL = /[<>{}\u0000-\u001f\u007f]/;
function plain(value: unknown, fields: readonly string[]):Record<string,unknown>{
  if(value===null || typeof value!=="object" || Array.isArray(value) ||
      Object.getPrototypeOf(value)!==Object.prototype){
    throw new RangeError("AM requires a plain JSON record");
  }
  const descriptors=Object.getOwnPropertyDescriptors(value);
  const names=Object.keys(descriptors);
  if(names.length!==fields.length ||
      names.some(name=>!fields.includes(name) ||
        !Object.hasOwn(descriptors[name],"value")) ||
      fields.some(name=>!Object.hasOwn(descriptors,name))){
    throw new RangeError("AM unexpected, missing or computed field");
  }
  return value as Record<string,unknown>;
}
function safeText(value:unknown,min:number,max:number):string{
  if(typeof value!=="string" || value!==value.trim() ||
      value.length<min || value.length>max || CONTROL.test(value)){
    throw new RangeError("AM invalid plain educational text");
  }
  return value;
}
function denseArray(value:unknown,min:number,max:number):readonly unknown[]{
  if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||
      value.length<min||value.length>max){
    throw new RangeError("AM invalid learning steps collection");
  }
  for(let i=0;i<value.length;i++){
    const p=Object.getOwnPropertyDescriptor(value,String(i));
    if(!p||!Object.hasOwn(p,"value"))
      throw new RangeError("AM sparse or computed step");
  }
  return value;
}

/** Build a deterministic T24 overlay from already validated text and IDs.
 * Educational sequencing is not a causal claim about physical components. */
export function buildAmReviewInfographic(plan:AmVisualPlanV1):DotInfographicLayerV1{
  const n=plan.steps.length;
  const nodes:InfographicNodeV1[]=[
    {id:"amHeading",kind:"text",role:"heading",text:plan.topic,
      box:{x:.05,y:.02,width:.9,height:.075}},
    {id:"amSummary",kind:"text",role:"caption",text:plan.summary,
      box:{x:.05,y:.112,width:.9,height:.065}},
  ];
  const links:InfographicLinkV1[]=[];
  const stride=.78/n;
  for(const [i,step] of plan.steps.entries()){
    const y=.20+i*stride;
    const panel="amPanel"+i,heading="amTitle"+i,body="amBody"+i,ref="amRef"+i;
    nodes.push(
      {id:panel,kind:"panel",role:"step",
        box:{x:.05,y,width:.9,height:stride-.012}},
      {id:heading,kind:"text",role:"caption",text:step.title,
        box:{x:.085,y:y+.008,width:.84,height:Math.min(.034,stride*.32)}},
      {id:body,kind:"text",role:"body",text:step.explanation,
        box:{x:.085,y:y+.049,width:.84,height:Math.max(.02,stride-.065)}},
      {id:ref,kind:"primitive-ref",role:"illustration",objectId:step.partId},
    );
    links.push({id:"amExplain"+i,from:body,to:ref,relation:"explains"});
    if(i)links.push({
      id:"amNext"+i,from:"amTitle"+(i-1),to:heading,
      relation:"flows-to",
    });
  }
  return validateDotInfographicLayerV1(
    {nodes,links},new Set(plan.recipe.parts.map(part=>part.id))
  );
}

/** Strict review gate. Bounded JSON, exact schema, clean geometry/IDs,
 * complete referenced teaching steps, T24 overlay and actual AJ compile. */
export function validateAmVisualPlan(raw:unknown):AmValidatedProposal{
  const p=plain(raw,["format","version","topic","summary","recipe","steps"]);
  if(p.format!=="dot-ai-semantic-visual-plan"||p.version!==1){
    throw new RangeError("AM unsupported visual plan contract");
  }
  const recipe=validateAhSemanticRecipe(p.recipe);
  if(recipe.parts.length<2||recipe.parts.length>6||
      recipe.parts.reduce((count,part)=>count+part.paths.length,0)>32){
    throw new RangeError("AM plan exceeds semantic complexity limit");
  }
  const steps=denseArray(p.steps,2,6).map(entry=>{
    const s=plain(entry,["partId","title","explanation","question"]);
    if(typeof s.partId!=="string"||!ID.test(s.partId)){
      throw new RangeError("AM invalid step part reference");
    }
    return {
      partId:s.partId,
      title:safeText(s.title,3,120),
      explanation:safeText(s.explanation,8,220),
      question:safeText(s.question,8,180),
    };
  });
  const known=new Set(recipe.parts.map(part=>part.id));
  const mentioned=new Set(steps.map(step=>step.partId));
  if(steps.length!==recipe.parts.length ||
      known.size!==mentioned.size ||
      steps.some(step=>!known.has(step.partId))){
    throw new RangeError("AM tour must cover each known part once");
  }
  const plan:AmVisualPlanV1={
    format:"dot-ai-semantic-visual-plan",version:1,
    topic:safeText(p.topic,4,120),summary:safeText(p.summary,10,220),
    recipe,steps,
  };
  const infographic=buildAmReviewInfographic(plan);
  const illustration=compileAjDotProfile(
    prepareAjDotSource(recipe),"balanced"
  );
  return {
    format:"dot-ai-visual-proposal",version:1,plan,
    infographic,illustration,status:"review-required",
    providerVerified:false,scienceVerified:false,readOnly:true,
    providerRequests:0,sceneMutations:0,
  };
}

/** Reject extra prose, fenced markdown and large model outputs; never
 * repair malformed text into executable scene operations. */
export function parseAmVisualPlanJson(text:string):AmValidatedProposal{
  if(typeof text!=="string" || text.length<20 ||
      text.length>MAX_JSON || !text.trimStart().startsWith("{") ||
      !text.trimEnd().endsWith("}")){
    throw new RangeError("AM expected one bounded JSON object");
  }
  let raw:unknown;
  try{raw=JSON.parse(text) as unknown}
  catch{throw new RangeError("AM invalid strict JSON response")}
  return validateAmVisualPlan(raw);
}

/** Pure request construction for a future server-side Gemini transport.
 * No API key, model name, network or provider dispatch in this milestone. */
export function buildAmPlannerRequest(topic:string):{
  readonly systemInstruction:string;
  readonly userMessage:string;
}{
  const safeTopic=safeText(topic,4,120);
  const systemInstruction=[
    "You are a proposal generator for an educational DOT visual learning engine.",
    "Return exactly one JSON object, no Markdown, no code, no URLs, no HTML, no SVG.",
    'Top-level fields EXACTLY: format:"dot-ai-semantic-visual-plan", version:1, topic, summary, recipe, steps.',
    'recipe MUST match dot-semantic-visual-recipe version 1: id, label, category, description, viewport, parts.',
    'category: space, biology, computing or other. viewport width:480 height:360.',
    '2 to 6 parts. Each part has id, label, meaning, color (#RRGGBB), paths.',
    'Each path has id, role (contour/structure/detail), geometry and optional fillHint.',
    'geometry is one of: {kind:"polyline",points:[{x,y}...],closed:boolean}, {kind:"ellipse",cx,cy,rx,ry}, {kind:"bezier",from:{x,y},control1:{x,y},control2:{x,y},to:{x,y}}.',
    "All geometry must fit the viewport; draw unrelated paths independently.",
    'steps must cover each part exactly once: [{partId,title,explanation,question}].',
    "Use simple safe identifier words, accurate educational language and meaningful geometry.",
    "No speculative hidden anatomy; if uncertain, use schematic labels.",
    "The result is an UNTRUSTED PROPOSAL only. Never claim the scene is saved or scientifically verified.",
  ].join("\n");
  return {
    systemInstruction,
    userMessage:"Produce a structured DOT teaching illustration proposal for: "+safeTopic,
  };
}
